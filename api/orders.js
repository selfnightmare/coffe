import { getSql } from '../lib/db.js';
import { calculateOrderTotal, normalizeOrderItems } from '../lib/menu.js';
import { handleApiError, readJsonBody, requireMethod } from '../lib/http.js';
import { getSessionToken, hashSessionToken } from '../lib/session.js';
import { validateOrderContact } from '../lib/validation.js';

export default async function handler(req, res) {
    if (!requireMethod(req, res, 'POST')) {
        return;
    }

    try {
        const body = readJsonBody(req);
        const { name, phone } = validateOrderContact(body);
        const items = normalizeOrderItems(body.items);
        const totalKzt = calculateOrderTotal(items);
        const token = getSessionToken(req);
        const tokenHash = token ? hashSessionToken(token) : null;
        const sql = getSql();
        const rows = await sql`
            WITH active_session AS (
                SELECT user_id
                FROM user_sessions
                WHERE token_hash = ${tokenHash}
                  AND expires_at > NOW()
                LIMIT 1
            ),
            new_order AS (
                INSERT INTO orders (user_id, customer_name, phone, total_kzt)
                VALUES (
                    (SELECT user_id FROM active_session),
                    ${name},
                    ${phone},
                    ${totalKzt}
                )
                RETURNING id
            ),
            new_items AS (
                INSERT INTO order_items (
                    order_id,
                    product_id,
                    product_name,
                    quantity,
                    unit_price_kzt
                )
                SELECT
                    new_order.id,
                    item.product_id,
                    item.product_name,
                    item.quantity,
                    item.unit_price_kzt
                FROM new_order
                CROSS JOIN jsonb_to_recordset(${JSON.stringify(items)}::jsonb) AS item(
                    product_id text,
                    product_name text,
                    quantity integer,
                    unit_price_kzt integer
                )
                RETURNING order_id
            )
            SELECT new_order.id
            FROM new_order
            WHERE (SELECT COUNT(*) FROM new_items) = ${items.length}
        `;

        if (!rows[0]) {
            throw new Error('Order and order items were not saved together.');
        }

        return res.status(201).json({
            order: { id: rows[0].id, totalKzt }
        });
    } catch (error) {
        return handleApiError(res, error, 'Не удалось сохранить заказ. Попробуйте позже.');
    }
}
