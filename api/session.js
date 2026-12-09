import { getSql } from '../lib/db.js';
import { handleApiError, requireMethod } from '../lib/http.js';
import { getCurrentUser, getSessionToken } from '../lib/session.js';

export default async function handler(req, res) {
    if (!requireMethod(req, res, 'GET')) {
        return;
    }

    try {
        const token = getSessionToken(req);
        const user = token ? await getCurrentUser(getSql(), req) : null;
        return res.status(200).json({ user });
    } catch (error) {
        return handleApiError(res, error, 'Не удалось проверить сессию. Попробуйте позже.');
    }
}
