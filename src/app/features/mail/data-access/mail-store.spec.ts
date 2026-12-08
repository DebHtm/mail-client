import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MailStore } from './mail-store';
import { toMailDto } from './mail-dto';
import { makeMail, TEST_SPACE } from '../testing/mail-fixtures';

describe('MailStore', () => {
  let store: MailStore;
  let http: HttpTestingController;
  const url = 'http://localhost:3000/emails';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(MailStore);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  async function load() {
    const loading = store.load();
    http
      .expectOne(url)
      .flush([toMailDto(makeMail()), toMailDto(makeMail({ id: 'draft', folder: 'drafts' }))]);
    await loading;
  }

  it('marks a URL-selected unread letter after the initial list arrives', async () => {
    store.selectMail('mail-1');
    const loading = store.load();
    http.expectOne(url).flush([toMailDto(makeMail({ isRead: false }))]);
    await Promise.resolve();
    const read = http.expectOne(url + '/mail-1');
    expect(read.request.body).toEqual({ isRead: true });
    read.flush(toMailDto(makeMail({ isRead: true })));
    await loading;
    expect(store.selectedMail()?.isRead).toBe(true);
  });

  it('keeps a confirmed creation when the initial list arrives without it', async () => {
    const created = makeMail({ id: 'new-draft', folder: 'drafts' });
    const { id, ...draft } = created;
    const loading = store.load();
    const listRequest = http.expectOne({ method: 'GET', url });
    const saving = store.createMail(draft);
    http.expectOne({ method: 'POST', url }).flush(toMailDto(created));
    expect((await saving).ok).toBe(true);

    listRequest.flush([toMailDto(makeMail())]);
    await loading;

    expect(store.mails().map((mail) => mail.id)).toEqual(['mail-1', id]);
  });

  it('keeps one copy when the initial list includes a creation before its POST response', async () => {
    const created = makeMail({ id: 'new-draft', folder: 'drafts' });
    const { id, ...draft } = created;
    const loading = store.load();
    const listRequest = http.expectOne({ method: 'GET', url });
    const saving = store.createMail(draft);
    const createRequest = http.expectOne({ method: 'POST', url });

    listRequest.flush([toMailDto(makeMail()), toMailDto(created)]);
    await loading;
    createRequest.flush(toMailDto(created));
    expect((await saving).ok).toBe(true);

    expect(store.mails().map((mail) => mail.id)).toEqual(['mail-1', id]);
  });

  it('keeps a confirmed creation after a failed initial load and a retry', async () => {
    const created = makeMail({ id: 'new-draft', folder: 'drafts' });
    const { id, ...draft } = created;
    const loading = store.load();
    const listRequest = http.expectOne({ method: 'GET', url });
    const saving = store.createMail(draft);
    http.expectOne({ method: 'POST', url }).flush(toMailDto(created));
    expect((await saving).ok).toBe(true);

    listRequest.flush('failed', { status: 500, statusText: 'Error' });
    await loading;
    expect(store.error()).toBeTruthy();
    expect(store.mails().map((mail) => mail.id)).toEqual([id]);

    const retry = store.load();
    http.expectOne({ method: 'GET', url }).flush([toMailDto(makeMail()), toMailDto(created)]);
    await retry;
    expect(store.error()).toBeNull();
    expect(store.mails().map((mail) => mail.id)).toEqual(['mail-1', id]);
  });

  it('moves to trash and restores the previous folder with one PATCH per action', async () => {
    await load();
    const trash = store.trashMail('draft');
    const request = http.expectOne(url + '/draft');
    expect(request.request.body).toEqual({ folder: 'trash', previousFolder: 'drafts' });
    request.flush(toMailDto(makeMail({ id: 'draft', folder: 'trash', previousFolder: 'drafts' })));
    await trash;
    expect(store.folderCounts().trash).toBe(1);
    const restore = store.restoreMail('draft');
    const restoreRequest = http.expectOne(url + '/draft');
    expect(restoreRequest.request.body).toEqual({ folder: 'drafts', previousFolder: null });
    restoreRequest.flush(toMailDto(makeMail({ id: 'draft', folder: 'drafts' })));
    await restore;
    expect(store.folderCounts().drafts).toBe(1);
  });

  it('updates an existing draft instead of posting another letter', async () => {
    await load();
    const saving = store.updateDraft('draft', {
      recipient: 'new@example.com',
      subject: 'Updated',
      body: ['Text'],
      space: null,
      preview: 'Text',
      summary: '',
      quickReplies: [],
      folder: 'sent',
    });
    const request = http.expectOne(url + '/draft');
    expect(request.request.method).toBe('PATCH');
    request.flush(toMailDto(makeMail({ id: 'draft', folder: 'sent', subject: 'Updated' })));
    const result = await saving;
    expect(result.ok).toBe(true);
    expect(store.mails().length).toBe(2);
    expect(store.mails().find((mail) => mail.id === 'draft')?.folder).toBe('sent');
  });

  it('blocks overlapping writes to the same letter and preserves data on failure', async () => {
    await load();
    const moving = store.changeFolder('mail-1', 'archive');
    const second = await store.assignSpace('mail-1', null);
    expect(second.ok).toBe(false);
    expect(store.isPending('mail-1')).toBe(true);
    http.expectOne(url + '/mail-1').flush('failed', { status: 500, statusText: 'Error' });
    expect((await moving).ok).toBe(false);
    expect(store.mails()[0].folder).toBe('inbox');
    expect(store.isPending('mail-1')).toBe(false);
    expect(store.actionError()).toBeTruthy();
  });

  it('deletes only from trash and clears the selected letter', async () => {
    const loading = store.load();
    http.expectOne(url).flush([toMailDto(makeMail({ folder: 'trash' }))]);
    await loading;
    store.selectMail('mail-1');
    const deleting = store.deleteMail('mail-1');
    const request = http.expectOne(url + '/mail-1');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    expect((await deleting).ok).toBe(true);
    expect(store.mails()).toEqual([]);
    expect(store.selectedMail()).toBeNull();
  });

  it('saves spaces in the compatible server format', async () => {
    await load();
    const assigning = store.assignSpace('mail-1', TEST_SPACE);
    const request = http.expectOne(url + '/mail-1');
    expect(request.request.body).toEqual({
      space: { id: 'work', label: 'Работа', color: 'purple' },
    });
    request.flush(toMailDto(makeMail()));
    expect((await assigning).ok).toBe(true);
  });
});
