import { TestBed } from '@angular/core/testing';
import { MailInfo } from './mail-info';
import type { Mail } from '../../models/mail';

describe('MailInfo reply', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [MailInfo] }).compileComponents();
    const fixture = TestBed.createComponent(MailInfo);
    const mail: Mail = {
      id: 'original', folder: 'inbox', space: null, isRead: true, needsReply: false,
      sender: { name: 'Anna', email: 'anna@example.com', initials: 'A', avatarUrl: null, avatarTheme: 'purple' },
      recipient: 'me', subject: 'Meeting', preview: '', summary: '', body: ['Hello'],
      quickReplies: [], createdAt: '2026-12-03T10:00:00Z',
    };
    fixture.componentRef.setInput('mail', mail);
    fixture.detectChanges();
    return fixture;
  }

  it('submits the reply text with the original sender, subject and space', async () => {
    const fixture = await setup();
    const events: unknown[] = [];
    fixture.componentInstance.leterCreated.subscribe(value => events.push(value));
    fixture.componentInstance.form.controls.body.setValue('  My reply  ');
    (fixture.nativeElement.querySelector('.mail-view__submit-btn') as HTMLButtonElement).click();
    expect(events).toEqual([{ recipient: 'anna@example.com', subject: 'Ответ на: Meeting', body: 'My reply', space: null }]);
    expect(fixture.componentInstance.form.controls.body.value).toBe('  My reply  ');
    expect(fixture.nativeElement.querySelector('#composer-form')).toBeNull();
  });

  it('does not send whitespace-only replies', async () => {
    const fixture = await setup();
    let emitted = false;
    fixture.componentInstance.leterCreated.subscribe(() => emitted = true);
    fixture.componentInstance.form.controls.body.setValue('   ');
    fixture.componentInstance.submit('sent');
    expect(emitted).toBe(false);
  });
});
