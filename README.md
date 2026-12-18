# Домашние запасы | Лабораторная работа 4

Клиент для [home-inventory-api](https://github.com/Marussia253/home-inventory-api). Введите http://localhost:8000 и нажмите «Подключиться». Кнопка в шапке меняет адрес. После успешного ответа он сохраняется в localStorage под ключом inventory.server. Карточки переключают фильтры. В «Списке покупок» указана разница до минимума. Кнопки изменяют запас на единицу, последний дробный остаток можно уменьшить до нуля. Дробные значения вводятся в форме изменения.

## Запуск API

Образ сервера в GHCR — `ghcr.io/marussia253/home-inventory-api:latest`. Требуются Docker Desktop и свободный порт 8000.

```sh
docker pull ghcr.io/marussia253/home-inventory-api:latest
docker run --rm -p 127.0.0.1:8000:8000 -v home-inventory:/data ghcr.io/marussia253/home-inventory-api:latest
```

Оставьте терминал открытым. Проверьте http://localhost:8000/products. Остановка через Ctrl+C. Повторный запуск с тем же томом сохраняет базу. Без параметра -v приложение тоже работает, но новый контейнер получит другую базу. API без авторизации, используйте локальный порт.

Страницы проекта — [сайт](https://marussia253.github.io/home-inventory-web/) и [Swagger UI](https://marussia253.github.io/home-inventory-api/). Для сборки из исходников выполните в корне home-inventory-api следующие команды.

```sh
docker build -t home-inventory-api:course .
docker run --rm -p 127.0.0.1:8000:8000 -v home-inventory:/data home-inventory-api:course
```

Если браузер запрашивает доступ к локальной сети, разрешите его для доверенного сайта. При ошибке откройте http://127.0.0.1:8000/products и укажите http://127.0.0.1:8000 в шапке. На телефоне localhost означает сам телефон. Для демонстрации открывайте сайт на компьютере с Docker.

## Разработка

Нужны Node.js 24 и npm. Выполните в корне проекта.

```sh
npm ci
npm test
npm run lint
npm run build
npm run dev
```

Откройте http://localhost:5173/home-inventory-web/. Для проверки dist остановите dev и выполните `npm run preview`, затем откройте http://localhost:4173/home-inventory-web/. Порты должны быть свободны для соответствия CORS. Vite задаёт путь репозитория через base в vite.config.js.

В src/core.js находятся запросы и фильтры, в src/main.js обработчики форм, в src/style.css адаптивное оформление. Vitest проверяет логику в src/core.test.js. ESLint читает eslint.config.js. В .github/workflows/ci.yml матрица запускает две независимые проверки PR и main. После обеих в main собирается dist и публикуется через Pages. В Settings → Pages выберите GitHub Actions и укажите ссылку на сайт в About. Поле private в package.json защищает от случайного npm publish и не управляет видимостью GitHub.

## Проверка результата

Добавьте рис с остатком 1 кг и минимумом 2 кг. В покупках появится 1 кг риса. Нажмите плюс, и рис исчезнет из покупок. Обновите страницу и убедитесь, что приложение подключилось без повторного ввода адреса.
