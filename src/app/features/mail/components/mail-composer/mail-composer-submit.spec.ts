import { TestBed } from '@angular/core/testing';
import { MailComposer } from './mail-composer';
import type { Mail } from '../../models/mail';
import type { ComposeMailRequest } from '../../models/mail-commands';

describe('MailComposer submission', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [MailComposer] }).compileComponents();
    const fixture = TestBed.createComponent(MailComposer);
    fixture.componentRef.setInput('spaces', []);
    fixture.detectChanges();
    return fixture;
  }

  it('submits a valid letter as sent from the footer button', async () => {
    const fixture = await setup();
    const events: string[] = [];
    fixture.componentInstance.saveRequested.subscribe((value) => events.push(value.folder));
    fixture.componentInstance.form.setValue({
      recipient: 'anna@example.com',
      subject: 'Hello',
      body: 'Message',
      spaceId: '',
    });
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.composer__send') as HTMLButtonElement).click();
    expect(events).toEqual(['sent']);
  });

  it('saves an incomplete letter as a draft', async () => {
    const fixture = await setup();
    const events: string[] = [];
    fixture.componentInstance.saveRequested.subscribe((value) => events.push(value.folder));
    (fixture.nativeElement.querySelector('.composer__actions button') as HTMLButtonElement).click();
    expect(events).toEqual(['drafts']);
  });

  it('blocks invalid sending and shows field errors', async () => {
    const fixture = await setup();
    let emitted = false;
    fixture.componentInstance.saveRequested.subscribe(() => (emitted = true));
    (fixture.nativeElement.querySelector('.composer__send') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(emitted).toBe(false);
    expect(fixture.nativeElement.querySelectorAll('.composer__error').length).toBe(3);
  });

  it('prefills a draft and resets fields when switched to a new letter', async () => {
    const fixture = await setup();
    const draft: Mail = {
      id: 'draft-1',
      folder: 'drafts',
      recipient: 'anna@example.com',
      subject: 'Draft',
      body: ['First', 'Second'],
      space: { id: 'work', name: 'Work', color: 'purple' },
      sender: {
        name: 'Me',
        email: 'me@example.com',
        initials: 'M',
        avatarUrl: null,
        avatarTheme: 'purple',
      },
      isRead: true,
      needsReply: false,
      preview: '',
      summary: '',
      quickReplies: [],
      createdAt: '2026-12-04T10:00:00Z',
    };
    fixture.componentRef.setInput('draft', draft);
    fixture.detectChanges();
    expect(fixture.componentInstance.form.getRawValue()).toEqual({
      recipient: draft.recipient,
      subject: draft.subject,
      body: 'First\n\nSecond',
      spaceId: 'work',
    });
    fixture.componentInstance.form.controls.body.setValue('Changed');
    expect(draft.body).toEqual(['First', 'Second']);
    fixture.componentRef.setInput('draft', null);
    fixture.detectChanges();
    expect(fixture.componentInstance.form.getRawValue()).toEqual({
      recipient: '',
      subject: '',
      body: '',
      spaceId: '',
    });
  });

  it('does not submit again while saving', async () => {
    const fixture = await setup();
    fixture.componentRef.setInput('saving', true);
    fixture.detectChanges();
    let emitted = false;
    fixture.componentInstance.saveRequested.subscribe(() => (emitted = true));
    fixture.componentInstance.submit('drafts');
    expect(emitted).toBe(false);
  });

  it('inserts a link on selected text, edits it and removes the link without removing its text', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement as HTMLElement;
    const body = root.querySelector<HTMLTextAreaElement>('#composer-message')!;
    body.value = 'Read the guide today';
    body.dispatchEvent(new Event('input'));
    body.setSelectionRange(9, 14);
    root.querySelector<HTMLButtonElement>('[aria-label="Add a link"]')!.click();
    fixture.detectChanges();

    const address = root.querySelector<HTMLInputElement>('[formControlName="url"]')!;
    const label = root.querySelector<HTMLInputElement>('[formControlName="label"]')!;
    expect(label.value).toBe('guide');
    address.value = 'https://example.test/guide';
    address.dispatchEvent(new Event('input'));
    address.form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    const updates: ComposeMailRequest[] = [];
    fixture.componentInstance.saveRequested.subscribe((value) => updates.push(value));
    body.value = 'Please Read the guide today';
    body.dispatchEvent(new Event('input'));
    fixture.componentInstance.submit('drafts');
    expect(updates.at(-1)?.links).toEqual([
      { start: 16, end: 21, url: 'https://example.test/guide' },
    ]);

    fixture.detectChanges();
    root.querySelector<HTMLButtonElement>('[aria-label="Links in this message"] button')!.click();
    fixture.detectChanges();
    const editedAddress = root.querySelector<HTMLInputElement>('[formControlName="url"]')!;
    editedAddress.value = 'https://example.test/new-guide';
    editedAddress.dispatchEvent(new Event('input'));
    editedAddress.form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    fixture.componentInstance.submit('drafts');
    expect(updates.at(-1)?.links?.[0].url).toBe('https://example.test/new-guide');

    root.querySelector<HTMLButtonElement>('[aria-label="Links in this message"] button')!.click();
    fixture.detectChanges();
    Array.from(root.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Remove link')!
      .click();
    fixture.componentInstance.submit('drafts');
    expect(updates.at(-1)?.links).toEqual([]);
    expect(updates.at(-1)?.body).toBe('Please Read the guide today');
  });

  it('schedules a complete letter with the files still attached to it', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.form.setValue({
      recipient: 'anna@example.com',
      subject: 'Later',
      body: 'Message',
      spaceId: '',
    });
    const updates: ComposeMailRequest[] = [];
    fixture.componentInstance.saveRequested.subscribe((value) => updates.push(value));
    const keep = new File(['report'], 'report.txt');
    const remove = new File(['notes'], 'notes.txt');
    const filePicker = root.querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(filePicker, 'files', { value: [keep, remove] });
    filePicker.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    root.querySelector<HTMLButtonElement>('[aria-label="Remove notes.txt"]')!.click();
    root.querySelector<HTMLButtonElement>('[aria-label="Schedule send"]')!.click();
    fixture.detectChanges();

    const field = root.querySelector<HTMLInputElement>('input[type=datetime-local]')!;
    const date = new Date(Date.now() + 86_400_000);
    date.setSeconds(0, 0);
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    field.value = localDate.toISOString().slice(0, 16);
    field.form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(updates).toHaveLength(1);
    expect(updates[0]).toMatchObject({
      folder: 'sent',
      scheduledAt: date.toISOString(),
      files: [keep],
    });
  });
});
