# Журнал изменений и аудита проекта «Тысяча (1000)»

## 2026-12-25 — Инлайн-переименование игроков, WebP-ассеты и чистый GitHub-репозиторий

### 1. Инлайн-переименование игроков
- В [src/components/board/PlayerSeat.tsx](src/components/board/PlayerSeat.tsx) имя любого игрока (себя и ботов) под бейджем счёта сделано редактируемым по клику без отдельных меню и модалок:
  - при наведении отображается лёгкое подчёркивание и иконка `Pencil`;
  - клик открывает компактный `<input>` прямо на месте имени (автофокус, выделение текста, учёт выравнивания справа/слева);
  - `Enter` / `blur` сохраняет имя, `Escape` отменяет, пустой ввод игнорируется, лимит — 18 символов (`MAX_PLAYER_NAME_LENGTH`).
- В [src/state/gameReducer.ts](src/state/gameReducer.ts) добавлены `DEFAULT_PLAYER_NAMES` и action `RENAME_PLAYER`:
  - обновляется `players[pos].name` и синхронизируются активные снапшоты (`trickCards`, `opponentTalonState`, `redealPrompt`, `marriageEvent`, `gameOverResult`);
  - пользовательские имена сохраняются в `localStorage` и переживают `RESTART_GAME`.
- Все захардкоженные упоминания «Васька» / «Духовитый» в интерфейсе заменены на динамические имена: [App.tsx](src/App.tsx), [TableBoard.tsx](src/components/TableBoard.tsx), [PlayerHand.tsx](src/components/board/PlayerHand.tsx), [CenterTableArea.tsx](src/components/board/CenterTableArea.tsx), [BiddingControls.tsx](src/components/ui/BiddingControls.tsx), [DiscardControls.tsx](src/components/ui/DiscardControls.tsx), [ConcedeModal.tsx](src/components/ui/ConcedeModal.tsx), [TrickHistoryModal.tsx](src/components/ui/TrickHistoryModal.tsx) (удалена константа `PLAYER_DISPLAY_NAMES`), [RedealModal.tsx](src/components/ui/RedealModal.tsx), [GameOverModal.tsx](src/components/ui/GameOverModal.tsx), [ScoreSheetModal.tsx](src/components/ui/ScoreSheetModal.tsx), [RoundEndModal.tsx](src/components/ui/RoundEndModal.tsx) и [debugHooks.ts](src/dev/debugHooks.ts).

### 2. Оптимизация ассетов в WebP (−73.5%)
- Все 29 графических файлов в `public/` переконвертированы в `.webp` (`quality=92`, `method=6`; для карт `RGBA` — `alpha_quality=100` с сохранением прозрачности углов и оригинальных разрешений), исходные `.png`/`.jpg` удалены:
  - суммарный объём: **9.34 МБ → 2.47 МБ (−73.5%)**;
  - `card_back`: `1141.7 KB → 217.8 KB (−81%)`, фигурные карты: `−76…−78%`, тузы: `−74…−75%`, девятки/десятки: `−56…−64%`, аватары: `−86%`, `table_wood`: `846.5 KB → 587.3 KB (−31%)`.
- Обновлены все ссылки на `.webp` в [deck.ts](src/utils/deck.ts), [gameReducer.ts](src/state/gameReducer.ts), [TableBoard.tsx](src/components/TableBoard.tsx), [PlayerSeat.tsx](src/components/board/PlayerSeat.tsx), [CenterTableArea.tsx](src/components/board/CenterTableArea.tsx) и [debugHooks.ts](src/dev/debugHooks.ts).
- В [gameReducer.ts](src/state/gameReducer.ts) добавлена функция `migrateSavedGameState()`, автоматически переводящая старые `.png`/`.jpg` пути в `localStorage` на `.webp` при загрузке сохранённой партии.

### 3. Git и GitHub
- Расширен [.gitignore](.gitignore): исключены `.ssh/`, `.agents/`, `scripts/`, `GEMINI.md`, `*.log`.
- Выполнена чистая переинициализация репозитория (ветка `main` по умолчанию, удалена устаревшая ветка `master`).
- Из публичной документации и истории удалены внутренние IP-адреса, имена пользователей, локальные пути и названия SSH-ключей.

### 4. Тестирование и проверки
- В [src/state/__tests__/gameReducer.test.ts](src/state/__tests__/gameReducer.test.ts) добавлены 3 теста: `RENAME_PLAYER` (обрезка пробелов, пустой ввод, лимит длины, синхронизация снапшотов), сохранение имён при `RESTART_GAME` и миграция `.png`/`.jpg → .webp` в `migrateSavedGameState()`.
- В Docker пройдены: `npm run typecheck`, `npm run lint`, `npm test` (**29/29**), `npm run build`, `docker compose up -d --build`. Все 29 `.webp`-файлов отдаются со статусом `200 OK` (`Content-Type: image/webp`).

---

## 2026-12-09 — Технический аудит, рефакторинг и обновление графики

### 1. Безопасность и Docker-инфраструктура
- Добавлен [.dockerignore](.dockerignore): из контекста сборки Docker исключены `.ssh`, `.git`, `node_modules`, `dist`, `scripts`, `.agents` и скриншоты.
- Обновлен [Dockerfile](Dockerfile) до multi-stage (`deps`, `development`, `builder`, `production` на базе `nginx:alpine`) с детерминированной установкой через `npm ci` и зафиксированным `package-lock.json`.
- Обновлен [docker-compose.yml](docker-compose.yml): удалено устаревшее поле `version`, задан `target: development`, примонтированы конфиги `vitest.config.ts`, `eslint.config.js`, `tsconfig.json`, `postcss.config.js`.
- В [README.md](README.md) команда `rsync` обновлена исключением `--exclude '.ssh'`, а стек и команды проверок приведены к актуальному состоянию.

