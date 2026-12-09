import { HttpError } from './http.js';

export const MENU = Object.freeze({
    espresso: Object.freeze({ name: 'Эспрессо', unitPriceKzt: 1100 }),
    cappuccino: Object.freeze({ name: 'Капучино', unitPriceKzt: 1500 }),
    latte: Object.freeze({ name: 'Латте', unitPriceKzt: 2200 }),
    raf: Object.freeze({ name: 'Раф', unitPriceKzt: 2800 })
});

export function normalizeOrderItems(input) {
    if (!Array.isArray(input) || input.length === 0 || input.length > 10) {
        throw new HttpError(400, 'Добавьте от 1 до 10 видов напитков.');
    }

    const quantities = new Map();
    for (const item of input) {
        if (!item || typeof item.id !== 'string' || !Object.hasOwn(MENU, item.id)) {
            throw new HttpError(400, 'В заказе есть неизвестный напиток.');
        }

        if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
            throw new HttpError(400, 'Количество напитка должно быть от 1 до 20.');
        }

        const quantity = (quantities.get(item.id) || 0) + item.quantity;
        if (quantity > 20) {
            throw new HttpError(400, 'Количество одного напитка не может превышать 20.');
        }
        quantities.set(item.id, quantity);
    }

    return [...quantities].map(([id, quantity]) => ({
        productId: id,
        productName: MENU[id].name,
        quantity,
        unitPriceKzt: MENU[id].unitPriceKzt
    }));
}

export function calculateOrderTotal(items) {
    return items.reduce((total, item) => total + item.quantity * item.unitPriceKzt, 0);
}
