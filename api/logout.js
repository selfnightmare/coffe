import { getSql } from '../lib/db.js';
import { handleApiError, requireMethod } from '../lib/http.js';
import { clearSessionCookie, getSessionToken, hashSessionToken } from '../lib/session.js';

export default async function handler(req, res) {
    if (!requireMethod(req, res, 'POST')) {
        return;
    }

    try {
        const token = getSessionToken(req);
        if (token) {
            const tokenHash = hashSessionToken(token);
            const sql = getSql();
            await sql`DELETE FROM user_sessions WHERE token_hash = ${tokenHash}`;
        }

        clearSessionCookie(req, res);
        return res.status(200).json({ success: true });
    } catch (error) {
        return handleApiError(res, error, 'Не удалось завершить сеанс. Попробуйте позже.');
    }
}
