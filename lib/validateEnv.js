/**
 * Validates required environment variables at startup.
 * Call this at the top of any API route or server module that needs them,
 * and it is also called from next.config.mjs so the build fails fast
 * when variables are missing in CI/CD.
 */

const REQUIRED = [
    { key: 'MONGODB_URI',    description: 'MongoDB connection string' },
    { key: 'STAFF_EMAIL',    description: 'Staff login email address' },
    { key: 'STAFF_PASSWORD', description: 'Staff login password / API token' },
];

const OPTIONAL = [
    { key: 'SMTP_HOST',    description: 'SMTP server hostname (email sending)' },
    { key: 'SMTP_PORT',    description: 'SMTP port (default 587)' },
    { key: 'SMTP_USER',    description: 'SMTP username' },
    { key: 'SMTP_PASS',    description: 'SMTP password' },
    { key: 'EMAIL_FROM',   description: 'Sender name/address for outgoing emails' },
    { key: 'ALLOWED_ORIGIN', description: 'CORS allowed origin (default: Vercel URL)' },
];

export function validateEnv({ strict = false } = {}) {
    const missing = REQUIRED.filter(v => !process.env[v.key]);
    const missingOptional = OPTIONAL.filter(v => !process.env[v.key]);

    if (missing.length > 0) {
        const lines = missing.map(v => `  • ${v.key} — ${v.description}`).join('\n');
        const message = `\n[Env Error] Missing required environment variables:\n${lines}\n`;

        if (strict) {
            throw new Error(message);
        } else {
            console.error(message);
        }
    }

    if (missingOptional.length > 0 && process.env.NODE_ENV === 'development') {
        const lines = missingOptional.map(v => `  • ${v.key} — ${v.description}`).join('\n');
        console.warn(`\n[Env Warning] Optional environment variables not set:\n${lines}\n`);
    }

    return missing.length === 0;
}
