const recommendations = {
    espresso: {
        name: 'Эспрессо',
        description: 'Крепкий, насыщенный кофе без лишнего.',
        cardId: 'drink-espresso'
    },
    cappuccino: {
        name: 'Капучино',
        description: 'Мягкий баланс эспрессо и молочной пены.',
        cardId: 'drink-cappuccino'
    },
    latte: {
        name: 'Латте',
        description: 'Нежный кофейный вкус с большим количеством молока.',
        cardId: 'drink-latte'
    },
    raf: {
        name: 'Раф',
        description: 'Сливочный напиток с ванилью — для особенного настроения.',
        cardId: 'drink-raf'
    }
};

const choiceButtons = document.querySelectorAll('.choice-button[data-drink]');
const recommendation = document.querySelector('#recommendation');
const recommendationName = document.querySelector('#recommendation-name');
const recommendationDescription = document.querySelector('#recommendation-description');
const recommendationLink = document.querySelector('#recommendation-link');

choiceButtons.forEach((button) => {
    button.addEventListener('click', () => {
        const selectedDrink = recommendations[button.dataset.drink];

        if (!selectedDrink) {
            throw new Error(`Unknown drink selection: ${button.dataset.drink}`);
        }

        choiceButtons.forEach((choice) => {
            choice.setAttribute('aria-pressed', String(choice === button));
        });

        recommendationName.textContent = selectedDrink.name;
        recommendationDescription.textContent = selectedDrink.description;
        recommendationLink.href = `#${selectedDrink.cardId}`;
        recommendation.hidden = false;

        document.querySelectorAll('.drink-card').forEach((card) => {
            card.classList.toggle('is-highlighted', card.id === selectedDrink.cardId);
        });
    });
});

const menuProducts = new Map(
    [...document.querySelectorAll('.drink-card[data-drink-card]')].map((card) => [
        card.dataset.drinkCard,
        {
            id: card.dataset.drinkCard,
            name: card.querySelector('h3').textContent,
            price: Number(card.dataset.price)
        }
    ])
);
const orderCart = new Map();
const cartCount = document.querySelector('#cart-count');
const orderSummary = document.querySelector('#order-summary');
const orderEmpty = document.querySelector('#order-empty');
const orderItems = document.querySelector('#order-items');
const orderTotal = document.querySelector('#order-total');
const orderTotalPrice = document.querySelector('#order-total-price');
const checkoutForm = document.querySelector('#checkout-form');
const orderStatus = document.querySelector('#order-status');
const formatPrice = new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 0
});

function formatKzt(amount) {
    return `${formatPrice.format(amount)} ₸`;
}

function renderCart() {
    orderItems.replaceChildren();

    let itemCount = 0;
    let total = 0;

    orderCart.forEach((quantity, productId) => {
        const product = menuProducts.get(productId);
        itemCount += quantity;
        total += product.price * quantity;

        const item = document.createElement('li');
        item.className = 'order-item';

        const details = document.createElement('div');
        details.className = 'order-item-details';

        const name = document.createElement('strong');
        name.textContent = product.name;

        const unitPrice = document.createElement('span');
        unitPrice.textContent = `${formatKzt(product.price)} за шт.`;
        details.append(name, unitPrice);

        const controls = document.createElement('div');
        controls.className = 'quantity-controls';

        const decreaseButton = document.createElement('button');
        decreaseButton.className = 'quantity-button';
        decreaseButton.type = 'button';
        decreaseButton.dataset.cartAction = 'decrease';
        decreaseButton.dataset.productId = productId;
        decreaseButton.setAttribute('aria-label', `Уменьшить количество: ${product.name}`);
        decreaseButton.textContent = '−';

        const quantityLabel = document.createElement('span');
        quantityLabel.className = 'item-quantity';
        quantityLabel.textContent = String(quantity);

        const increaseButton = document.createElement('button');
        increaseButton.className = 'quantity-button';
        increaseButton.type = 'button';
        increaseButton.dataset.cartAction = 'increase';
        increaseButton.dataset.productId = productId;
        increaseButton.setAttribute('aria-label', `Увеличить количество: ${product.name}`);
        increaseButton.textContent = '+';

        controls.append(decreaseButton, quantityLabel, increaseButton);

        const subtotal = document.createElement('strong');
        subtotal.className = 'order-item-subtotal';
        subtotal.textContent = formatKzt(product.price * quantity);

        item.append(details, controls, subtotal);
        orderItems.append(item);
    });

    const hasItems = itemCount > 0;
    cartCount.textContent = String(itemCount);
    orderSummary.textContent = hasItems ? `Добавлено напитков: ${itemCount}` : 'Корзина пока пуста';
    orderEmpty.hidden = hasItems;
    orderItems.hidden = !hasItems;
    orderTotal.hidden = !hasItems;
    checkoutForm.hidden = !hasItems;
    orderTotalPrice.textContent = formatKzt(total);

    document.querySelectorAll('[data-add-to-order]').forEach((button) => {
        const productId = button.closest('.drink-card').dataset.drinkCard;
        button.textContent = orderCart.has(productId) ? 'Добавить ещё' : 'Добавить в заказ';
    });
}

