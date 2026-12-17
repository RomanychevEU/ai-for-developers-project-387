# Календарь звонков

Node из .node-version. Установка `npm ci`, сборка `npm run build`, запуск `npm start`.
Проверки перед коммитом `npm run check`. Отдельно `npm run lint` и `npm test`.
Сервер в server.mjs, интерфейс в src/, тесты в test/.
Используй Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).

## Agent skills

Восстанови набор командой `npx skills@1.11.0 install` по skills-lock.json.
Трекер GitHub Issues описан в docs/agents/issue-tracker.md, метки в docs/agents/triage-labels.md.
Единый словарь GLOSSARY.md и решения docs/adr/ используются по docs/agents/domain.md.

## Контракт и задачи

Указывай номер тикета в сообщении коммита реализации, например `feat: show slots (#9)`.
Правь только contract/main.tsp и конфигурацию генераторов. Запускай `npm run generate`.
Не редактируй вручную contract/openapi.json и src/generated/. Коммить их вместе с контрактом.
Интерфейс вызывает API только через SDK. Сервер node:http проверяется HTTP-тестами.
