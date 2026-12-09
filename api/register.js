import { getSql } from '../lib/db.js';
import { handleApiError, readJsonBody, requireMethod, HttpError } from '../lib/http.js';
import { hashPassword } from '../lib/password.js';
import { createSessionToken, hashSessionToken, setSessionCookie } from '../lib/session.js';
import { validateRegistration } from '../lib/validation.js';

export default async function handler(req, res) {
    if (!requireMethod(req, res, 'POST')) {
        return;
    }

    try {
        const { name, email, password } = validateRegistration(readJsonBody(req));
        const sql = getSql();
        const passwordHash = await hashPassword(password);
        const token = createSessionToken();
        const tokenHash = hashSessionToken(token);
        const rows = await sql`
            WITH new_user AS (
                INSERT INTO users (name, email, password_hash)
                VALUES (${name}, ${email}, ${passwordHash})
                ON CONFLICT (email) DO NOTHING
                RETURNING id, name, email
            ),
            new_session AS (
                INSERT INTO user_sessions (token_hash, user_id, expires_at)
                SELECT ${tokenHash}, id, NOW() + INTERVAL '30 days'
                FROM new_user
                RETURNING user_id
            )
            SELECT new_user.id, new_user.name, new_user.email
            FROM new_user
            JOIN new_session ON new_session.user_id = new_user.id
        `;

        if (!rows[0]) {
            throw new HttpError(409, 'Аккаунт с таким email уже существует.');
        }

        setSessionCookie(req, res, token);
        return res.status(201).json({ user: rows[0] });
    } catch (error) {
        return handleApiError(res, error, 'Не удалось создать аккаунт. Попробуйте позже.');
    }
}
