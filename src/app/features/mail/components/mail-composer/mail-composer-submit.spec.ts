import { TestBed } from '@angular/core/testing';
import { MailComposer } from './mail-composer';

describe('MailComposer submission', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [MailComposer] }).compileComponents();
    const fixture = TestBed.createComponent(MailComposer);
    fixture.componentRef.setInput('workSpace', []);
    fixture.detectChanges();
    return fixture;
  }

  it('submits a valid letter as sent from the footer button', async () => {
    const fixture = await setup();
    const events: string[] = [];
    fixture.componentInstance.leterCreated.subscribe(value => events.push(value.folder));
    fixture.componentInstance.form.setValue({ recipient: 'anna@example.com', subject: 'Hello', body: 'Message', spaceId: '' });
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.composer__send') as HTMLButtonElement).click();
    expect(events).toEqual(['sent']);
  });

  it('saves an incomplete letter as a draft', async () => {
    const fixture = await setup();
    const events: string[] = [];
    fixture.componentInstance.leterCreated.subscribe(value => events.push(value.folder));
    (fixture.nativeElement.querySelector('.composer__actions button') as HTMLButtonElement).click();
    expect(events).toEqual(['drafts']);
  });

  it('blocks invalid sending and shows field errors', async () => {
    const fixture = await setup();
    let emitted = false;
    fixture.componentInstance.leterCreated.subscribe(() => emitted = true);
    (fixture.nativeElement.querySelector('.composer__send') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(emitted).toBe(false);
    expect(fixture.nativeElement.querySelectorAll('.composer__error').length).toBe(3);
  });
});
