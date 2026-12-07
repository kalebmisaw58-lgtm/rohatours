import { NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import { connectToDatabase } from '@/lib/mongodb';

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'https://rohatours.vercel.app';
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function setCorsHeaders(response) {
    response.headers.set('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
    response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type');
    return response;
}

export async function OPTIONS() {
    const res = new NextResponse(null, { status: 200 });
    return setCorsHeaders(res);
}

/**
 * Generate a session token: HMAC-SHA256(ip:timestamp, STAFF_PASSWORD).
 * This token is scoped to the IP and expires based on the embedded timestamp.
 * It never contains the raw password.
 */
function generateSessionToken(ip, timestamp) {
    const secret = process.env.STAFF_PASSWORD || 'fallback-secret';
    const payload = `${ip}:${timestamp}`;
    return createHmac('sha256', secret).update(payload).digest('hex');
}

/**
 * Verify a session token returned from the client.
 * Accepts tokens issued within the last SESSION_TTL_MS milliseconds.
 */
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

export function verifySessionToken(token, ip) {
    if (!token || !ip) return false;
    const secret = process.env.STAFF_PASSWORD || 'fallback-secret';
    const now = Date.now();

    // Token format: "timestamp.hmac"
    const dotIndex = token.lastIndexOf('.');
    if (dotIndex === -1) return false;

    const timestamp = parseInt(token.substring(0, dotIndex), 10);
    const hmac = token.substring(dotIndex + 1);

    if (isNaN(timestamp) || now - timestamp > SESSION_TTL_MS) return false;

    const payload = `${ip}:${timestamp}`;
    const expected = createHmac('sha256', secret).update(payload).digest('hex');

    try {
        return timingSafeEqual(Buffer.from(hmac), Buffer.from(expected));
    } catch {
        return false;
    }
}

/**
 * MongoDB-backed rate limiter — survives serverless cold starts.
 * Uses a TTL index on the `loginAttempts` collection (set up automatically).
 */
async function checkRateLimit(ip) {
    try {
        const { db } = await connectToDatabase();
        const col = db.collection('loginAttempts');

        // Ensure TTL index exists (no-op if already created)
        await col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, background: true });

        const windowStart = new Date(Date.now() - RATE_WINDOW_MS);
        const record = await col.findOne({ ip });

        if (!record) {
            await col.insertOne({
                ip,
                count: 1,
                expiresAt: new Date(Date.now() + RATE_WINDOW_MS),
            });
            return false; // not rate limited
        }

        if (record.count >= RATE_LIMIT) {
            return true; // blocked
        }

        await col.updateOne({ ip }, { $inc: { count: 1 } });
        return false;
    } catch (err) {
        // If DB is unavailable, fail open (allow the request) but log the error
        console.error('Rate limiter DB error:', err);
        return false;
    }
}

async function resetRateLimit(ip) {
    try {
        const { db } = await connectToDatabase();
        await db.collection('loginAttempts').deleteOne({ ip });
    } catch {
        // non-critical
    }
}

export async function POST(request) {
    const forwarded = request.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0].trim() : 'unknown';

    const isLimited = await checkRateLimit(ip);
    if (isLimited) {
        const res = NextResponse.json(
            { success: false, message: 'Too many login attempts. Please try again in 15 minutes.' },
            { status: 429 }
        );
        return setCorsHeaders(res);
    }

    const body = await request.json().catch(() => ({}));
    const { email, password } = body;

    const validEmail = process.env.STAFF_EMAIL;
    const validPassword = process.env.STAFF_PASSWORD;

    if (!validEmail || !validPassword) {
        const res = NextResponse.json(
            { success: false, message: 'Server auth not configured.' },
            { status: 500 }
        );
        return setCorsHeaders(res);
    }

    const emailMatch = email === validEmail;
    const passMatch = (() => {
        try {
            return timingSafeEqual(Buffer.from(password || ''), Buffer.from(validPassword));
        } catch {
            return false;
        }
    })();

    if (emailMatch && passMatch) {
        // Clear rate limit record on success
        await resetRateLimit(ip);

        // Issue a signed session token — never return the raw password
        const timestamp = Date.now();
        const hmac = generateSessionToken(ip, timestamp);
        const token = `${timestamp}.${hmac}`;

        const res = NextResponse.json({ success: true, token }, { status: 200 });
        return setCorsHeaders(res);
    }

    const res = NextResponse.json(
        { success: false, message: 'Invalid email or password.' },
        { status: 401 }
    );
    return setCorsHeaders(res);
}