document.querySelectorAll('[data-add-to-order]').forEach((button) => {
    button.addEventListener('click', () => {
        const productId = button.closest('.drink-card').dataset.drinkCard;

        if (!menuProducts.has(productId)) {
            throw new Error(`Unknown menu product: ${productId}`);
        }

        orderCart.set(productId, (orderCart.get(productId) || 0) + 1);
        orderStatus.textContent = '';
        renderCart();
    });
});

orderItems.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) {
        return;
    }

    const button = event.target.closest('button[data-cart-action]');

    if (!button) {
        return;
    }

    const productId = button.dataset.productId;
    const quantity = orderCart.get(productId);

    if (button.dataset.cartAction === 'increase') {
        orderCart.set(productId, quantity + 1);
    } else if (button.dataset.cartAction === 'decrease') {
        if (quantity === 1) {
            orderCart.delete(productId);
        } else {
            orderCart.set(productId, quantity - 1);
        }
    }

    orderStatus.textContent = '';
    renderCart();
});

checkoutForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = checkoutForm.elements.namedItem('customerName').value.trim();
    const phone = checkoutForm.elements.namedItem('phone').value.trim();
    const normalizedPhone = phone.replace(/[^\d+]/g, '');

    if (!name || !phone) {
        orderStatus.textContent = 'Укажите имя и телефон для самовывоза.';
        return;
    }

    if (!/^(\+7|8)\d{10}$/.test(normalizedPhone)) {
        orderStatus.textContent = 'Введите казахстанский номер в формате +7 777 777 7777.';
        return;
    }

    orderStatus.textContent = `Спасибо, ${name}! Заказ рассчитан в демо-режиме и не отправлен в кофейню.`;
});

renderCart();

const authDialog = document.querySelector('#auth-dialog');
const authClose = document.querySelector('#auth-close');
const accountButton = document.querySelector('#account-button');
const authStatus = document.querySelector('#auth-status');
const loginPanel = document.querySelector('#login-panel');
const registerPanel = document.querySelector('#register-panel');
const resetPanel = document.querySelector('#reset-panel');
const resetCodeBlock = document.querySelector('#reset-code');
const resetPasswordButton = document.querySelector('#reset-password-button');
const authTabs = document.querySelectorAll('[data-auth-view][role="tab"]');
const toast = document.querySelector('#toast');

const AUTH_USERS_KEY = 'chifirok_demo_users';
const AUTH_SESSION_KEY = 'chifirok_demo_session';
let resetRequest = null;
let toastTimer = null;

function getUsers() {
    try {
        return JSON.parse(localStorage.getItem(AUTH_USERS_KEY) || '[]');
    } catch {
        return [];
    }
}

function saveUsers(users) {
    localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
}

function getSession() {
    try {
        return JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || 'null');
    } catch {
        return null;
    }
}

function setSession(session) {
    if (session) {
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    } else {
        localStorage.removeItem(AUTH_SESSION_KEY);
    }
    renderAccountButton();
}

