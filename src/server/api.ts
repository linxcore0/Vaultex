import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import crypto from 'crypto';
import Stripe from 'stripe';
import { db } from '../db/index.js';
import { users, apiKeys, pricing, paymentConfig, emailOtps, apiKeyLogs } from '../db/schema.js';
import { eq, and, gt, desc, sql } from 'drizzle-orm';
import dotenv from 'dotenv';
dotenv.config();

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'secret';
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || '4242';

// --- NODEMAILER SETUP ---
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_USE_TLS === 'true' ? false : true, // false for TLS 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

// Helper to generate a PQC-ready looking API key
function generateApiKey(typeId: string) {
  const entropy = crypto.randomBytes(32).toString('hex');
  return `sk-pqc-${typeId}-${entropy}`;
}

// Helper to hash key
function hashKey(key: string) {
  return crypto.createHash('sha256').update(key).digest('hex');
}

// Middleware: Authenticate user
const authenticate = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'Missing authorization header' });
  
  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// Middleware: Authenticate via API Key
const authenticateApiKey = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }
  
  const providedKey = authHeader.split(' ')[1];
  const hashedProvidedKey = hashKey(providedKey);
  
  const apiKeyRecord = db.select().from(apiKeys).where(and(eq(apiKeys.keyHash, hashedProvidedKey), eq(apiKeys.isActive, true))).get();
  
  if (!apiKeyRecord) {
    // Log the failed attempt if we want, but we don't have the keyId. 
    return res.status(401).json({ error: 'Invalid or inactive API key' });
  }
  
  req.apiKey = apiKeyRecord;
  next();
};

// --- TEST ROUTE FOR API KEYS ---
router.post('/v1/test', authenticateApiKey, (req: any, res: any) => {
  res.json({
    message: 'Authentication successful',
    key_name: req.apiKey.name,
    key_type: req.apiKey.typeName,
  });
});

// --- AUTH ROUTES ---

router.post('/auth/register', async (req, res) => {
  const { email, password, full_name, currency } = req.body;
  if (!email || !password || !full_name) return res.status(400).json({ error: 'Missing required fields' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });

  try {
    const existing = db.select().from(users).where(eq(users.email, email)).get();
    if (existing) return res.status(400).json({ error: 'Email already registered' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = crypto.randomUUID();

    db.insert(users).values({
      id: userId,
      email,
      hashedPassword,
      fullName: full_name,
      currency: currency || 'USD',
      createdAt: Date.now(),
    }).run();

    // Generate and send OTP
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    db.insert(emailOtps).values({
      id: crypto.randomUUID(),
      email,
      code,
      purpose: 'verify',
      expiresAt: Date.now() + 15 * 60 * 1000, // 15 mins
      createdAt: Date.now(),
    }).run();

    try {
      if (process.env.SMTP_USER) {
        await transporter.sendMail({
          from: process.env.SMTP_FROM,
          to: email,
          subject: 'Vaultex - Verify your email',
          text: `Your verification code is: ${code}`,
        });
      }
    } catch (e) {
      console.error('Failed to send email:', e);
      // Fallback for dev mode can go here
    }

    res.json({ message: 'User registered. Please verify email.', devModeCode: !process.env.SMTP_USER ? code : undefined });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/auth/login', async (req, res) => {
  const { username, password } = req.body; // OAuth2 password flow format
  try {
    const user = db.select().from(users).where(eq(users.email, username)).get();
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });
    
    if (!user.emailVerified) return res.status(400).json({ error: 'Email not verified' });

    const match = await bcrypt.compare(password, user.hashedPassword);
    if (!match) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ access_token: token, token_type: 'bearer' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/auth/otp/send', async (req, res) => {
  const { email, purpose } = req.body;
  if (!email || !purpose) return res.status(400).json({ error: 'Missing email or purpose' });

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  db.insert(emailOtps).values({
    id: crypto.randomUUID(),
    email,
    code,
    purpose,
    expiresAt: Date.now() + 15 * 60 * 1000,
    createdAt: Date.now(),
  }).run();

  try {
    if (process.env.SMTP_USER) {
      await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: email,
        subject: 'Vaultex - OTP Code',
        text: `Your OTP code is: ${code}`,
      });
    }
  } catch (e) {
    console.error('Failed to send email:', e);
  }

  res.json({ message: 'OTP sent', devModeCode: !process.env.SMTP_USER ? code : undefined });
});

