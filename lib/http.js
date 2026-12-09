export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

export class ConfigurationError extends Error {}

export function requireMethod(req, res, allowedMethod) {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== allowedMethod) {
        res.setHeader('Allow', allowedMethod);
        res.status(405).json({ error: 'Метод запроса не поддерживается.' });
        return false;
    }

    return true;
}

export function readJsonBody(req) {
    const contentLength = Number(req.headers['content-length'] || 0);
    if (contentLength > 16 * 1024) {
        throw new HttpError(413, 'Размер запроса слишком большой.');
    }

    if (!String(req.headers['content-type'] || '').toLowerCase().includes('application/json')) {
        throw new HttpError(415, 'Ожидается запрос в формате JSON.');
    }

    let body = req.body;
    if (typeof body === 'string') {
        try {
            body = JSON.parse(body);
        } catch {
            throw new HttpError(400, 'Не удалось прочитать данные запроса.');
        }
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new HttpError(400, 'Переданы некорректные данные.');
    }

    return body;
}

export function handleApiError(res, error, fallbackMessage) {
    if (error instanceof HttpError) {
        return res.status(error.status).json({ error: error.message });
    }

    if (error instanceof ConfigurationError) {
        return res.status(503).json({
            error: 'База данных не настроена. Добавьте DATABASE_URL в переменные окружения Vercel.'
        });
    }

    console.error('API request failed:', error instanceof Error ? error.message : 'Unknown error');
    return res.status(500).json({ error: fallbackMessage });
}