### 2. Очистка неиспользуемого кода и ресурсов
- Удален мертвый 3D-прототип (`src/components/3d/*`, `src/utils/cardTextureGenerator.ts`) и неиспользуемые зависимости `three`, `@react-three/fiber`, `@react-three/drei`, `@types/three` из [package.json](package.json).
- Удалены неподключенные UI-заглушки (`ActionBar.tsx`, `TopNav.tsx`, `PlayerBadges.tsx`).
- Удалены 30+ отладочных скриншотов `preview*.png` (~42 MB), 14 устаревших скриптов в `scripts/` и мусорные/битые файлы в `public/` (`dry_wood.jpg`, `face_cards.png`, `Q_spades_vintage.png`, `*.svg`).

### 3. Архитектура состояния, игровая логика и ИИ
- Монолитный [src/App.tsx](src/App.tsx) (~1672 строки) сокращен до оркестратора (~295 строк); логика переходов вынесена в чистый редьюсер [src/state/gameReducer.ts](src/state/gameReducer.ts) с сохранением партии в `localStorage`.
- Добавлен хук [src/hooks/useGameTimers.ts](src/hooks/useGameTimers.ts) для управляемой отмены таймеров при пересдачах, рестарте и размонтировании.
- Отладочные `window.__test*` хуки вынесены в [src/dev/debugHooks.ts](src/dev/debugHooks.ts) и подключаются только при `import.meta.env.DEV`.
- Исправлены баги геймплея и состояния:
  - закрыт эксплойт подглядывания прикупа кликом в фазе `bidding`;
  - устранен stale closure в начале кона (игрок на бочке корректно начинает со ставки `120!`);
  - устранен двойной сдвиг первого игрока под `React.StrictMode` благодаря ленивой инициализации `useReducer`;
  - заблокированы фоновые торги ботов при открытом `RedealModal` и авто-пересдаче (`isAutoRedealing`);
  - исправлена полная очистка `allTricksByRound` при рестарте новой партии;
  - в [src/utils/rules.ts](src/utils/rules.ts) исправлено условие победы на бочке (`contractValue >= 120 && score + contractValue >= 1000`) и унифицировано разрешение одновременного выхода на бочку (`resolveBarrelClimbers`).
- Улучшен ИИ в [src/utils/ai.ts](src/utils/ai.ts): снос с сохранением всех марьяжей в руке, тактическое распределение сноса по очкам соперников (`assignBotDiscards`), заход с Дамы при объявлении K+Q марьяжа, защита от сброса карт невыложенного марьяжа и бережная игра во 2-й руке на дешевой взятке.
- Улучшен звуковой движок [src/utils/audio.ts](src/utils/audio.ts): кэширование буферов шума, защита от autoplay-предупреждений до первого жеста пользователя, троттлинг звука наведения и сохранение настройки в `localStorage`.

### 4. UI/UX и визуальные ассеты
- [src/components/TableBoard.tsx](src/components/TableBoard.tsx) разбит на [PlayerSeat.tsx](src/components/board/PlayerSeat.tsx), [PlayerHand.tsx](src/components/board/PlayerHand.tsx) (добавлена кнопка смены адресатов сноса `Ваське ↔ Духовитому` в [DiscardControls.tsx](src/components/ui/DiscardControls.tsx)) и [CenterTableArea.tsx](src/components/board/CenterTableArea.tsx).
- Подключены [ConcedeModal.tsx](src/components/ui/ConcedeModal.tsx) (подтверждение росписи игры) и [MarriageBanner.tsx](src/components/ui/MarriageBanner.tsx).
- Исправлена таблица росписи в [ScoreSheetModal.tsx](src/components/ui/ScoreSheetModal.tsx) (дельты, накопленный итог и столбец заказов) и [SpeechBubble.tsx](src/components/ui/SpeechBubble.tsx) (стилизация по `tone`).
- Исправлены невалидные классы Tailwind (`w-18`, `h-54`, `py-0.2`, `scale-120`, `animate-in` и др.), а также центрирование и вертикальные отступы плашек торгов/сноса/прикупа поверх руки игрока.
- Обновлена рубашка [public/cards/card_back.png](public/cards/card_back.png) (`540×810`) и вся колода из 24 карт (`540×810` RGBA с чистыми прозрачными скругленными углами без зеленых артефактов, едиными рамками и орнаментальными медальонами для 4 Тузов). Аватары и деревянный фон стола [public/table_wood.jpg](public/table_wood.jpg) сохранены оригинальными.

### 5. Тестирование и контроль качества
- Настроены [vitest.config.ts](vitest.config.ts) и [eslint.config.js](eslint.config.js); добавлены тесты:
  - `src/utils/__tests__/rules.test.ts` (13 тестов)
  - `src/utils/__tests__/ai.test.ts` (6 тестов)
  - `src/state/__tests__/gameReducer.test.ts` (4 теста)
- Пройдены в Docker: `npm run typecheck`, `npm run lint`, `npm test` (23/23), `npm run build`.

### Оставлено без изменений / отложено
- Поведение болтов у игрока на бочке в `rules.ts` оставлено без изменений до уточнения предпочтительных канонов правил.
- Аватары (`public/avatars/*.png`) и фон стола (`public/table_wood.jpg`) оставлены оригинальными.
- Локальный SSH-ключ сохранен локально и исключен из Docker, Git и `rsync`.
