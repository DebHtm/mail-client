# Mail Client

Стартовый backend на NestJS находится в `server/`.
Инструкции запуска и подробный разбор — в [server/README.md](server/README.md).
Angular использует NestJS и PostgreSQL для аккаунтов, сессий, личных пространств и писем.
Текущий прогресс и следующие этапы описаны в [плане миграции](docs/MIGRATION_PLAN.md).

Учебный почтовый клиент на Angular 21, Signals, Reactive Forms и SCSS.
Кнопка «Отправить» сохраняет письмо в «Отправленных» и доставляет копию во «Входящие» зарегистрированного получателя. Внешняя доставка по SMTP пока отсутствует.

## Запуск

Запустите NestJS и примените миграции PostgreSQL по [инструкции сервера](server/README.md).
С настройками по умолчанию откройте Angular на `http://localhost:4200`,
а NestJS запустите на `http://localhost:3001`.

В корне `mail-client`:

```powershell
npm install
npm start
```

Почтовый экран требует входа. На `/login` можно создать аккаунт и войти.
У нового аккаунта пустой почтовый ящик. При обновлении страницы Angular восстанавливает профиль через `GET /auth/me` и загружает письма этого аккаунта.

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
    domain/          Чистые функции отбора писем
    data-access/     HTTP и состояние
    components/      Интерфейс: inputs внутрь, outputs наружу
    layout/          Маршруты и координация интерфейса
    ui/              Данные иконок
    testing/         Общие тестовые данные
  shared/
    directives/      Клавиатура модальных окон и изменение ширины панели
    forms/           Общие валидаторы
```

### Модели

- `mail.ts`: неизменяемые типы `Mail`, `MailSender`, `MailGroups`.
- `space.ts`: один тип `Space` с полями `id`, `name`, `color`;
  `CreateSpaceRequest` и варианты цветов.
- `mail-folder.ts`: единственный справочник папок `MAIL_FOLDERS`,
  типы `MailFolder`, `ComposerFolder`, `RestorableFolder`, разбор URL.
- `mail-commands.ts`: данные редактора `ComposeMailRequest`, ответа `ReplyRequest`,
  подтверждения `ReplyReceipt` и результат операции `SaveResult<T>`.

Редактор отправляет поля формы. NestJS задаёт владельца, отправителя, дату и превью.

### API и совместимость данных

`MailApi` (`/emails`) и `SpacesApi` (`/spaces`) используют `SERVER_API_BASE_URL`
и передают cookie сессии NestJS. Пространство назначается по `spaceId`, а в ответе приходит его название и цвет.
`data.json` сохранён как исторический набор демонстрационных данных без автоматического импорта.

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

`mail-selectors.ts` содержит поиск, фильтрацию папок и пространств,
сортировку по дате, подсчёт папок и группировку. Исходный массив не меняется.

### Layout и компоненты

`MailLayout` читает URL, открывает диалоги, вызывает store,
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
- Редактор: `saveRequested` → Layout → MailStore → API →
  состояние → закрытие при успехе; при ошибке текст остаётся.
- Ответ: `replyRequested` → Layout → MailStore → API →
  `ReplyReceipt` → MailInfo самостоятельно очищает поле.
- Пространства: `SpaceCreate` → Layout → SpacesStore → SpacesApi →
  обновлённый список в сайдбаре.
- Корзина: кнопка передаёт ID; NestJS сохраняет прежнюю папку, восстанавливает или окончательно удаляет запись.

## Границы текущей версии

Письма, пространства и отметки о прочтении принадлежат конкретному аккаунту.
Редактор поддерживает ссылки, вложения и отправку по расписанию. Можно прикрепить
до 10 файлов размером до 10 МБ каждый, суммарно до 25 МБ. Вложения сохраняются
в черновиках и доступны для скачивания в письме.

Запланированное письмо сразу появляется в «Отправленных» с указанием времени.
До отправки время можно изменить, а отправку отменить с возвратом в «Черновики».
NestJS выполняет отправку даже при закрытой вкладке и подбирает просроченные
письма после запуска. При недоступности получателя письмо помечается как
«Не отправлено», и его можно вернуть в «Черновики».
