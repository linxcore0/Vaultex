# Vaultex - Post-Quantum Ready AI API Key Management

Vaultex is a modern, developer-centric platform for provisioning and managing API keys for foundation models.

## Features
- **10 Core API Plan Types:** Text, Image, Embeddings, Whisper, TTS, Vision, Moderation, Fine-tuning, Assistants, Realtime.
- **PQC-Ready Key Infrastructure:** Generates high-entropy keys, stored securely as SHA-256 hashes.
- **User Authentication:** Registration, Login, and Email OTP verification.
- **Admin Panel:** Global configuration and pricing edits accessible via a hidden "system administration" entry point.

## Running the Application
The application is pre-configured to run on the AI Studio Node.js environment.
It uses SQLite (`sqlite.db`) for local persistence, which is automatically initialized on startup.

1. Install dependencies (already handled by the platform):
   \`\`\`bash
   npm install
   \`\`\`
2. Start the dev server:
   \`\`\`bash
   npm run dev
   \`\`\`
   *(The server runs on port 3000)*

## SMTP / App Password Setup
To send OTP verification emails, you need an SMTP server. Gmail is configured out of the box using App Passwords.

1. Go to your Google Account > Security.
2. Enable 2-Step Verification.
3. Search for "App passwords".
4. Create a new App password for "Vaultex".
5. Copy the 16-character password and paste it into your \`.env\` file as \`SMTP_PASSWORD\`. (Spaces can be included or stripped).

## Admin Configuration
The default **Admin Passcode** is set to \`4242\`.
You can access the admin panel by clicking the discreet "system administration" text located in the bottom right of the page footer. From there, you can configure plan pricing and upstream provider API keys.

## Database Notes (PostgreSQL Ready)
While this setup uses \`better-sqlite3\` for zero-config deployment on this environment, the data models and \`drizzle-orm\` structure are fully compatible with PostgreSQL. To migrate to Postgres for high-availability production, you simply swap the \`better-sqlite3\` driver with \`postgres\` or \`pg\` in \`src/db/index.ts\`, adjust the connection string, and run migrations.

## Payment Notifications
*Note: Payment emails, invoicing, and billing receipt emails are permanently disabled in this version of the product by design.* Payment webhook configurations only securely store credentials for later external routing.
