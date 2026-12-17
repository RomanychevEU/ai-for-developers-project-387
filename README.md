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

## Агент в GitHub Actions

[Calendar agent](.github/workflows/calendar-agent.yml) запускает Qwen3 4B через Ollama на временном раннере. Вместо OpenCode используем [скрипт Node.js](.github/agent.mjs), который читает обсуждение, правила трекера, спецификацию календаря и код списка записей. Отдельный ключ модели не нужен. Код по согласованным тикетам реализует Codex локально.

- При открытии issue владельцем запускается предварительный разбор. Готовые спецификации и тикеты с меткой `ready-for-agent` или `ready-for-human` пропускаются.
- В новом комментарии к issue или PR владелец может написать `/agent triage` или `/agent объясни это обращение`. Для публикации спецификации вызовите `/agent to-spec` в исходном обсуждении. После её проверки вызовите `/agent to-tickets` в спецификации для создания последовательных тикетов.
- Агент отвечает в обсуждении. [Журнал запусков](https://github.com/RomanychevEU/ai-for-developers-project-387/actions/workflows/calendar-agent.yml) показывает результат или причину пропуска. Боты и сторонние авторы не запускают модель. На одно обсуждение выполняется один запуск одновременно, лимит 18 минут.
- Раннер восстанавливает навыки из skills-lock.json. Запись в Issues выполняется через встроенный `GITHUB_TOKEN`, созданные им задачи не запускают новый workflow. Модель не выполняет команды и не получает токен. Раннер читает основную ветку, код из PR не запускает.

### Авторевью pull request

[Calendar review](.github/workflows/calendar-review.yml) запускается при открытии, обновлении, повторном открытии и переводе PR из черновика в готовый. Проверяются PR владельца из веток этого репозитория. Следующее обновление отменяет предыдущий запуск. Максимальное время работы 18 минут.

Раннер берёт скрипт из базовой ветки. Qwen3 4B через Ollama получает текст изменений, предыдущие комментарии и статусы CI. Модель не имеет доступа к оболочке и GitHub. Отдельный шаг публикует непустой отчёт с SHA в обсуждении PR, если версия ещё актуальна. Отчёт нужно сверить с кодом и тестами. В длинных PR в модель передаются первые 22 000 символов diff и последние фрагменты обсуждения. [Журнал запусков](https://github.com/RomanychevEU/ai-for-developers-project-387/actions/workflows/calendar-review.yml).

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
