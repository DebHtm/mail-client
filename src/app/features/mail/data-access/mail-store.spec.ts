import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MailStore } from './mail-store';
import { provideRouter } from '@angular/router';
import { makeMail, TEST_SPACE } from '../testing/mail-fixtures';

describe('MailStore', () => {
  let store: MailStore;
  let http: HttpTestingController;
  const url = 'http://localhost:3001/emails';
  const draft = { recipient: '', subject: '', body: '', spaceId: '', folder: 'drafts' } as const;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(MailStore);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  async function load() {
    const loading = store.load();
    http.expectOne(url).flush([makeMail(), makeMail({ id: 'draft', folder: 'drafts' })]);
    await loading;
  }

  it('marks a URL-selected unread letter after the initial list arrives', async () => {
    store.selectMail('mail-1');
    const loading = store.load();
    http.expectOne(url).flush([makeMail({ isRead: false })]);
    await Promise.resolve();
    const read = http.expectOne(url + '/mail-1/read');
    expect(read.request.method).toBe('PATCH');
    read.flush(makeMail({ isRead: true }));
    await loading;
    expect(store.selectedMail()?.isRead).toBe(true);
  });

  it('keeps a confirmed creation when the initial list arrives without it', async () => {
    const created = makeMail({ id: 'new-draft', folder: 'drafts' });
    const { id } = created;
    const loading = store.load();
    const listRequest = http.expectOne({ method: 'GET', url });
    const saving = store.createMail(draft);
    http.expectOne({ method: 'POST', url }).flush(created);
    expect((await saving).ok).toBe(true);

    listRequest.flush([makeMail()]);
    await loading;

    expect(store.mails().map((mail) => mail.id)).toEqual(['mail-1', id]);
  });

  it('keeps one copy when the initial list includes a creation before its POST response', async () => {
    const created = makeMail({ id: 'new-draft', folder: 'drafts' });
    const { id } = created;
    const loading = store.load();
    const listRequest = http.expectOne({ method: 'GET', url });
    const saving = store.createMail(draft);
    const createRequest = http.expectOne({ method: 'POST', url });

    listRequest.flush([makeMail(), created]);
    await loading;
    createRequest.flush(created);
    expect((await saving).ok).toBe(true);

    expect(store.mails().map((mail) => mail.id)).toEqual(['mail-1', id]);
  });

  it('keeps a confirmed creation after a failed initial load and a retry', async () => {
    const created = makeMail({ id: 'new-draft', folder: 'drafts' });
    const { id } = created;
    const loading = store.load();
    const listRequest = http.expectOne({ method: 'GET', url });
    const saving = store.createMail(draft);
    http.expectOne({ method: 'POST', url }).flush(created);
    expect((await saving).ok).toBe(true);

    listRequest.flush('failed', { status: 500, statusText: 'Error' });
    await loading;
    expect(store.error()).toBeTruthy();
    expect(store.mails().map((mail) => mail.id)).toEqual([id]);

    const retry = store.load();
    http.expectOne({ method: 'GET', url }).flush([makeMail(), created]);
    await retry;
    expect(store.error()).toBeNull();
    expect(store.mails().map((mail) => mail.id)).toEqual(['mail-1', id]);
  });

  it('moves to trash and restores the previous folder with one PATCH per action', async () => {
    await load();
    const trash = store.trashMail('draft');
    const request = http.expectOne(url + '/draft/trash');
    request.flush(makeMail({ id: 'draft', folder: 'trash', previousFolder: 'drafts' }));
    await trash;
    expect(store.folderCounts().trash).toBe(1);
    const restore = store.restoreMail('draft');
    const restoreRequest = http.expectOne(url + '/draft/restore');
    restoreRequest.flush(makeMail({ id: 'draft', folder: 'drafts' }));
    await restore;
    expect(store.folderCounts().drafts).toBe(1);
  });

  it('keeps confirmed moves and deletions when a background list is stale', async () => {
    const inbox = makeMail();
    const trash = makeMail({ id: 'trash-1', folder: 'trash' });
    const loading = store.load();
    http.expectOne(url).flush([inbox, trash]);
    await loading;

    const moving = store.changeFolder(inbox.id, 'archive');
    const refresh = store.refresh();
    const list = http.expectOne(url);
    const deleting = store.deleteMail(trash.id);
    http.expectOne(url + '/mail-1/folder').flush({ ...inbox, folder: 'archive' });
    http.expectOne(url + '/trash-1').flush(null);
    await Promise.all([moving, deleting]);

    const incoming = makeMail({ id: 'incoming', isRead: false });
    list.flush([incoming, inbox, trash]);
    await refresh;
    expect(store.mails().map(({ id, folder }) => ({ id, folder }))).toEqual([
      { id: incoming.id, folder: 'inbox' },
      { id: inbox.id, folder: 'archive' },
    ]);
  });

  it('updates an existing draft instead of posting another letter', async () => {
    await load();
    const saving = store.updateDraft('draft', {
      recipient: 'new@example.com',
      subject: 'Updated',
      body: 'Text',
      spaceId: '',
      folder: 'sent',
    });
    const request = http.expectOne(url + '/draft/draft');
    expect(request.request.method).toBe('PATCH');
    request.flush(makeMail({ id: 'draft', folder: 'sent', subject: 'Updated' }));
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
    http.expectOne(url + '/mail-1/folder').flush('failed', { status: 500, statusText: 'Error' });
    expect((await moving).ok).toBe(false);
    expect(store.mails()[0].folder).toBe('inbox');
    expect(store.isPending('mail-1')).toBe(false);
    expect(store.actionError()).toBeTruthy();
  });

  it('deletes only from trash and clears the selected letter', async () => {
    const loading = store.load();
    http.expectOne(url).flush([makeMail({ folder: 'trash' })]);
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

  it('assigns a space by its ID', async () => {
    await load();
    const assigning = store.assignSpace('mail-1', TEST_SPACE.id);
    const request = http.expectOne(url + '/mail-1/space');
    expect(request.request.body).toEqual({ spaceId: TEST_SPACE.id });
    request.flush(makeMail());
    expect((await assigning).ok).toBe(true);
  });
});
