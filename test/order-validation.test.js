import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrderTotal, normalizeOrderItems } from '../lib/menu.js';
import { HttpError } from '../lib/http.js';
import { validateOrderContact } from '../lib/validation.js';

test('order prices come from the server menu, not client-supplied values', () => {
    const items = normalizeOrderItems([
        { id: 'latte', quantity: 2, unitPriceKzt: 1 },
        { id: 'espresso', quantity: 1, unitPriceKzt: 0 }
    ]);

    assert.equal(items[0].unitPriceKzt, 2200);
    assert.equal(calculateOrderTotal(items), 5500);
});

test('order validation rejects unknown products and invalid quantities', () => {
    assert.throws(
        () => normalizeOrderItems([{ id: 'unknown', quantity: 1 }]),
        HttpError
    );
    assert.throws(
        () => normalizeOrderItems([{ id: 'raf', quantity: 21 }]),
        HttpError
    );
});

test('order contact validation normalizes phone separators', () => {
    assert.deepEqual(
        validateOrderContact({ customerName: '  Анна  ', phone: '+7 (777) 123-45-67' }),
        { name: 'Анна', phone: '+77771234567' }
    );
    assert.throws(
        () => validateOrderContact({ customerName: 'А', phone: '123' }),
        HttpError
    );
});