function renderAccountButton() {
    const session = getSession();
    accountButton.textContent = session ? 'Выйти' : 'Войти';
}

function showToast(message) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.hidden = false;
    toastTimer = window.setTimeout(() => {
        toast.hidden = true;
    }, 3500);
}

function setAuthStatus(message, isError = false) {
    authStatus.textContent = message;
    authStatus.classList.toggle('is-error', isError);
}

function clearAuthErrors(form) {
    form.querySelectorAll('[aria-invalid="true"]').forEach((input) => {
        input.removeAttribute('aria-invalid');
    });
}

function setInvalidInput(input) {
    input.setAttribute('aria-invalid', 'true');
    input.focus();
}

function showAuthView(view) {
    const loginVisible = view === 'login';
    const registerVisible = view === 'register';
    const resetVisible = view === 'reset';

    loginPanel.hidden = !loginVisible;
    registerPanel.hidden = !registerVisible;
    resetPanel.hidden = !resetVisible;
    resetCodeBlock.hidden = view === 'reset' ? resetCodeBlock.hidden : true;

    authTabs.forEach((tab) => {
        const isActive = tab.dataset.authView === view;
        tab.classList.toggle('is-active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
    });
    setAuthStatus('');
}

function bytesToHex(bytes) {
    return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
    const bytes = new Uint8Array(hex.length / 2);
    for (let index = 0; index < bytes.length; index += 1) {
        bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
    }
    return bytes;
}

async function hashPassword(password, saltHex) {
    if (!window.crypto?.subtle) {
        throw new Error('Ваш браузер не поддерживает защищённое хеширование.');
    }

    const encoder = new TextEncoder();
    const salt = saltHex ? hexToBytes(saltHex) : crypto.getRandomValues(new Uint8Array(16));
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        'PBKDF2',
        false,
        ['deriveBits']
    );
    const derived = await crypto.subtle.deriveBits(
        {
            name: 'PBKDF2',
            salt,
            iterations: 120000,
            hash: 'SHA-256'
        },
        keyMaterial,
        256
    );

    return {
        hash: bytesToHex(new Uint8Array(derived)),
        salt: bytesToHex(salt)
    };
}

function openAuth(view = 'login') {
    showAuthView(view);
    if (typeof authDialog.showModal === 'function') {
        authDialog.showModal();
    } else {
        authDialog.setAttribute('open', '');
    }
}

accountButton.addEventListener('click', () => {
    if (getSession()) {
        setSession(null);
        showToast('Вы вышли из аккаунта.');
        return;
    }
    openAuth();
});

authClose.addEventListener('click', () => authDialog.close());

authDialog.addEventListener('click', (event) => {
    if (event.target === authDialog) {
        authDialog.close();
    }
});

document.querySelectorAll('[data-auth-view]').forEach((control) => {
    control.addEventListener('click', () => {
        showAuthView(control.dataset.authView);
    });
});

authTabs.forEach((tab) => {
    tab.addEventListener('click', () => showAuthView(tab.dataset.authView));
});

registerPanel.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearAuthErrors(registerPanel);

    const data = new FormData(registerPanel);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim().toLowerCase();
    const password = String(data.get('password') || '');
    const nameInput = registerPanel.elements.namedItem('name');
    const emailInput = registerPanel.elements.namedItem('email');
    const passwordInput = registerPanel.elements.namedItem('password');

    if (name.length < 2) {
        setAuthStatus('Введите имя не короче двух символов.', true);
        setInvalidInput(nameInput);
        return;
    }

    if (!email.includes('@') || !email.includes('.')) {
        setAuthStatus('Введите корректный email.', true);
        setInvalidInput(emailInput);
        return;
    }

    if (password.length < 8) {
        setAuthStatus('Пароль должен содержать не менее 8 символов.', true);
        setInvalidInput(passwordInput);
        return;
    }

    const users = getUsers();
    if (users.some((user) => user.email === email)) {
        setAuthStatus('Аккаунт с таким email уже существует.', true);
        setInvalidInput(emailInput);
        return;
    }

    try {
        const passwordData = await hashPassword(password);
        users.push({
            id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
            name,
            email,
            passwordHash: passwordData.hash,
            passwordSalt: passwordData.salt,
            createdAt: new Date().toISOString()
        });
        saveUsers(users);
        setSession({ name, email });
        authDialog.close();
        registerPanel.reset();
        showToast(`Аккаунт создан. Добро пожаловать, ${name}!`);
    } catch (error) {
        setAuthStatus(error.message || 'Не удалось создать аккаунт.', true);
    }
});

