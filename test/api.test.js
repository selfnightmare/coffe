import test from 'node:test';
import assert from 'node:assert/strict';
import ordersHandler from '../api/orders.js';
import registerHandler from '../api/register.js';
import sessionHandler from '../api/session.js';

function createResponse() {
    return {
        headers: {},
        statusCode: 200,
        setHeader(name, value) {
            this.headers[name] = value;
        },
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}

async function withoutDatabaseUrl(callback) {
    const previousUrl = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;

    try {
        await callback();
    } finally {
        if (previousUrl === undefined) {
            delete process.env.DATABASE_URL;
        } else {
            process.env.DATABASE_URL = previousUrl;
        }
    }
}

test('session endpoint returns a guest session without a database lookup', async () => {
    const res = createResponse();
    await sessionHandler({ method: 'GET', headers: {} }, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { user: null });
    assert.equal(res.headers['Cache-Control'], 'no-store');
});

test('order endpoint reports missing database configuration instead of succeeding silently', async () => {
    await withoutDatabaseUrl(async () => {
        const res = createResponse();
        await ordersHandler({
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: {
                customerName: 'Анна',
                phone: '+77771234567',
                items: [{ id: 'latte', quantity: 1 }]
            }
        }, res);

        assert.equal(res.statusCode, 503);
        assert.match(res.body.error, /DATABASE_URL/);
    });
});

test('registration fails closed when the database connection is missing', async () => {
    await withoutDatabaseUrl(async () => {
        const res = createResponse();
        await registerHandler({
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: { name: 'Анна', email: 'anna@example.com', password: 'secure-password' }
        }, res);

        assert.equal(res.statusCode, 503);
        assert.match(res.body.error, /DATABASE_URL/);
        assert.equal(res.headers['Set-Cookie'], undefined);
    });
});
