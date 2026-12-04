import { createMail, createReply, updateDraft } from './mail-factory';
import { makeMail, TEST_SPACE } from '../testing/mail-fixtures';
import type { ComposeMailRequest } from '../models/mail-commands';

describe('Mail factories', () => {
  const values: ComposeMailRequest = {
    recipient: ' anna@example.com ',
    subject: ' Subject ',
    body: 'First\n\nSecond',
    spaceId: 'work',
    folder: 'sent',
  };
  const now = new Date('2026-12-04T10:00:00Z');

  it('builds a new letter without an ID and resolves an optional space', () => {
    const mail = createMail(values, [TEST_SPACE], makeMail().sender, now);
    expect('id' in mail).toBe(false);
    expect(mail.recipient).toBe('anna@example.com');
    expect(mail.body).toEqual(['First', 'Second']);
    expect(mail.space).toEqual(TEST_SPACE);
    expect(createMail({ ...values, spaceId: '' }, [], makeMail().sender, now).space).toBeNull();
  });

  it('does not replace draft identity or sender and only changes date when sending', () => {
    const changes = updateDraft({ ...values, folder: 'drafts' }, [], now);
    expect('id' in changes).toBe(false);
    expect('sender' in changes).toBe(false);
    expect(changes.createdAt).toBeUndefined();
    expect(updateDraft(values, [], now).createdAt).toBe(now.toISOString());
  });

  it('links a reply to the original and uses its sender as recipient', () => {
    const original = makeMail();
    const reply = createReply(
      original,
      { mailId: original.id, body: '  Answer  ' },
      original.sender,
      now,
    );
    expect(reply.recipient).toBe(original.sender.email);
    expect(reply.inReplyToId).toBe(original.id);
    expect(reply.space).toBe(original.space);
    expect(reply.body).toEqual(['Answer']);
  });

  it('preserves a draft space missing from the current catalog until explicitly cleared', () => {
    expect(updateDraft(values, [], now, TEST_SPACE).space).toEqual(TEST_SPACE);
    expect(updateDraft({ ...values, spaceId: '' }, [], now, TEST_SPACE).space).toBeNull();
  });
});
