# Бистро «Базилик» — заказ еды из ресторана

Учебный проект по дисциплине «Введение в интернет-технологии», **вариант № 16** (группа Б: заказ и бронирование). Рубин А.А. Н255Б

## Рабочий адрес приложения
https://bistro-bazilik.onrender.com

## Тестовая учетная запись
Создается автоматически при инициализации базы данных из переменных окружения:
- **Почта:** `demo@bazilik.ru`
- **Пароль:** `demo12345`

## Структура базы данных (SQLite)

База данных состоит из 5 связанных таблиц:

1. **`users`** — зарегистрированные пользователи:
   - `id` (`INTEGER`, `PRIMARY KEY AUTOINCREMENT`) — идентификатор пользователя;
   - `name` (`TEXT`, `NOT NULL`) — имя;
   - `email` (`TEXT`, `UNIQUE`, `NOT NULL`) — электронная почта (логин);
   - `password_hash` (`TEXT`, `NOT NULL`) — хеш пароля (`bcrypt`);
   - `created_at` (`TEXT`, `NOT NULL`) — дата регистрации.
2. **`sessions`** — активные пользовательские сессии (связь `N:1` с `users`):
   - `token` (`TEXT`, `PRIMARY KEY`) — случайный токен сессии для HttpOnly cookie;
   - `user_id` (`INTEGER`, `FOREIGN KEY -> users(id)`) — владелец сессии;
   - `created_at` (`TEXT`, `NOT NULL`) — время создания сессии.
3. **`dishes`** — каталог блюд (15 позиций):
   - `id` (`INTEGER`, `PRIMARY KEY AUTOINCREMENT`) — идентификатор блюда;
   - `name` (`TEXT`, `NOT NULL`) — название;
   - `category` (`TEXT`, `NOT NULL`) — категория (`pizza`, `pasta`, `soup`, `salad`, `dessert`);
   - `price` (`INTEGER`, `NOT NULL`) — цена в рублях;
   - `weight` (`TEXT`, `NOT NULL`) — вес или объем порции;
   - `calories` (`INTEGER`, `NOT NULL`) — калорийность на 100 г;
   - `prep_time` (`TEXT`, `NOT NULL`) — время приготовления;
   - `description` (`TEXT`, `NOT NULL`) — состав и описание;
   - `image` (`TEXT`, `NOT NULL`) — путь к изображению;
   - `is_popular` (`INTEGER`, `NOT NULL`) — флаг отображения на главной (`1` или `0`).
4. **`orders`** — оформленные заказы (связь `N:1` с `users`):
   - `id` (`INTEGER`, `PRIMARY KEY AUTOINCREMENT`) — номер заказа;
   - `user_id` (`INTEGER`, `FOREIGN KEY -> users(id)`) — заказчик;
   - `customer_name` (`TEXT`, `NOT NULL`) — имя получателя;
   - `phone` (`TEXT`, `NOT NULL`) — контактный телефон;
   - `address` (`TEXT`, `NOT NULL`) — адрес доставки;
   - `delivery_time` (`TEXT`, `NOT NULL`) — желаемое время доставки;
   - `comment` (`TEXT`) — комментарий курьеру;
   - `status` (`TEXT`, `NOT NULL`) — статус приготовления (по умолчанию `'Готовится'`);
   - `total_price` (`INTEGER`, `NOT NULL`) — итоговая стоимость заказа;
   - `created_at` (`TEXT`, `NOT NULL`) — дата и время оформления.
5. **`order_items`** — позиции внутри заказа (связь `N:1` с `orders` и `dishes`):
   - `id` (`INTEGER`, `PRIMARY KEY AUTOINCREMENT`) — идентификатор записи;
   - `order_id` (`INTEGER`, `FOREIGN KEY -> orders(id)`) — ссылка на заказ;
   - `dish_id` (`INTEGER`, `FOREIGN KEY -> dishes(id)`) — ссылка на блюдо;
   - `quantity` (`INTEGER`, `NOT NULL`) — количество порций;
   - `price` (`INTEGER`, `NOT NULL`) — цена блюда на момент заказа.

## Запуск через Docker

1. Создайте файл `.env` на основе шаблона `.env.example`:
   ```bash
   cp .env.example .env
   ```
2. Соберите образ и запустите контейнер:
   ```bash
   docker build -t bistro-bazilik .
   docker run -p 8000:8000 --env-file .env bistro-bazilik
   ```
3. Откройте в браузере `http://localhost:8000`.

## Локальный запуск без Docker

```bash
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```
После запуска приложение доступно по адресу `http://127.0.0.1:8000`.

## Что реализовано по этапам

- **ПР 1 (ветка `pr1-layout`):** семантическая разметка 5 HTML-страниц, единая таблица стилей (Grid, Flexbox, адаптивность от 360 px), собственный SVG-логотип и `TZ.md`.
- **ПР 2 (ветка `pr2-js-api`):** фильтрация, сортировка и поиск в меню без перезагрузки страницы, корзина в `localStorage`, клиентская валидация форм, расчет времени доставки по текущей погоде через внешний API Open-Meteo с обработкой ошибок сети.
- **ПР 3 (ветка `pr3-backend`):** сервер на FastAPI, база данных SQLite с параметризованными запросами, регистрация и вход с хешированием паролей (`bcrypt`) и HttpOnly cookie, оформление заказов и просмотр их статуса в личном кабинете.
- **ПР 4 (ветка `pr4-deploy`):** вынос конфигурации в переменные окружения (`.env`), контейнеризация в `Dockerfile`, публикация на хостинге с поддержкой HTTPS.
