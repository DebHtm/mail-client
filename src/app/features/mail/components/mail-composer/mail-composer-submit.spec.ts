import { TestBed } from '@angular/core/testing';
import { MailComposer } from './mail-composer';
import type { Mail } from '../../models/mail';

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
});
