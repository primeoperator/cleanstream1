# CleanStream MVP — статическая версия для GitHub Pages

Это полноценная многостраничная HTML/CSS/JS-версия без сборщика. Страницы переходят друг в друга обычными ссылками и работают на GitHub Pages, включая URL вида `https://username.github.io/repository/`.

## Страницы

- `index.html` — главная и каталог опубликованных стримеров
- `login.html`, `register.html` — вход и регистрация Supabase Auth
- `profile.html` — профиль, тип аккаунта, аватар, выход, восстановление пароля, запрос удаления аккаунта
- `reset-password.html`, `update-password.html` — восстановление и смена пароля
- `dashboard.html` — создание/редактирование публичного профиля стримера, публикация/снятие с публикации
- `creator.html?slug=...` — публичная страница стримера
- `watch.html?slug=...` — WebRTC/WHEP-плеер + Twitch Chat Embed
- `404.html` — страница ошибки

## Публикация на GitHub Pages

1. Распакуй архив.
2. Загрузи **содержимое папки** `cleanstream` в корень репозитория (там должны лежать `index.html`, `assets/`, `supabase/`).
3. В GitHub: Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.
4. Открой опубликованный URL.

## Уже подключённый Supabase

В `assets/config.js` уже указаны URL проекта и публичный publishable key, взятые из текущей рабочей версии. Publishable key можно использовать в браузере. Никогда не добавляй сюда `service_role` или secret key.

В Supabase → Authentication → URL Configuration добавь:
- Site URL: адрес GitHub Pages, например `https://USERNAME.github.io/REPOSITORY/`
- Redirect URLs: `https://USERNAME.github.io/**`

Для password reset и подтверждения email Supabase должен разрешать соответствующие redirect URLs.

## Важно по WHEP / MediaMTX

Плеер отделён от frontend-хостинга. На GitHub Pages работает только сайт; GitHub Pages не принимает WHIP-видеопоток и не является WebRTC media server.

Для локального теста на localhost плеер предложит `http://127.0.0.1:8889/clean/whep`. На GitHub Pages поле WHEP URL по умолчанию пустое. Введи публичный HTTPS WHEP URL своего MediaMTX и нажми «Сохранить endpoint на этом устройстве». Нужны корректные CORS, HTTPS, UDP ICE/media ports и доступность MediaMTX снаружи. Сейчас нет production media endpoint, поэтому публичный просмотр нельзя считать настроенным.

Twitch Chat Embed сам подставляет текущий hostname как `parent`. Поэтому тестировать нужно по HTTPS URL GitHub Pages, не через `file://`.

## Функции, которые уже работают (при корректной схеме и RLS Supabase)

- регистрация, вход, выход, сессия;
- автоматическое создание профиля `profiles`, если его ещё нет;
- изменение display name и типа аккаунта viewer/streamer;
- загрузка аватара в bucket `avatars`;
- каталог `creators` с фильтром и публичными страницами;
- создание/редактирование creator-профиля, draft/published;
- Twitch chat embed на watch page;
- WHEP WebRTC receive player, отключение, звук, fullscreen, статистика, очистка WHEP session;
- password reset/update.

## Важные ограничения MVP

- Платежи и реальные подписки не подключены. Цена на странице — только отображаемое поле из `creators`.
- `account_type` — UI-переключатель, а не полноценная система ролей. В production права надо дополнительно проверять RLS/сервером.
- WHIP-публикация из OBS и выдача авторских ключей пока не включены в этот frontend.
- Удаление пользователя из `auth.users` нельзя безопасно делать напрямую из браузера. Кнопка вызывает `supabase/functions/delete-account`, но она заработает только после развёртывания Edge Function и добавления секрета `SUPABASE_SERVICE_ROLE_KEY` на серверной стороне. Секрет не должен попадать в HTML/JS.

## Удаление аккаунта — серверная функция

Установи Supabase CLI, выполни `supabase functions deploy delete-account`, затем задай secret:
`supabase secrets set SUPABASE_SERVICE_ROLE_KEY=...`
Функция получает JWT текущего пользователя, проверяет его через Supabase Auth и удаляет только его user ID через Admin API.

Перед включением проверь FK-связи. Если `creators`/`subscriptions`/storage-объекты не настроены на cascade, удаление может быть отклонено. Это безопаснее, чем молча удалять связанные данные.

## База данных

Текущая версия использует уже созданные таблицы `profiles`, `creators`, `subscriptions` и bucket `avatars`. Дополнительные SQL-изменения для базовых страниц не требуются. Политики RLS должны разрешать:
- публичный SELECT опубликованных creators;
- владельцу SELECT/INSERT/UPDATE своей creator-записи;
- пользователю SELECT/INSERT/UPDATE своего profile;
- владельцу запись в собственную папку avatars.

Если запросы каталога блокируются RLS, проверь существующую policy `creators_select_published_or_own`.

## Структура

```text
cleanstream/
├── index.html
├── login.html
├── register.html
├── profile.html
├── reset-password.html
├── update-password.html
├── dashboard.html
├── creator.html
├── watch.html
├── 404.html
├── assets/
│   ├── config.js
│   ├── app.js
│   ├── style.css
│   └── *.js
└── supabase/
    └── functions/
        └── delete-account/
            └── index.ts
```
