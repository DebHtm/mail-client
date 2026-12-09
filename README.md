# Mail Client

Стартовый backend на NestJS находится в `server/`.
Инструкции запуска и подробный разбор — в [server/README.md](server/README.md).
Angular использует NestJS для аккаунтов и сессий, а JSON Server для писем и пространств.
Текущий прогресс и следующие этапы описаны в [плане миграции](docs/MIGRATION_PLAN.md).

Учебный почтовый клиент на Angular 21, Signals, Reactive Forms и SCSS.
JSON Server используется как временный API. Запись письма в «Отправленные» пока
не доставляет его на реальные email-адреса.

## Запуск

Запустите NestJS и примените миграции PostgreSQL по [инструкции сервера](server/README.md).
С настройками по умолчанию откройте Angular на `http://localhost:4200`,
а NestJS запустите на `http://localhost:3001`.

В корне `mail-client`:

```powershell
npm install
npm start
```

Во втором терминале, из той же папки:

```powershell
npx json-server --watch data.json --port 3000
```

В версиях JSON Server, где наблюдение включено автоматически, уберите `--watch`.
JSON Server доступен на `http://localhost:3000`.
Не запускайте сервер с соседним одноимённым файлом за пределами проекта.

Почтовый экран требует входа. На `/login` можно создать аккаунт и войти.
При обновлении страницы Angular восстанавливает профиль через `GET /auth/me`.

```powershell
npm run build
npm test -- --watch=false
```

## Структура и ответственность

```text
src/app/
  features/auth/     Вход, регистрация, восстановление сессии и проверка маршрутов
  features/mail/
    models/          Типы писем, пространств, папок и команд
    domain/          Чистые функции сборки и отбора писем
    data-access/     HTTP, адаптеры JSON и состояние
    components/      Интерфейс: inputs внутрь, outputs наружу
    layout/          Маршруты и координация интерфейса
    ui/              Данные иконок
    testing/         Общие тестовые данные
  shared/
    directives/      Клавиатура модальных окон и изменение ширины панели
    forms/           Общие валидаторы
```

### Модели

- `mail.ts`: неизменяемые типы `Mail`, `NewMail`, `MailSender`, `MailGroups`.
- `space.ts`: один тип `Space` с полями `id`, `name`, `color`;
  `CreateSpaceRequest` и варианты цветов.
- `mail-folder.ts`: единственный справочник папок `MAIL_FOLDERS`,
  типы `MailFolder`, `ComposerFolder`, `RestorableFolder`, разбор URL.
- `mail-commands.ts`: данные редактора `ComposeMailRequest`, ответа `ReplyRequest`,
  подтверждения `ReplyReceipt`, ограниченные изменения `DraftChanges`
  и результат операции `SaveResult<T>`.

Поля формы не равны всему объекту письма. Отправитель, дата, превью и прочие
служебные значения добавляются фабрикой. `DraftChanges` не позволяет случайно
перезаписать ID или отправителя.

### API и совместимость данных

`MailApi` работает только с `/emails`, `SpacesApi` — только с `/space`.
Базовый адрес задаётся провайдером `MAIL_API_BASE_URL`.

`mail-dto.ts` и `space-dto.ts` изолируют формат JSON Server:
числовые ID преобразуются в строки, старое поле вложенного пространства
`label` становится внутренним `name`. При записи сохраняется совместимый
формат с `label`. Файл `data.json` не мигрируется и не переписывается рефакторингом.

Старые тестовые письма без `folder` отображаются как черновики:
это запасное поведение адаптера, а не исправление исходного файла.
Историческая ссылка на пространство, которого больше нет в справочнике,
сохраняется при редактировании черновика, пока пользователь сам её не сменит.

Внутри приложения ID — строки. Хранение пространства вложенным объектом пока
оставлено для совместимости; переход к отдельному `spaceId` на backend —
другая миграция. Типизация DTO не заменяет полную проверку недоверенного JSON.

### Store

`MailStore` хранит письма, выбранный ID, фильтры, загрузку и ошибки.
Группы и счётчики вычисляются через `computed`; наружу доступны сигналы для чтения
и readonly-массивы. `SpacesStore` отдельно хранит и создаёт пространства.

