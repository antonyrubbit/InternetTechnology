const CART_KEY = 'bazilik_cart';
const WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=59.93&longitude=30.31&current=temperature_2m,precipitation,wind_speed_10m';

// --- Корзина (localStorage) ---

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

function updateCartBadge() {
  const totalQty = getCart().reduce((sum, item) => sum + item.qty, 0);
  const badges = document.querySelectorAll('#cart-count, #floating-cart-count');

  badges.forEach(badge => {
    badge.textContent = String(totalQty);
    badge.classList.toggle('is-hidden', totalQty === 0);
  });
}

function addToCart(item) {
  const cart = getCart();
  const existing = cart.find(entry => Number(entry.id) === Number(item.id));

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: Number(item.id), name: item.name, price: Number(item.price), qty: 1 });
  }
  saveCart(cart);

  const floatingCart = document.querySelector('.floating-cart');
  if (floatingCart) {
    floatingCart.classList.add('is-updated');
    setTimeout(() => {
      floatingCart.classList.remove('is-updated');
    }, 250);
  }
}

// --- Меню: фильтрация, сортировка и добавление в корзину ---

function initMenu() {
  const grid = document.querySelector('#dish-grid');
  const form = document.querySelector('#filter-form');
  const emptyMsg = document.querySelector('#menu-empty');
  if (!grid || !form) return;

  const cards = Array.from(grid.querySelectorAll('.card'));
  const categorySelect = form.querySelector('#category');
  const sortSelect = form.querySelector('#sort');
  const searchInput = form.querySelector('#search');

  function applyFilters() {
    const category = categorySelect.value;
    const query = searchInput.value.trim().toLowerCase();
    const sortMode = sortSelect.value;

    const visible = cards.filter(card => {
      const matchCat = category === 'all' || card.dataset.category === category;
      const name = (card.dataset.name ?? '').toLowerCase();
      const matchText = name.includes(query);
      return matchCat && matchText;
    });

    if (sortMode === 'price-asc') {
      visible.sort((a, b) => Number(a.dataset.price) - Number(b.dataset.price));
    } else if (sortMode === 'price-desc') {
      visible.sort((a, b) => Number(b.dataset.price) - Number(a.dataset.price));
    }

    cards.forEach(card => card.classList.add('is-hidden'));

    const fragment = document.createDocumentFragment();
    visible.forEach(card => {
      card.classList.remove('is-hidden');
      fragment.append(card);
    });
    grid.append(fragment);

    if (emptyMsg) {
      emptyMsg.classList.toggle('is-hidden', visible.length > 0);
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    applyFilters();
  });
  categorySelect.addEventListener('change', applyFilters);
  sortSelect.addEventListener('change', applyFilters);
  searchInput.addEventListener('input', applyFilters);

  // Делегирование кликов по кнопкам "В корзину"
  grid.addEventListener('click', event => {
    const btn = event.target.closest('.js-add-cart');
    if (!btn) return;

    const card = btn.closest('.card');
    addToCart({
      id: card.dataset.id,
      name: card.dataset.name,
      price: Number(card.dataset.price),
    });

    btn.textContent = 'Добавлено';
    setTimeout(() => {
      btn.textContent = 'В корзину';
    }, 900);
  });
}

// --- Страница заказа: рендер корзины и валидация ---

function renderCart() {
  const list = document.querySelector('#cart-list');
  const emptyMsg = document.querySelector('#cart-empty');
  const summary = document.querySelector('#cart-summary');
  const totalEl = document.querySelector('#cart-total');
  if (!list) return;

  const cart = getCart();
  list.textContent = '';

  if (cart.length === 0) {
    emptyMsg.classList.remove('is-hidden');
    summary.classList.add('is-hidden');
    return;
  }

  emptyMsg.classList.add('is-hidden');
  summary.classList.remove('is-hidden');

  const fragment = document.createDocumentFragment();
  let total = 0;

  cart.forEach(item => {
    total += item.price * item.qty;

    const li = document.createElement('li');
    li.className = 'order-item';
    li.dataset.id = item.id;

    const info = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = item.name;
    const sub = document.createElement('p');
    sub.className = 'muted';
    sub.textContent = `${item.price} ₽ × ${item.qty} шт.`;
    info.append(title, sub);

    const controls = document.createElement('div');
    controls.className = 'qty-controls';

    const decBtn = document.createElement('button');
    decBtn.type = 'button';
    decBtn.className = 'btn btn-outline btn-small js-qty-dec';
    decBtn.textContent = '−';
    decBtn.setAttribute('aria-label', `Уменьшить количество ${item.name}`);

    const incBtn = document.createElement('button');
    incBtn.type = 'button';
    incBtn.className = 'btn btn-outline btn-small js-qty-inc';
    incBtn.textContent = '+';
    incBtn.setAttribute('aria-label', `Увеличить количество ${item.name}`);

    const sumEl = document.createElement('strong');
    sumEl.textContent = `${item.price * item.qty} ₽`;

    controls.append(decBtn, incBtn, sumEl);
    li.append(info, controls);
    fragment.append(li);
  });

  list.append(fragment);
  totalEl.textContent = `${total} ₽`;
}

