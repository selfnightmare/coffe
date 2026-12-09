import { promisify } from 'node:util';
import { randomBytes, scrypt as nodeScrypt, timingSafeEqual } from 'node:crypto';

const scrypt = promisify(nodeScrypt);
const SCRYPT_COST = 32768;
const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = {
    N: SCRYPT_COST,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024
};

async function deriveKey(password, salt) {
    return scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);
}

export async function hashPassword(password) {
    const salt = randomBytes(16);
    const key = await deriveKey(password, salt);
    return `scrypt-v1$${salt.toString('hex')}$${key.toString('hex')}`;
}

export async function verifyPassword(password, encodedHash) {
    const [version, saltHex, keyHex, ...extra] = String(encodedHash).split('$');

    if (
        version !== 'scrypt-v1'
        || extra.length
        || !/^[a-f\d]{32}$/i.test(saltHex || '')
        || !/^[a-f\d]{128}$/i.test(keyHex || '')
    ) {
        return false;
    }

    const expectedKey = Buffer.from(keyHex, 'hex');
    const actualKey = await deriveKey(password, Buffer.from(saltHex, 'hex'));

    return timingSafeEqual(actualKey, expectedKey);
}