Подписки на HTTP преобразуются в Promise через `firstValueFrom` внутри store.
Методы возвращают `SaveResult<T>`: `{ ok: true, value }` или `{ ok: false, error }`.
Layout не подписывается на HTTP повторно и не передаёт callback-функции в store.

Записи для одного письма блокируются на время активного запроса:
два PATCH одного письма не выполняются одновременно. Письмо по прямому URL
отмечается прочитанным и тогда, когда ID появился раньше ответа списка.

`CurrentDay` обновляет день после местной полуночи и при возврате на вкладку,
чтобы группы «Сегодня» / «Ранее» не зависели от нового HTTP-запроса.

### Domain

`mail-factory.ts` содержит `createMail`, `createReply`, `updateDraft`.
Функции получают данные явно и не зависят от компонентов или HTTP.
Провайдер `CURRENT_MAIL_USER` получает email из профиля NestJS и передаёт
его в фабрики новых писем и ответов.

`mail-selectors.ts` содержит поиск, фильтрацию папок и пространств,
сортировку по дате, подсчёт папок и группировку. Исходный массив не меняется.

### Layout и компоненты

`MailLayout` читает URL, открывает диалоги, вызывает фабрики и store,
передаёт загрузку, ошибки и подтверждения дочерним компонентам.
Он не управляет `MailInfo.form` и не обрабатывает движения мыши.

`MailComposer` принимает `draft` либо `null`.
Сохранение существующего черновика идёт через PATCH того же ID,
нового письма — через POST. Отмена не сохраняет форму.

`MailInfo` отправляет `ReplyRequest` с ID исходного письма и текстом.
После сохранения Layout передаёт `ReplyReceipt`; компонент сам очищает
поле только для соответствующего письма и неизменённого текста.

`ResizePane` управляет указателем и клавиатурой разделителя.
Минимальные размеры задаются SCSS-переменными и передаются через CSS-переменные.
`ModalKeyboard` отвечает за Enter, Ctrl/Cmd+Enter и Escape.

## Переименования при рефакторинге

| Раньше                                  | Теперь                                 |
| --------------------------------------- | -------------------------------------- |
| `mail-cardleter` / `MailCardleter`      | `mail-card` / `MailCard`               |
| `mail-space` / компонент `MailSpace`    | `space-create` / `SpaceCreate`         |
| `writeMassage`                          | `composerOpen`                         |
| `spaceFormOpen`                         | `spaceDialogOpen`                      |
| `workSpace`                             | `spaces`                               |
| `leterCreated` редактора                | `saveRequested`                        |
| `leterCreated` просмотра                | `replyRequested`                       |
| `deletLeter`                            | `trashRequested`                       |
| `backLeter`                             | `restoreRequested`                     |
| `deleteMail` output                     | `deleteRequested`                      |
| `mailReplyTo`                           | `originalRequested`                    |
| `closed` у сайдбара                     | `composeRequested`                     |
| `spaceFormRequested`                    | `spaceCreateRequested`                 |
| `loadMail` / `loadSpace`                | `MailStore.load` / `SpacesStore.load`  |
| `moveMail`                              | `restoreMail`                          |
| `.conteiner` / `.listcontainer__leters` | `.mail-layout` / `.mail-list__section` |

## Основные цепочки

- Фильтры: ссылка сайдбара → URL → Layout → MailStore →
  domain-селекторы → MailList → MailCard.
- Редактор: `saveRequested` → Layout → фабрика → MailStore → API →
  состояние → закрытие при успехе; при ошибке текст остаётся.
- Ответ: `replyRequested` → Layout → `createReply` → MailStore →
  `ReplyReceipt` → MailInfo самостоятельно очищает поле.
- Пространства: `SpaceCreate` → Layout → SpacesStore → SpacesApi →
  обновлённый список в сайдбаре.
- Корзина: кнопка отдаёт только ID; store сам берёт актуальную папку,
  сохраняет `previousFolder`, восстанавливает или окончательно удаляет запись.

## Границы текущей версии

JSON Server пока хранит общий набор тестовых писем и пространств.
Фильтрация этих данных по владельцу появится после их переноса в NestJS.
Вложения и дополнительные инструменты редактора пока остаются макетными элементами.