function initOrderPage() {
  const list = document.querySelector('#cart-list');
  const form = document.querySelector('#order-form');
  const statusBox = document.querySelector('#order-status');
  if (!list || !form) return;

  renderCart();

  list.addEventListener('click', event => {
    const itemEl = event.target.closest('.order-item');
    if (!itemEl) return;

    const id = itemEl.dataset.id;
    const cart = getCart();
    const entry = cart.find(item => item.id === id);
    if (!entry) return;

    if (event.target.closest('.js-qty-inc')) {
      entry.qty += 1;
    } else if (event.target.closest('.js-qty-dec')) {
      entry.qty -= 1;
    } else {
      return;
    }

    saveCart(cart.filter(item => item.qty > 0));
    renderCart();
  });

  bindValidation(form, () => {
    if (getCart().length === 0) {
      showFormStatus(statusBox, 'Добавьте хотя бы одно блюдо в корзину перед оформлением.', true);
      return;
    }
    const data = new FormData(form);
    const name = data.get('name');
    showFormStatus(statusBox, `${name}, заказ проверен и готов к отправке (сохранение появится в ПР 3).`, false);
    form.reset();
    saveCart([]);
    renderCart();
  });
}

// --- Валидация форм ---

function showFieldError(field, message) {
  const errEl = document.querySelector(`#err-${field.id}`);
  field.classList.add('is-error');
  field.setAttribute('aria-invalid', 'true');
  if (errEl) errEl.textContent = message;
}

function clearFieldError(field) {
  const errEl = document.querySelector(`#err-${field.id}`);
  field.classList.remove('is-error');
  field.removeAttribute('aria-invalid');
  if (errEl) errEl.textContent = '';
}

function validateField(field) {
  if (field.validity.valid) {
    clearFieldError(field);
    return true;
  }

  if (field.validity.valueMissing) {
    showFieldError(field, 'Заполните это поле');
  } else if (field.validity.typeMismatch) {
    showFieldError(field, 'Проверьте формат адреса почты');
  } else if (field.validity.tooShort) {
    showFieldError(field, `Минимум символов: ${field.minLength}`);
  } else if (field.validity.patternMismatch) {
    showFieldError(field, 'Укажите корректный номер телефона');
  } else {
    showFieldError(field, 'Некорректное значение');
  }
  return false;
}

function showFormStatus(box, text, isError) {
  if (!box) return;
  box.textContent = text;
  box.classList.remove('is-hidden', 'is-error', 'is-success');
  box.classList.add(isError ? 'is-error' : 'is-success');
}

function bindValidation(form, onValid) {
  const fields = Array.from(form.querySelectorAll('input, textarea'));

  fields.forEach(field => {
    field.addEventListener('input', () => validateField(field));
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const results = fields.map(validateField);
    if (results.every(Boolean)) {
      onValid();
    }
  });
}

function initFeedbackForm() {
  const form = document.querySelector('#feedback-form');
  const statusBox = document.querySelector('#fb-status');
  if (!form) return;

  bindValidation(form, () => {
    const data = new FormData(form);
    showFormStatus(
      statusBox,
      `Спасибо, ${data.get('name')}! Сообщение проверено и принято.`,
      false
    );
    form.reset();
  });
}

// --- Внешний API: Open-Meteo (погода и время доставки) ---

async function loadWeather() {
  const box = document.querySelector('#delivery-weather');
  if (!box) return;

  box.classList.remove('is-error');
  box.textContent = 'Загружаем погоду для расчета времени доставки...';

  try {
    const response = await fetch(WEATHER_URL);
    if (!response.ok) {
      throw new Error(`Сервер ответил кодом ${response.status}`);
    }

    const data = await response.json();
    const current = data.current;

    if (!current || current.temperature_2m === undefined) {
      box.textContent = 'Данные о погоде временно отсутствуют. Стандартное время доставки: 40–45 мин.';
      return;
    }

    const temp = Math.round(current.temperature_2m);
    const hasRainOrSnow = current.precipitation > 0;
    const isWindy = current.wind_speed_10m > 25;

    let eta = '35–45 мин';
    let note = 'Погода благоприятная, доставим быстро.';

    if (hasRainOrSnow || isWindy) {
      eta = '50–60 мин';
      note = 'На улице осадки или сильный ветер — курьеры едут осторожнее.';
    }

    box.textContent = '';
    const p = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = `Расчетное время доставки: ${eta}. `;
    p.append(strong, `В Санкт-Петербурге сейчас ${temp} °C. ${note}`);
    box.append(p);
  } catch {
    box.classList.add('is-error');
    box.textContent = '';

    const p = document.createElement('p');
    p.textContent = 'Не удалось загрузить погоду. Ориентировочное время доставки: 45 мин.';

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'btn btn-outline btn-small';
    retryBtn.textContent = 'Повторить';
    retryBtn.addEventListener('click', loadWeather);

    box.append(p, retryBtn);
  }
}

// --- Запуск ---

updateCartBadge();
initMenu();
initOrderPage();
initFeedbackForm();
loadWeather();