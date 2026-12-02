import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { MailStore } from './mail-store';
import { MailApi } from './mail-api';
import type { Mail } from '../models/mail';

describe('Mail space filtering and assignment', () => {
  const makeMail = (id: string, folder: Mail['folder'], space: Mail['space']): Mail => ({
    id, folder, space, isRead: true, needsReply: false,
    sender: { name: 'Sender', email: 'sender@example.com', initials: 'S', avatarUrl: null, avatarTheme: 'purple' },
    recipient: 'me', subject: id, preview: '', summary: '', body: [], quickReplies: [],
    createdAt: '2026-11-30T10:00:00Z',
  });
  const work = { id: 'work', label: 'Work', color: 'purple' as const };
  let store: MailStore;
  let fail: boolean;

  beforeEach(() => {
    fail = false;
    TestBed.configureTestingModule({ providers: [
      MailStore,
      { provide: MailApi, useValue: {
        fetchMails: () => of([makeMail('a', 'inbox', work), makeMail('b', 'archive', work), makeMail('c', 'inbox', null)]),
        fetchSpace: () => of([{ id: 'work', name: 'Work', color: 'purple' }]),
        assignSpace: (id: string, space: Mail['space']) => fail
          ? throwError(() => new Error('Failed')) : of(makeMail(id, 'inbox', space)),
      } },
    ] });
    store = TestBed.inject(MailStore);
    store.loadMail();
    store.loadSpace();
  });

  it('combines folder and space filters and resets only the space filter', () => {
    store.selectSpace('work');
    expect(store.visibleMails().map(mail => mail.id)).toEqual(['a']);
    store.selectFolder('archive');
    expect(store.visibleMails().map(mail => mail.id)).toEqual(['b']);
    store.selectFolder('inbox');
    store.selectSpace(null);
    expect(store.visibleMails().map(mail => mail.id)).toEqual(['a', 'c']);
  });

  it('updates filtered results after assignment and supports removing a space', () => {
    store.selectSpace('work');
    store.assignSpace('c', 'work');
    expect(store.visibleMails().map(mail => mail.id)).toEqual(['a', 'c']);
    store.assignSpace('a', null);
    expect(store.visibleMails().map(mail => mail.id)).toEqual(['c']);
  });

  it('keeps the existing assignment on server failure', () => {
    fail = true;
    store.assignSpace('a', null);
    expect(store.mails()[0].space?.id).toBe('work');
    expect(store.assignmentError()).toBeTruthy();
    expect(store.assigningSpace()).toBe(false);
  });

  it('searches case-insensitively and combines search with folder and space filters', () => {
    store.setSearchQuery('  SENDER@EXAMPLE.COM   a  ');
    store.selectSpace('work');
    expect(store.visibleMails().map(mail => mail.id)).toEqual(['a']);
    store.selectFolder('archive');
    expect(store.visibleMails().map(mail => mail.id)).toEqual(['b']);
    store.setSearchQuery('no matching text');
    expect(store.visibleMails()).toEqual([]);
    store.setSearchQuery('   ');
    expect(store.visibleMails().map(mail => mail.id)).toEqual(['b']);
    expect(store.mails().length).toBe(3);
  });
});
