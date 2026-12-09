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

async function apiRequest(path, { method = 'GET', body } = {}) {
    const options = {
        method,
        credentials: 'same-origin',
        headers: { Accept: 'application/json' }
    };

    if (body !== undefined) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }

    const response = await fetch(path, options);
    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error('Сервер вернул некорректный ответ. Проверьте настройку API.');
    }

    if (!response.ok) {
        throw new Error(result.error || `Запрос завершился с ошибкой (${response.status}).`);
    }

    return result;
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

checkoutForm.addEventListener('submit', async (event) => {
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

    const submitButton = checkoutForm.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = 'Сохраняем заказ...';
    orderStatus.textContent = '';

    try {
        const result = await apiRequest('/api/orders', {
            method: 'POST',
            body: {
                customerName: name,
                phone: normalizedPhone,
                items: [...orderCart].map(([id, quantity]) => ({ id, quantity }))
            }
        });

        orderCart.clear();
        checkoutForm.reset();
        renderCart();
        orderStatus.textContent = `Спасибо, ${name}! Заказ ${result.order.id.slice(0, 8).toUpperCase()} сохранён.`;
    } catch (error) {
        orderStatus.textContent = error.message || 'Не удалось сохранить заказ. Попробуйте позже.';
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = originalButtonText;
    }
});

renderCart();

const authDialog = document.querySelector('#auth-dialog');
const authClose = document.querySelector('#auth-close');
const accountButton = document.querySelector('#account-button');
const authStatus = document.querySelector('#auth-status');
const loginPanel = document.querySelector('#login-panel');
const registerPanel = document.querySelector('#register-panel');
const resetPanel = document.querySelector('#reset-panel');
const authTabs = document.querySelectorAll('[data-auth-view][role="tab"]');
const toast = document.querySelector('#toast');

let currentUser = null;
let toastTimer = null;

function renderAccountButton() {
    accountButton.textContent = currentUser ? 'Выйти' : 'Войти';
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

    authTabs.forEach((tab) => {
        const isActive = tab.dataset.authView === view;
        tab.classList.toggle('is-active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
    });
    setAuthStatus('');
}

function openAuth(view = 'login') {
    showAuthView(view);
    if (typeof authDialog.showModal === 'function') {
        authDialog.showModal();
    } else {
        authDialog.setAttribute('open', '');
    }
}

accountButton.addEventListener('click', async () => {
    if (!currentUser) {
        openAuth();
        return;
    }

    accountButton.disabled = true;
    try {
        await apiRequest('/api/logout', { method: 'POST' });
        currentUser = null;
        renderAccountButton();
        showToast('Вы вышли из аккаунта.');
    } catch (error) {
        showToast(error.message || 'Не удалось завершить сеанс.');
    } finally {
        accountButton.disabled = false;
    }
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

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setAuthStatus('Введите корректный email.', true);
        setInvalidInput(emailInput);
        return;
    }

    if (password.length < 8 || password.length > 72) {
        setAuthStatus('Пароль должен содержать от 8 до 72 символов.', true);
        setInvalidInput(passwordInput);
        return;
    }

    try {
        const result = await apiRequest('/api/register', {
            method: 'POST',
            body: { name, email, password }
        });
        currentUser = result.user;
        renderAccountButton();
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

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setAuthStatus('Введите корректный email.', true);
        setInvalidInput(emailInput);
        return;
    }

    if (password.length < 8 || password.length > 72) {
        setAuthStatus('Введите пароль от 8 до 72 символов.', true);
        setInvalidInput(passwordInput);
        return;
    }

    try {
        const result = await apiRequest('/api/login', {
            method: 'POST',
            body: { email, password }
        });
        currentUser = result.user;
        renderAccountButton();
        authDialog.close();
        loginPanel.reset();
        showToast(`С возвращением, ${currentUser.name}!`);
    } catch (error) {
        setAuthStatus(error.message || 'Не удалось выполнить вход.', true);
    }
});

async function loadCurrentUser() {
    try {
        const result = await apiRequest('/api/session');
        currentUser = result.user;
        renderAccountButton();
    } catch (error) {
        currentUser = null;
        renderAccountButton();
        showToast(error.message || 'Не удалось проверить подключение к базе данных.');
    }
}

loadCurrentUser();
