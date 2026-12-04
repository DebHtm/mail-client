import { TestBed } from '@angular/core/testing';
import { MailInfo } from './mail-info';
import { makeMail } from '../../testing/mail-fixtures';

describe('MailInfo reply', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [MailInfo] }).compileComponents();
    const fixture = TestBed.createComponent(MailInfo);
    fixture.componentRef.setInput('mail', makeMail());
    fixture.detectChanges();
    return fixture;
  }

  it('emits the original ID and reply text without assembling a persisted letter', async () => {
    const fixture = await setup();
    const events: unknown[] = [];
    fixture.componentInstance.replyRequested.subscribe((value) => events.push(value));
    fixture.componentInstance.form.controls.body.setValue('  My reply  ');
    (fixture.nativeElement.querySelector('.mail-view__submit-btn') as HTMLButtonElement).click();
    expect(events).toEqual([{ mailId: 'mail-1', body: 'My reply' }]);
    expect(fixture.componentInstance.form.controls.body.value).toBe('  My reply  ');
    fixture.componentRef.setInput('replySaved', {
      mailId: 'mail-1',
      body: 'My reply',
      savedMailId: 'reply-1',
    });
    fixture.detectChanges();
    expect(fixture.componentInstance.form.controls.body.value).toBe('');
  });

  it('does not send whitespace-only replies or clear newer text on an old receipt', async () => {
    const fixture = await setup();
    let emitted = false;
    fixture.componentInstance.replyRequested.subscribe(() => (emitted = true));
    fixture.componentInstance.form.controls.body.setValue('   ');
    fixture.componentInstance.submitReply();
    expect(emitted).toBe(false);
    fixture.componentInstance.form.controls.body.setValue('New text');
    fixture.componentRef.setInput('replySaved', {
      mailId: 'mail-1',
      body: 'Older text',
      savedMailId: 'reply-1',
    });
    fixture.detectChanges();
    expect(fixture.componentInstance.form.controls.body.value).toBe('New text');
  });
});
