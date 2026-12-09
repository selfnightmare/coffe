import { getSql } from '../lib/db.js';
import { handleApiError, readJsonBody, requireMethod, HttpError } from '../lib/http.js';
import { verifyPassword } from '../lib/password.js';
import { createSessionToken, insertSession, setSessionCookie } from '../lib/session.js';
import { validateLogin } from '../lib/validation.js';

export default async function handler(req, res) {
    if (!requireMethod(req, res, 'POST')) {
        return;
    }

    try {
        const { email, password } = validateLogin(readJsonBody(req));
        const sql = getSql();
        const rows = await sql`
            SELECT id, name, email, password_hash
            FROM users
            WHERE email = ${email}
            LIMIT 1
        `;
        const user = rows[0];

        if (!user || !(await verifyPassword(password, user.password_hash))) {
            throw new HttpError(401, 'Неверный email или пароль.');
        }

        const token = createSessionToken();
        await insertSession(sql, user.id, token);
        setSessionCookie(req, res, token);

        return res.status(200).json({
            user: { id: user.id, name: user.name, email: user.email }
        });
    } catch (error) {
        return handleApiError(res, error, 'Не удалось выполнить вход. Попробуйте позже.');
    }
}
