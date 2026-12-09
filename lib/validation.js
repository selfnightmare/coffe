import { HttpError } from './http.js';

export function validateRegistration(body) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (name.length < 2 || name.length > 80) {
        throw new HttpError(400, 'Имя должно содержать от 2 до 80 символов.');
    }

    if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new HttpError(400, 'Введите корректный email.');
    }

    if (password.length < 8 || password.length > 72) {
        throw new HttpError(400, 'Пароль должен содержать от 8 до 72 символов.');
    }

    return { name, email, password };
}

export function validateLogin(body) {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new HttpError(400, 'Введите корректный email.');
    }

    if (password.length < 8 || password.length > 72) {
        throw new HttpError(400, 'Неверный email или пароль.');
    }

    return { email, password };
}

export function validateOrderContact(body) {
    const name = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.replace(/[^\d+]/g, '') : '';

    if (name.length < 2 || name.length > 80) {
        throw new HttpError(400, 'Имя должно содержать от 2 до 80 символов.');
    }

    if (!/^(\+7|8)\d{10}$/.test(phone)) {
        throw new HttpError(400, 'Введите казахстанский номер в формате +7 777 777 7777.');
    }

    return { name, phone };
}
