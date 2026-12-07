/**
 * Shared staff authentication helper.
 * Verifies the X-Staff-Token header against either:
 *   1. A signed session token issued by /api/staff-login (preferred, secure)
 *   2. The raw STAFF_PASSWORD (legacy fallback, kept for one-deploy backward compat)
 *
 * Remove the legacy fallback after the first successful deployment of the new login flow.
 */
import { createHmac, timingSafeEqual } from 'crypto';

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours — must match staff-login route

function verifySignedToken(token, ip) {
    if (!token || !ip) return false;
    const secret = process.env.STAFF_PASSWORD || 'fallback-secret';

    const dotIndex = token.lastIndexOf('.');
    if (dotIndex === -1) return false;

    const timestamp = parseInt(token.substring(0, dotIndex), 10);
    const hmac = token.substring(dotIndex + 1);

    if (isNaN(timestamp) || Date.now() - timestamp > SESSION_TTL_MS) return false;

    const payload = `${ip}:${timestamp}`;
    const expected = createHmac('sha256', secret).update(payload).digest('hex');

    try {
        return timingSafeEqual(Buffer.from(hmac), Buffer.from(expected));
    } catch {
        return false;
    }
}

export function isStaffAuthorized(request) {
    const token = request.headers.get('x-staff-token');
    const staffPassword = process.env.STAFF_PASSWORD;

    if (!token || !staffPassword) return false;

    // 1. Try signed session token (new flow)
    const forwarded = request.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0].trim() : 'unknown';
    if (verifySignedToken(token, ip)) return true;

    // 2. Legacy: raw password match (removed after next deploy)
    try {
        return timingSafeEqual(Buffer.from(token), Buffer.from(staffPassword));
    } catch {
        return false;
    }
}
