# Созвон · Календарь звонков (продолжение)

[![hexlet-check](https://github.com/RomanychevEU/ai-for-developers-project-387/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/RomanychevEU/ai-for-developers-project-387/actions/workflows/hexlet-check.yml)
[![CI](https://github.com/RomanychevEU/ai-for-developers-project-387/actions/workflows/ci.yml/badge.svg)](https://github.com/RomanychevEU/ai-for-developers-project-387/actions/workflows/ci.yml)

Учебный проект [Хекслета](https://ru.hexlet.io/programs/ai-for-developers). В проекте 387 мы автоматизируем работу с Issues и pull request через GitHub Actions. [Пример работы](https://files.hexlet.app/a/2ipc5m).

Один владелец публикует типы звонков. Гость выбирает свободное время без регистрации.

**[Открыть приложение на Render](https://sozvon-386.onrender.com/)** · [Записаться](https://sozvon-386.onrender.com/#booking) · [Для владельца](https://sozvon-386.onrender.com/#owner)

## Сценарий записи

1. Откройте «Для владельца» и опубликуйте тип «Обсуждение проекта» с описанием «Согласуем цели» на 30 минут.
2. Нажмите «Созвон» → «Записаться на звонок», выберите новый тип, завтрашний день и свободное время, например 10:00.
3. Укажите вымышленное имя и почту `guest@example.test`. Подтвердите запись и проверьте дату и время.
4. Откройте «Для владельца». В списке предстоящих записей появится встреча с гостем. С 10:00 до 10:30 календарь занят для всех типов. Следующая встреча может начаться в 10:30.

Все страницы и API общедоступны, включая список гостей. Используйте только тестовые данные. Данные хранятся в памяти одного процесса. Перезапуск удаляет записи и созданные типы, оставляя два примера. Запускайте одну реплику.

## Запуск в Docker

```sh
git clone https://github.com/RomanychevEU/ai-for-developers-project-387.git
cd ai-for-developers-project-387
docker build -t sozvon .
docker run --rm -p 127.0.0.1:3000:3000 sozvon
```

Откройте [главную](http://localhost:3000/), [страницу записи](http://localhost:3000/#booking) или [панель владельца](http://localhost:3000/#owner). В контейнере сервер слушает 0.0.0.0. Переменная `PORT` меняет внутренний порт, по умолчанию 3000.

## Разработка

Нужны Node.js 26.15.0 из .node-version, npm и Google Chrome. Сервер использует node:http, интерфейс собран на TypeScript и Vite.

```sh
npm ci
npm run generate
npm run check
npm start
```

- `npm run generate` компилирует [TypeSpec](contract/main.tsp) в [OpenAPI](contract/openapi.json) и создаёт [SDK](src/generated/) с помощью @hey-api/openapi-ts. В CI повторная генерация должна оставлять файлы неизменными.
- `npm run build` проверяет типы и собирает интерфейс в dist/.
- `npm test` проверяет HTTP API и правила календаря. Сначала выполните сборку.
- `npm run check` запускает Biome, сборку, тесты Node и Playwright с отдельным сервером на порту 43186. В CI установите Chromium командой `npx playwright install --with-deps chromium` и задайте `CI=true`.

## Правила и проектирование

Окно записи включает сегодня и следующие 13 дней по Москве. Время работы с 09:00 до 18:00, шаг 15 минут. Сервер отклоняет прошедшее время и любое наложение интервалов. Из двух одновременных запросов на один слот только один получает 201, второй получает 409.

[Текущие задачи](https://github.com/RomanychevEU/ai-for-developers-project-387/issues) · [Карта решений проекта 386](https://github.com/RomanychevEU/ai-for-developers-project-386/issues/1) · [Спецификация и тикеты проекта 386](https://github.com/RomanychevEU/ai-for-developers-project-386/issues/6) · [Контракт и сценарии](docs/spec.md) · [Словарь](GLOSSARY.md) · [Решения](docs/adr/)

## Публикация на Render

[Конфигурация Codex](.codex/config.toml) задаёт [Render MCP](https://render.com/docs/mcp-server) и публичный идентификатор OAuth. Откройте проект как доверенный и выполните `codex mcp get render`. Если локальная конфигурация не подхватилась, добавьте подключение командой `codex mcp add render --url https://mcp.render.com/mcp --oauth-client-id codex`. Для входа выполните `codex mcp login render` и подтвердите доступ в браузере. Не добавляйте в репозиторий данные сессии или ключи.

В MCP выберите рабочее пространство и проверьте существующие сервисы. При первом запуске создайте Web Service из публичного репозитория, ветка main, среда Docker, тариф Free, путь проверки /. Настройки также записаны в [render.yaml](render.yaml). Дождитесь успешной сборки, откройте адрес сервиса и пройдите сценарий записи. После простоя первый запрос может занять около минуты.

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
