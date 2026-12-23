# Стек фронтенда

Дата проверки: 21 декабря 2026.

Каркас Vite/React и первая страница собраны в этом репозитории. Backend — HTTP API в соседнем `ascii-image-converter`. Версия приложения: 1.0.0.

## Стек

Клиентское SPA: **Vite 8**, **React 19**, **TypeScript**, локализация через **i18next** и **react-i18next**.

| Часть | Проверенная стабильная версия | Зачем |
| --- | --- | --- |
| Vite | 8.4.4 | Dev-сервер, HMR, статическая сборка, proxy `/api` |
| React | 19.3.1 | Экран загрузки, состояния запроса, превью ASCII |
| react-dom | 19.3.1 | Рендер в браузере |
| TypeScript | 7.1.2 | Типы формы, ответа API и ошибок RFC 9457 |
| i18next | 27.2.16 | Словари `en` и `ru`, язык по умолчанию `en` |
| react-i18next | 18.0.4 | Хук `useTranslation` в компонентах React |
| @vitejs/plugin-react | 6.3.1 | Плагин React для Vite 8 |
| @fontsource/ibm-plex-sans, @fontsource/ibm-plex-mono | 5.3.1 / 5.3.2 | IBM Plex Sans для интерфейса и IBM Plex Mono для листа, кроме Брайля |
| @fontsource/cascadia-mono | 5.3.1 | Cascadia Mono latin + braille, вес 400, для листа Брайля |
| Node.js | локально 22.23.4; Vite 8 требует 20.19+ или 22.12+; i18next 27 — Node.js 22+ | Запуск toolchain на Windows |

Маршрутизатор, UI-kit и менеджер серверного состояния в первый релиз не входят: одна страница, один запрос `multipart/form-data`, превью текста.

## Первый релиз

Загрузить JPEG, PNG, GIF, BMP, TIFF, статичный WebP, HEIC, AVIF или SVG. Показать ASCII в оттенках серого. Скопировать текст, скачать TXT или скачать изображение листа.

Ширина по умолчанию 100, допустимый диапазон 20..400. Высота необязательна: пустое поле оставляет автоматическую пропорциональную высоту. Заданная высота не меньше этой пропорции и не больше 400. Фон по умолчанию `dark`: тёмный фон и светлые символы. Алгоритм по умолчанию `brightness`. Интерфейс серый: чёрный, белый и серый, без тёплого оттенка. Шрифты IBM Plex Sans, IBM Plex Mono и Cascadia Mono для листа Брайля.

HEIC и AVIF страница принимает. SVG страница принимает. Выгрузка в HEIC или AVIF не делается.

## Как страница вызывает backend

Контракт:

- `POST /api/convert` остаётся синхронным для старых клиентов
- Страница вызывает `POST /api/convert/jobs`, получает `jobId` и опрашивает `GET /api/convert/jobs/{jobId}`
- После успешной конвертации страница шлёт `POST /api/export/jobs` с `convertJobId` и `format`, опрашивает `GET /api/export/jobs/{exportJobId}` и скачивает файл через `GET /api/export/jobs/{exportJobId}/file`. Исходный файл повторно не загружается. TXT по-прежнему собирается в браузере.
- `multipart/form-data`, поля `file`, `width`, `height`, `background`, `ramp`, `algorithm`
- Страница всегда шлёт `algorithm`. Без `algorithm` API использует яркость.
- Если `width` не передан, API берёт 100. Если `background` не передан, API берёт `dark`. Если `height` не передан, API считает пропорциональную высоту
- Успех задачи: статус `SUCCEEDED` и JSON `{ "ascii", "width", "height" }`
- Ошибки: RFC 9457 (`application/problem+json`), язык по `Accept-Language` (`en`/`ru`)
- Префикса `/v1` нет
- Режима `text/plain` нет

Значения по умолчанию на форме совпадают с API: `width = 100`, `background = dark`. Поле высоты на форме пустое, пока пользователь его не заполнит.

Локальная разработка:

1. Backend: `http://localhost:8080`
2. Frontend: Vite, по умолчанию `http://localhost:5173`
3. Браузер вызывает тот же origin: `/api/convert/jobs`, `/api/export/jobs`
4. Vite proxy пересылает `/api` на `http://localhost:8080`
5. CORS на backend по-прежнему разрешает `http://localhost:5173`
6. Базовый URL API можно задать `VITE_API_BASE_URL`. Если переменная пустая, запрос идёт на текущий origin через proxy

Секретов в `VITE_*` нет: эти значения попадают в клиентский бандл.

Успешный ответ страница показывает в `<pre>`, копирует `ascii` в буфер и сохраняет `.txt`. Поля `width` и `height` из ответа стоят рядом с превью. Ошибку RFC 9457 страница разбирает как JSON problem details и показывает `detail` на языке ответа API.

## i18n

- Языки интерфейса: `en` и `ru`
- Язык по умолчанию: `en`
- Словари: `src/locales/en.json` и `src/locales/ru.json`
- Переключатель языка на той же странице
- Переводятся подписи формы, кнопки, статусы запроса и сообщения об ошибках UI
- Сам ASCII-результат не переводится
- Сообщения problem details с backend показываются как есть

Старт всегда с `en`, дальше пользователь переключает язык явно.

## Статус

Страница собрана: загрузка изображения, ширина, высота, фон, алгоритм, рампа, превью ASCII, копирование, скачивание TXT, скачивание изображения, языки `en`/`ru`. Конвертация изображения идёт через `POST /api/convert/jobs`.

## Источники

Проверено 20 декабря 2026, статус приложения сверен 21 декабря 2026.

- Vite Getting Started: https://vite.dev/guide/
- Vite server proxy: https://vite.dev/config/server-options.html#server-proxy
- React versions: https://react.dev/versions
- TypeScript homepage: https://www.typescriptlang.org/
- i18next: https://www.i18next.com/
- react-i18next: https://react.i18next.com/
- RFC 9457: https://www.rfc-editor.org/rfc/rfc9457.html