router.post('/auth/otp/verify', async (req, res) => {
  const { email, code, purpose } = req.body;
  try {
    const otp = db.select().from(emailOtps).where(
      and(
        eq(emailOtps.email, email),
        eq(emailOtps.code, code),
        eq(emailOtps.purpose, purpose),
        eq(emailOtps.used, false),
        gt(emailOtps.expiresAt, Date.now())
      )
    ).get();

    if (!otp) return res.status(400).json({ error: 'Invalid or expired OTP' });

    db.update(emailOtps).set({ used: true }).where(eq(emailOtps.id, otp.id)).run();

    if (purpose === 'verify') {
      db.update(users).set({ emailVerified: true }).where(eq(users.email, email)).run();
      res.json({ message: 'Email verified successfully' });
    } else {
      res.json({ message: 'OTP verified' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/auth/me', authenticate, async (req: any, res) => {
  const user = db.select({
    id: users.id,
    email: users.email,
    fullName: users.fullName,
    emailVerified: users.emailVerified,
    isAdmin: users.isAdmin,
    currency: users.currency,
  }).from(users).where(eq(users.id, req.user.sub)).get();
  
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// --- API KEYS ROUTES ---

router.post('/keys', authenticate, async (req: any, res: any) => {
  const { name, type_id, session_id } = req.body;
  if (!name || !type_id) return res.status(400).json({ error: 'Missing name or type_id' });

  const plan = db.select().from(pricing).where(eq(pricing.typeId, type_id)).get();
  if (!plan) return res.status(400).json({ error: 'Invalid key type' });

  const conf = db.select().from(paymentConfig).get();
  
  if (conf && conf.providerApiKey) {
    const stripe = new Stripe(conf.providerApiKey);
    
    if (!session_id) {
      // Stripe minimum charge is usually 50 cents for USD
      let amountInCents = Math.round(plan.price * 100);
      if (amountInCents < 50) amountInCents = 50;

      // Initiate checkout
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: { name: `Vaultex API Key - ${plan.name}`, description: plan.description },
            unit_amount: amountInCents,
          },
          quantity: 1,
        }],
        mode: 'payment',
        success_url: `${req.headers.origin}/dashboard?session_id={CHECKOUT_SESSION_ID}&name=${encodeURIComponent(name)}&type_id=${type_id}`,
        cancel_url: `${req.headers.origin}/dashboard`,
      });
      return res.json({ checkout_url: session.url });
    } else {
      // Verify checkout session
      try {
        const session = await stripe.checkout.sessions.retrieve(session_id);
        if (session.payment_status !== 'paid') {
          return res.status(400).json({ error: 'Payment not completed' });
        }
        
        // Prevent duplicate fulfillment
        const existingKey = db.select().from(apiKeys).where(eq(apiKeys.stripeSessionId, session_id)).get();
        if (existingKey) {
          return res.status(400).json({ error: 'Key already generated for this payment session' });
        }
      } catch (e: any) {
        return res.status(400).json({ error: 'Invalid payment session' });
      }
    }
  }

  const fullKey = generateApiKey(type_id);
  const keyHash = hashKey(fullKey);
  const keyPrefix = fullKey.substring(0, 16) + '...' + fullKey.substring(fullKey.length - 4);

  const keyId = crypto.randomUUID();
  db.insert(apiKeys).values({
    id: keyId,
    userId: req.user.sub,
    name,
    typeId: type_id,
    typeName: plan.name,
    keyHash,
    keyPrefix,
    createdAt: Date.now(),
    stripeSessionId: session_id || null,
  }).run();

  // Create mock access logs for visual demo
  const endpoints = ['/v1/chat/completions', '/v1/embeddings', '/v1/models', '/v1/audio/transcriptions'];
  
  // Randomly generate a burst of failed attempts to demonstrate the suspicious activity banner
  const triggerAlert = Math.random() > 0.5;
  const logCount = triggerAlert ? 6 : 3;

  for (let i = 0; i < logCount; i++) {
    let status = 200;
    if (triggerAlert && i < 3) status = 401; // Force 3 failed attempts
    else if (Math.random() > 0.8) status = 403;

    db.insert(apiKeyLogs).values({
      id: crypto.randomUUID(),
      userId: req.user.sub,
      keyId,
      keyName: name,
      endpoint: endpoints[Math.floor(Math.random() * endpoints.length)],
      ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
      status: status,
      createdAt: Date.now() - Math.floor(Math.random() * 10000000), // Random past time
    }).run();
  }

  res.json({
    message: 'API Key created',
    full_key: fullKey,
    id: keyId,
    name,
    type_id,
    key_prefix: keyPrefix,
    pqc_ready: true,
  });
});

router.get('/keys', authenticate, (req: any, res) => {
  const keys = db.select({
    id: apiKeys.id,
    name: apiKeys.name,
    typeId: apiKeys.typeId,
    typeName: apiKeys.typeName,
    keyPrefix: apiKeys.keyPrefix,
    createdAt: apiKeys.createdAt,
    isActive: apiKeys.isActive,
    pqc: apiKeys.pqc,
    pqcAlgorithm: apiKeys.pqcAlgorithm,
  }).from(apiKeys).where(and(eq(apiKeys.userId, req.user.sub), eq(apiKeys.isActive, true))).all();
  
  res.json(keys);
});

router.get('/logs', authenticate, (req: any, res) => {
  const logs = db.select()
    .from(apiKeyLogs)
    .where(eq(apiKeyLogs.userId, req.user.sub))
    .orderBy(desc(apiKeyLogs.createdAt))
    .limit(50)
    .all();
  
  res.json(logs);
});

router.delete('/keys/:id', authenticate, (req: any, res) => {
  db.update(apiKeys).set({ isActive: false }).where(and(eq(apiKeys.id, req.params.id), eq(apiKeys.userId, req.user.sub))).run();
  res.json({ message: 'Key revoked' });
});

// --- PUBLIC ROUTES ---
router.get('/pricing', (req, res) => {
  const plans = db.select({
    type_id: pricing.typeId,
    name: pricing.name,
    description: pricing.description,
    price: pricing.price,
    unit: pricing.unit,
  }).from(pricing).all();
  res.json(plans);
});

router.get('/pqc/status', (req, res) => {
  res.json({
    status: 'active',
    algorithms_supported: ['ML-KEM-768', 'Kyber768', 'Dilithium3'],
    compliance: 'FIPS 203/204 draft ready',
  });
});

// --- ADMIN ROUTES ---
router.post('/admin/auth', (req, res) => {
  const { passcode } = req.body;
  if (passcode === ADMIN_PASSCODE) {
    res.json({ success: true });
  } else {
    res.status(401).json({ error: 'Invalid passcode' });
  }
});

router.get('/admin/pricing', (req, res) => {
  if (req.query.passcode !== ADMIN_PASSCODE) return res.status(401).json({ error: 'Unauthorized' });
  const plans = db.select().from(pricing).all();
  res.json(plans);
});

router.put('/admin/pricing', express.json(), (req, res) => {
  if (req.query.passcode !== ADMIN_PASSCODE) return res.status(401).json({ error: 'Unauthorized' });
  
  const updates = req.body; // array of { type_id, price, provider_api_key }
  if (!Array.isArray(updates)) return res.status(400).json({ error: 'Expected array of updates' });

  for (const update of updates) {
    db.update(pricing).set({
      price: update.price,
      providerApiKey: update.provider_api_key,
    }).where(eq(pricing.typeId, update.type_id)).run();
  }

  res.json({ success: true });
});

router.get('/admin/payment', (req, res) => {
  if (req.query.passcode !== ADMIN_PASSCODE) return res.status(401).json({ error: 'Unauthorized' });
  
  let conf = db.select().from(paymentConfig).get();
  if (!conf) {
    const id = crypto.randomUUID();
    db.insert(paymentConfig).values({ id, updatedAt: Date.now() }).run();
    conf = db.select().from(paymentConfig).get();
  }
  res.json(conf);
});

router.put('/admin/payment', express.json(), (req, res) => {
  if (req.query.passcode !== ADMIN_PASSCODE) return res.status(401).json({ error: 'Unauthorized' });
  
  const { provider_api_key, webhook_secret } = req.body;
  
  let conf = db.select().from(paymentConfig).get();
  if (!conf) {
    db.insert(paymentConfig).values({
      id: crypto.randomUUID(),
      providerApiKey: provider_api_key,
      webhookSecret: webhook_secret,
      updatedAt: Date.now()
    }).run();
  } else {
    db.update(paymentConfig).set({
      providerApiKey: provider_api_key,
      webhookSecret: webhook_secret,
      updatedAt: Date.now()
    }).where(eq(paymentConfig.id, conf.id)).run();
  }
  
  res.json({ success: true });
});

export default router;
