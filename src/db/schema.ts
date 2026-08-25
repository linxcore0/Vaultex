import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(), // uuid
  email: text('email').notNull().unique(),
  hashedPassword: text('hashed_password').notNull(),
  fullName: text('full_name').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  isAdmin: integer('is_admin', { mode: 'boolean' }).default(false),
  emailVerified: integer('email_verified', { mode: 'boolean' }).default(false),
  currency: text('currency').default('USD'),
  createdAt: integer('created_at').notNull(), // timestamp
});

export const apiKeyLogs = sqliteTable('api_key_logs', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  keyId: text('key_id').notNull(),
  keyName: text('key_name').notNull(),
  endpoint: text('endpoint').notNull(),
  ipAddress: text('ip_address').notNull(),
  status: integer('status').notNull(),
  createdAt: integer('created_at').notNull(),
});

export const apiKeys = sqliteTable('api_keys', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  name: text('name').notNull(),
  typeId: text('type_id').notNull(),
  typeName: text('type_name').notNull(),
  keyHash: text('key_hash').notNull(),
  keyPrefix: text('key_prefix').notNull(),
  createdAt: integer('created_at').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  pqc: integer('pqc', { mode: 'boolean' }).default(true),
  pqcAlgorithm: text('pqc_algorithm').default('ML-KEM-768'), // Post-Quantum Crypto algo
  stripeSessionId: text('stripe_session_id').unique(),
});

export const pricing = sqliteTable('pricing', {
  id: text('id').primaryKey(),
  typeId: text('type_id').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  price: real('price').notNull(),
  unit: text('unit').notNull(),
  providerApiKey: text('provider_api_key'),
});

export const paymentConfig = sqliteTable('payment_config', {
  id: text('id').primaryKey(), // single row
  providerApiKey: text('provider_api_key'),
  webhookSecret: text('webhook_secret'),
  updatedAt: integer('updated_at').notNull(),
});

export const emailOtps = sqliteTable('email_otps', {
  id: text('id').primaryKey(),
  email: text('email').notNull(),
  code: text('code').notNull(),
  purpose: text('purpose').notNull(),
  expiresAt: integer('expires_at').notNull(),
  used: integer('used', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at').notNull(),
});
