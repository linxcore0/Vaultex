import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema.js';
import crypto from 'crypto';

const sqlite = new Database('sqlite.db');
export const db = drizzle(sqlite, { schema });

// Initialize database tables
export function initDb() {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      hashed_password TEXT NOT NULL,
      full_name TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      is_admin INTEGER DEFAULT 0,
      email_verified INTEGER DEFAULT 0,
      currency TEXT DEFAULT 'USD',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS api_key_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      key_id TEXT NOT NULL,
      key_name TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      status INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      type_id TEXT NOT NULL,
      type_name TEXT NOT NULL,
      key_hash TEXT NOT NULL,
      key_prefix TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      is_active INTEGER DEFAULT 1,
      pqc INTEGER DEFAULT 1,
      pqc_algorithm TEXT DEFAULT 'ML-KEM-768',
      stripe_session_id TEXT UNIQUE,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS pricing (
      id TEXT PRIMARY KEY,
      type_id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      unit TEXT NOT NULL,
      provider_api_key TEXT
    );

    CREATE TABLE IF NOT EXISTS payment_config (
      id TEXT PRIMARY KEY,
      provider_api_key TEXT,
      webhook_secret TEXT,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS email_otps (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      code TEXT NOT NULL,
      purpose TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      used INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );
  `);

  // Seed default pricing
  const defaultPricing = [
    { id: crypto.randomUUID(), type_id: 'text', name: 'Text Generation', description: 'GPT-style text/chat', price: 0.0008, unit: '1K tokens' },
    { id: crypto.randomUUID(), type_id: 'image', name: 'Image Generation', description: 'text-to-image', price: 0.02, unit: 'image' },
    { id: crypto.randomUUID(), type_id: 'embeddings', name: 'Embeddings', description: 'vectors for search/RAG', price: 0.00005, unit: '1K tokens' },
    { id: crypto.randomUUID(), type_id: 'whisper', name: 'Audio Transcription', description: 'speech-to-text', price: 0.003, unit: 'minute' },
    { id: crypto.randomUUID(), type_id: 'tts', name: 'Text-to-Speech', description: 'Text-to-Speech', price: 0.008, unit: '1K chars' },
    { id: crypto.randomUUID(), type_id: 'vision', name: 'Vision', description: 'image understanding', price: 0.005, unit: 'image' },
    { id: crypto.randomUUID(), type_id: 'moderation', name: 'Moderation', description: 'content safety', price: 0.0001, unit: '1K tokens' },
    { id: crypto.randomUUID(), type_id: 'finetune', name: 'Fine-tuning', description: 'custom training', price: 0.004, unit: '1K tokens' },
    { id: crypto.randomUUID(), type_id: 'assistants', name: 'Assistants / Agents', description: 'tools + memory', price: 0.0015, unit: '1K tokens' },
    { id: crypto.randomUUID(), type_id: 'realtime', name: 'Realtime Voice', description: 'low-latency voice', price: 0.03, unit: 'minute' },
  ];

  const existingCount = sqlite.prepare("SELECT COUNT(*) as count FROM pricing").get() as { count: number };
  
  if (existingCount.count === 0) {
    const insert = sqlite.prepare("INSERT INTO pricing (id, type_id, name, description, price, unit) VALUES (@id, @type_id, @name, @description, @price, @unit)");
    
    const insertMany = sqlite.transaction((items) => {
      for (const item of items) insert.run(item);
    });
    
    insertMany(defaultPricing);
    console.log("Seeded default pricing plans.");
  }
}
