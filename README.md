# CV Builder

CV Builder помогает сотруднику заполнить профессиональный профиль и собрать резюме.

- Регистрация, вход, подтверждение почты, восстановление и смена пароля.
- Поиск сотрудников по имени, фамилии и email, сортировка и переход к нужной странице списка.
- Редактирование своего профиля, загрузка аватара, управление навыками и языками.
- Создание и редактирование CV, управление навыками и проектами, предпросмотр и экспорт PDF.
- Светлая и тёмная темы, переключение языка интерфейса.

## Зависимости

- **Next.js, React, TypeScript** — приложение, маршруты и серверный рендеринг.
- **GraphQL и Apollo Client** — запросы к API, **Zustand** — общие настройки интерфейса.
- **shadcn/ui, Base UI, Tailwind CSS, Lucide** — компоненты, стили и иконки.
- **React Hook Form и Zod** — формы и проверка данных.
- **Vitest, React Testing Library и jsdom** — unit-тесты, **ESLint** — проверка кода.

Версии и полный список пакетов есть в [package.json](package.json).

## Локальный запуск

1. Установите Node.js 24 с npm.
2. Запустите [исходный бэкенд CV Builder](https://github.com/innowise-frontend/cv-backend/tree/0317d13) и PostgreSQL по инструкции бэкенда. Для новой локальной базы загрузите резервную копию из репозитория бэкенда командой `pnpm run backup`.
3. В корне фронтенда создайте `.env.local` с адресом запущенного GraphQL API.

   ```dotenv
   NEXT_PUBLIC_GRAPHQL_URL=http://localhost:3001/api/graphql
   ```

4. Установите зависимости и запустите фронтенд.

   ```sh
   npm ci
   npm run dev
   ```

5. Откройте [http://localhost:3000](http://localhost:3000). Можно зарегистрировать сотрудника или войти в существующую учётную запись.

Почта для подтверждения и сброса пароля требует `SMTP_URL` и `MAIL_FROM` в окружении бэкенда. Для загрузки аватаров бэкенд использует `CLOUDINARY_URL`, для экспорта PDF — `CHROME_WS`.

Для локальной работы без Cloudinary можно запустить файловое хранилище из этого репозитория. Ниже команды для PowerShell.

```powershell
$env:LOCAL_AVATAR_SECRET = 'local-development-secret'
$env:LOCAL_AVATAR_DIRECTORY = Join-Path $env:LOCALAPPDATA 'CVBuilder/avatars'
node scripts/local-avatar-storage.mjs
```

На том же компьютере задайте бэкенду `CLOUDINARY_URL=cloudinary://cv-local:local-development-secret@cv-local?upload_prefix=http%3A%2F%2F127.0.0.1%3A3023`. Значение секрета должно совпадать в обоих процессах.

## Unit-тесты

После `npm ci` выполните команду ниже.

```sh
npm test
```

Тесты работают без запущенного API. Для проверки кода запустите `npm run lint`.

## Production-сборка

Задайте `NEXT_PUBLIC_GRAPHQL_URL` перед сборкой. GraphQL должен быть доступен серверу Next.js и браузеру. Для сайта на HTTPS используйте HTTPS и для API.

```sh
npm ci
npm run build
npm start
```