loginPanel.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearAuthErrors(loginPanel);

    const data = new FormData(loginPanel);
    const email = String(data.get('email') || '').trim().toLowerCase();
    const password = String(data.get('password') || '');
    const emailInput = loginPanel.elements.namedItem('email');
    const passwordInput = loginPanel.elements.namedItem('password');
    const user = getUsers().find((candidate) => candidate.email === email);

    if (!user) {
        setAuthStatus('Аккаунт с таким email не найден.', true);
        setInvalidInput(emailInput);
        return;
    }

    if (password.length < 8) {
        setAuthStatus('Введите пароль не короче 8 символов.', true);
        setInvalidInput(passwordInput);
        return;
    }

    try {
        const passwordData = await hashPassword(password, user.passwordSalt);
        if (passwordData.hash !== user.passwordHash) {
            setAuthStatus('Неверный email или пароль.', true);
            setInvalidInput(passwordInput);
            return;
        }

        setSession({ name: user.name, email: user.email });
        authDialog.close();
        loginPanel.reset();
        showToast(`С возвращением, ${user.name}!`);
    } catch (error) {
        setAuthStatus(error.message || 'Не удалось выполнить вход.', true);
    }
});

resetPanel.addEventListener('submit', (event) => {
    event.preventDefault();

    if (event.submitter && event.submitter !== resetPasswordButton) {
        const data = new FormData(resetPanel);
        const email = String(data.get('email') || '').trim().toLowerCase();
        const emailInput = resetPanel.elements.namedItem('email');
        const user = getUsers().find((candidate) => candidate.email === email);

        if (!user) {
            setAuthStatus('Аккаунт с таким email не найден.', true);
            setInvalidInput(emailInput);
            return;
        }

        const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
        resetRequest = {
            email,
            code,
            expiresAt: Date.now() + 15 * 60 * 1000
        };
        resetCodeBlock.hidden = false;
        resetPasswordButton.disabled = false;
        setAuthStatus(`Демо-код сброса: ${code}`);
        resetCodeBlock.querySelector('[name="code"]').focus();
    }
});

resetPasswordButton.addEventListener('click', async () => {
    if (!resetRequest || resetRequest.expiresAt < Date.now()) {
        resetRequest = null;
        resetCodeBlock.hidden = true;
        setAuthStatus('Код сброса истёк. Запросите новый код.', true);
        return;
    }

    const codeInput = resetCodeBlock.querySelector('[name="code"]');
    const newPasswordInput = resetCodeBlock.querySelector('[name="newPassword"]');
    const code = codeInput.value.trim();
    const newPassword = newPasswordInput.value;

    if (code !== resetRequest.code) {
        setAuthStatus('Код сброса указан неверно.', true);
        setInvalidInput(codeInput);
        return;
    }

    if (newPassword.length < 8) {
        setAuthStatus('Новый пароль должен содержать не менее 8 символов.', true);
        setInvalidInput(newPasswordInput);
        return;
    }

    try {
        const users = getUsers();
        const user = users.find((candidate) => candidate.email === resetRequest.email);
        if (!user) {
            throw new Error('Аккаунт больше не существует.');
        }

        const passwordData = await hashPassword(newPassword);
        user.passwordHash = passwordData.hash;
        user.passwordSalt = passwordData.salt;
        saveUsers(users);
        resetRequest = null;
        resetCodeBlock.hidden = true;
        resetPanel.reset();
        showAuthView('login');
        showToast('Пароль успешно изменён.');
    } catch (error) {
        setAuthStatus(error.message || 'Не удалось сменить пароль.', true);
    }
});

renderAccountButton();
