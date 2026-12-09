import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../lib/password.js';
import {
    createSessionToken,
    getSessionToken,
    hashSessionToken,
    setSessionCookie
} from '../lib/session.js';

test('password verification accepts only the matching secret', async () => {
    const encodedHash = await hashPassword('correct-horse-42');

    assert.match(encodedHash, /^scrypt-v1\$[a-f\d]{32}\$[a-f\d]{128}$/);
    assert.equal(await verifyPassword('correct-horse-42', encodedHash), true);
    assert.equal(await verifyPassword('incorrect-horse-42', encodedHash), false);
    assert.equal(await verifyPassword('anything', 'invalid-hash'), false);
});

test('session cookie is HttpOnly and the database token is hashed', () => {
    const token = createSessionToken();
    const headers = new Map();
    const req = { headers: { 'x-forwarded-proto': 'https' } };
    const res = { setHeader: (name, value) => headers.set(name, value) };

    setSessionCookie(req, res, token);

    const cookie = headers.get('Set-Cookie');
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    assert.match(cookie, /Secure/);
    assert.equal(getSessionToken({ headers: { cookie } }), token);
    assert.notEqual(hashSessionToken(token), token);
    assert.equal(hashSessionToken(token).length, 64);
});
