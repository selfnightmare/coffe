import { createHash, randomBytes } from 'node:crypto';

const COOKIE_NAME = 'chifirok_session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

export function createSessionToken() {
    return randomBytes(32).toString('base64url');
}

export function hashSessionToken(token) {
    return createHash('sha256').update(token).digest('hex');
}

export function getSessionToken(req) {
    const cookies = String(req.headers.cookie || '').split(';');
    const cookie = cookies.find((item) => item.trim().startsWith(`${COOKIE_NAME}=`));

    return cookie ? cookie.trim().slice(COOKIE_NAME.length + 1) : null;
}

export function setSessionCookie(req, res, token) {
    const secure = process.env.NODE_ENV === 'production' || req.headers['x-forwarded-proto'] === 'https';
    const secureFlag = secure ? '; Secure' : '';
    res.setHeader(
        'Set-Cookie',
        `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MAX_AGE}${secureFlag}`
    );
}

export function clearSessionCookie(req, res) {
    const secure = process.env.NODE_ENV === 'production' || req.headers['x-forwarded-proto'] === 'https';
    const secureFlag = secure ? '; Secure' : '';
    res.setHeader(
        'Set-Cookie',
        `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag}`
    );
}

export async function getCurrentUser(sql, req) {
    const token = getSessionToken(req);
    if (!token) {
        return null;
    }

    const tokenHash = hashSessionToken(token);
    const rows = await sql`
        SELECT users.id, users.name, users.email
        FROM user_sessions
        JOIN users ON users.id = user_sessions.user_id
        WHERE user_sessions.token_hash = ${tokenHash}
          AND user_sessions.expires_at > NOW()
        LIMIT 1
    `;

    return rows[0] || null;
}

export async function insertSession(sql, userId, token) {
    const tokenHash = hashSessionToken(token);
    await sql`
        INSERT INTO user_sessions (token_hash, user_id, expires_at)
        VALUES (${tokenHash}, ${userId}, NOW() + INTERVAL '30 days')
    `;
}
