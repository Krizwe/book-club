# Книжная полка — правила проекта

## Продукт и архитектура

- Это публичная книжная полка небольшого клуба, не система аккаунтов. Не добавлять auth, роли и admin UI без отдельного решения.
- Next.js App Router + TypeScript + Tailwind. Supabase PostgreSQL — источник production-данных.
- Чтение и запись проходят через `/api/data`: сервер валидирует ввод, клиент никогда не получает service-role key.
- Без Supabase включается демонстрационный режим: seed-данные сохраняются в `localStorage`. Это осознанно делает первый запуск и визуальную проверку мгновенными.
- `book` и `read` — разные сущности. Одна книга может иметь много прочтений; в MVP пара `(member_id, book_id)` уникальна. Для перечитываний в v2 ограничение заменяется номером прочтения.
- Публичного удаления и редактирования нет. Административные исправления выполняются через Supabase Dashboard.

## UI

- Mobile-first, полностью по-русски, теплый молочный фон, темно-зеленый основной цвет, терракотовый акцент.
- Обложки и крупная типографика важнее рамок, теней и dashboard-плотности.
- Desktop: верхняя навигация; mobile: нижняя. Основное действие «Добавить книгу» доступно из любого раздела.
- Все интерактивные элементы имеют видимый focus, подписи и достаточную область нажатия.
- Ошибки и пустые состояния формулируются человеческим языком, без технических деталей.

## Код и данные

- Строгие типы, без `any`; переиспользовать компоненты из `components/` и вычисления из `lib/stats.ts`.
- Пользовательский ввод проверять Zod-схемами на сервере и ограничивать длину строк.
- Не вставлять пользовательский HTML. Не добавлять зависимости, если задачу решают платформенные API.
- Перед завершением изменения запускать `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

## Страницы и сценарии

- `/`: жизнь клуба, общие показатели, последние прочтения, популярные книги и активные читатели.
- `/catalog`: поиск, сортировка, фильтр по участнику и книжная сетка.
- `/books/[id]`: карточка книги, средняя оценка и все читатели.
- `/members`: список участников и быстрое добавление участника.
- `/members/[id]`: персональная полка, показатели и сортировка книг.
- `/stats`: простые клубные рейтинги книг, читателей и авторов.
- Основной сценарий: открыть форму → выбрать читателя → найти/ввести книгу → оценить → сохранить → увидеть результат в каталоге.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
