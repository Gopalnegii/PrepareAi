import dotenv from 'dotenv';

dotenv.config();

const REQUIRED_ENV_VARS = [
  'PORT',
  'MONGO_URI',
  'JWT_SECRET',
  'GEMINI_API_KEY',
  'CLIENT_URL',
];

/**
 * Validates that all required environment variables are defined and non-empty.
 * Exits cleanly with code 1 if any variable is missing, avoiding insecure fallbacks.
 */
export function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter(
    (key) => !process.env[key] || process.env[key].trim() === ''
  );

  if (missing.length > 0) {
    console.error(
      `[ENV ERROR] Missing required environment variable(s): ${missing.join(', ')}`
    );
    console.error(
      'Please define them in server/.env (see server/.env.example for reference).'
    );
    process.exit(1);
  }
}
