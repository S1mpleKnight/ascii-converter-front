# Стек фронтенда

Дата проверки: 20 декабря 2026.

Стек подтверждён. Каркас Vite/React и первая страница уже собраны в этом репозитории.

Первая страница живёт в этом репозитории `ascii-converter-front`. Backend остаётся HTTP API в соседнем `ascii-image-converter`.

## Рекомендуемый стек

Клиентское SPA: **Vite 8**, **React 19**, **TypeScript**, локализация через **i18next** и **react-i18next**.

| Часть | Проверенная стабильная версия | Зачем |
| --- | --- | --- |
| Vite | 8.4.4 | Dev-сервер, HMR, статическая сборка |
| create-vite | 9.4.1 | Официальный шаблон `react-ts` после подтверждения |
| React | 19.3 (патч 19.3.1) | Экран загрузки, состояния запроса, превью ASCII |
| react-dom | 19.3.1 | Рендер в браузере |
| TypeScript | 7.1.2 | Типы формы, ответа API и ошибок RFC 9457 |
| i18next | 27.2.16 | Словари `en` и `ru`, язык по умолчанию `en` |
| react-i18next | 18.0.4 | Хук `useTranslation` в компонентах React |
| @vitejs/plugin-react | 6.3.1 | Плагин React для Vite 8, подтянется шаблоном |
| Node.js | локально 22.23.4; Vite 8 требует 20.19+ или 22.12+; i18next 27 — Node.js 22+ | Запуск toolchain на Windows |

После подтверждения каркас можно создать командой `npm create vite@latest . -- --template react-ts`, затем добавить `i18next` и `react-i18next`. Сейчас эти команды не запускались.

Маршрутизатор, UI-kit и менеджер серверного состояния в первый релиз не входят: одна страница, один запрос `multipart/form-data`, превью текста.

React рекомендует для новых приложений full-stack фреймворк. Для этой задачи страница собирается с нуля на Vite: backend уже есть, нужен клиентский экран и отдельная статическая сборка. Это как раз случай из раздела «Start From Scratch» в документации React.

## Почему этот стек

Первый релиз: загрузить изображение, показать ASCII в оттенках серого одной короткой рампой символов, скопировать или скачать TXT. PNG в первом релизе нет. Ширина по умолчанию 100, допустимый диапазон 20..200. Фон по умолчанию `dark`: тёмный фон и светлые символы.

Для такого экрана достаточно клиентского приложения:

- Страница пустая до загрузки файла. SSR и серверный HTML не дают выигрыша.
- Файл уходит на уже существующий backend. Второй Node-сервер для рендеринга не нужен.
- Локальная разработка на Windows сводится к двум процессам: Spring Boot на `http://localhost:8080` и Vite на своём порту, по умолчанию `http://localhost:5173`.
- Сборка Vite даёт статические файлы. Их можно выложить отдельно от JAR.
- Загрузка файла в браузере — обычный `FormData` и `fetch`.
- Превью ASCII — `<pre>` с моноширинным шрифтом и горизонтальной прокруткой. React для этого достаточно.
- Два языка интерфейса закрываются словарями i18next без отдельного i18n-фреймворка.

## Сравнение с Vue и Svelte

Оба варианта технически подходят для одной страницы загрузки.

**Vue 3.5.48 + Vite.** Стабильная линия — 3.5.48; 3.6 на дату проверки ещё в статусе release candidate (`v3.6.0-rc.20`). Официальная документация Vue советует брать фреймворк с SSR только когда SSR нужен; иначе достаточно Vite. Для этой задачи Vue SPA справится так же, как React. Рекомендация остаётся на React: официальный шаблон Vite `react-ts`, связка `react-i18next` с React 19.3.1 в собственных devDependencies пакета, и уже согласованный черновик рекомендации.

**Svelte 5.63.0 + Vite.** Лёгкий компилируемый UI, шаблон `svelte-ts` есть у create-vite. Для маленькой формы этого хватит. Рекомендация остаётся на React: у i18next официальная связка именно с React (`react-i18next`), а для Svelte документация i18next отсылает к community-интеграциям. Если позже появятся цвет и дополнительные настройки, экосистема React даёт больший запас готовых решений.

Vue и Svelte остаются запасными вариантами, если пользователь отклонит React.

## Что отклонено

**Next.js, Nuxt, SvelteKit, React Router в режиме framework.** Это application framework с упором на маршруты, SSR и свой серверный контур. Первая версия — одна клиентская страница рядом с уже готовым Spring API.

**Vanilla Vite (`vanilla-ts`).** Хватило бы для формы и `<pre>`, но состояния «файл выбран / идёт запрос / ошибка / результат / ширина / фон / язык» проще держать в компонентной модели.

**Встраивание UI в Spring Boot (Thymeleaf и раздача из того же JAR).** Первая страница живёт в `ascii-converter-front`. Backend остаётся независимым HTTP API.

**Отдельный i18n-фреймворк поверх i18next** (Lingui, FormatJS как основной слой). Для двух языков и одной страницы достаточно i18next и react-i18next.

**Режим `text/plain` у API.** Контракт первого релиза — JSON. Текстовый ответ в API не предусмотрен.

## Как страница будет вызывать backend

Контракт, с которым будет работать UI:

- `POST /api/convert`
- `multipart/form-data`, поля `file`, `width`, `background`
- Успех: JSON `{ "ascii", "width", "height" }`
- Ошибки: RFC 9457 (`application/problem+json`)
- Префикса `/v1` нет
- Режима `text/plain` нет

Значения по умолчанию на форме: `width = 100` (допустимо 20..200), `background = dark`. Смысл `dark`: тёмный фон превью и светлые символы. Значение `light` переключает превью на светлый фон.

На дату этой записи в backend ещё нет контроллера `/api/convert`: в `ascii-image-converter` заданы только лимиты multipart 10MB. UI будет писаться под контракт выше.

Локальная разработка:

1. Backend: `http://localhost:8080`
2. Frontend: свой порт Vite, по умолчанию `http://localhost:5173`
3. Браузер вызывает API напрямую: `POST http://localhost:8080/api/convert`
4. CORS на backend разрешает только локальный origin фронтенда, например `http://localhost:5173`
5. Базовый URL API задаётся переменной `VITE_API_BASE_URL`. В локальной разработке это `http://localhost:8080`

Vite proxy в этой схеме не обязателен: разные origin закрываются CORS только для локального фронтенда. Секретов в `VITE_*` не будет: эти значения попадают в клиентский бандл.

Успешный ответ страница показывает в `<pre>`, копирует `ascii` в буфер и сохраняет `.txt`. Поля `width` и `height` из ответа можно показать рядом с превью. Ошибку RFC 9457 страница разбирает как JSON problem details и показывает пользователю понятный текст на текущем языке UI.

## План i18n

- Языки интерфейса: `en` и `ru`
- Язык по умолчанию: `en`
- Библиотеки: i18next 27.2.16 и react-i18next 18.0.4
- Словари: плоские JSON-ресурсы в репозитории, например `src/locales/en.json` и `src/locales/ru.json`
- Переключатель языка на той же странице; выбранный язык можно хранить в `localStorage`
- Переводятся подписи формы, кнопки, статусы запроса и сообщения об ошибках UI
- Сам ASCII-результат не переводится
- Сообщения problem details с backend показываются как есть, если отдельного кода ошибки для перевода ещё нет

Детектор языка браузера в первый релиз не обязателен: старт всегда с `en`, дальше пользователь переключает язык явно.

## Статус

Каркас и первая страница собраны: загрузка, ширина, фон, превью, копирование, скачивание TXT, языки `en`/`ru`. Конвертация заработает после появления `POST /api/convert` на backend.

## Источники

Проверено 20 декабря 2026.

- Vite Getting Started: https://vite.dev/guide/
- Vite releases: https://vite.dev/releases
- Vite 8.4.4: https://github.com/vitejs/vite/releases/tag/v8.4.4
- Vite npm: https://www.npmjs.com/package/vite
- create-vite npm: https://www.npmjs.com/package/create-vite
- create-vite 9.4.1: https://github.com/vitejs/vite/releases/tag/create-vite%409.4.1
- @vitejs/plugin-react npm: https://www.npmjs.com/package/@vitejs/plugin-react
- React versions: https://react.dev/versions
- React 19.3: https://react.dev/blog/2026/09/09/react-19-3
- React 19.3.1: https://github.com/facebook/react/releases/tag/v19.3.1
- React npm: https://www.npmjs.com/package/react
- Creating a React App: https://react.dev/learn/creating-a-react-app
- TypeScript homepage: https://www.typescriptlang.org/
- TypeScript 7.1: https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/
- TypeScript 7.1.2: https://github.com/microsoft/TypeScript/releases/tag/v7.1.2
- TypeScript npm: https://www.npmjs.com/package/typescript
- i18next: https://www.i18next.com/
- i18next getting started: https://www.i18next.com/overview/getting-started
- i18next npm: https://www.npmjs.com/package/i18next
- i18next 27.2.16: https://github.com/i18next/i18next/releases
- react-i18next: https://react.i18next.com/
- react-i18next npm: https://www.npmjs.com/package/react-i18next
- Vue: https://vuejs.org/
- Vue Quick Start: https://vuejs.org/guide/quick-start.html
- Vue releases: https://github.com/vuejs/core/releases
- Vue npm: https://www.npmjs.com/package/vue
- Svelte overview: https://svelte.dev/docs/svelte/overview
- Svelte npm: https://www.npmjs.com/package/svelte
- RFC 9457: https://www.rfc-editor.org/rfc/rfc9457.html
