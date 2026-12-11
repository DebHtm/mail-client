import { TestBed } from '@angular/core/testing';
import { MailInfo } from './mail-info';
import { makeMail, TEST_SPACE } from '../../testing/mail-fixtures';

describe('MailInfo actions', () => {
  it('displays the assigned space when the catalog arrives after the email', async () => {
    await TestBed.configureTestingModule({ imports: [MailInfo] }).compileComponents();
    const fixture = TestBed.createComponent(MailInfo);
    fixture.componentRef.setInput('mail', makeMail({ space: TEST_SPACE }));
    fixture.componentRef.setInput('spaces', []);
    fixture.detectChanges();
    fixture.componentRef.setInput('spaces', [TEST_SPACE]);
    fixture.detectChanges();
    await fixture.whenStable();
    const select = fixture.nativeElement.querySelector('#mail-space-select') as HTMLSelectElement;
    expect(select.value).toBe(TEST_SPACE.id);
  });

  it('offers restore and permanent deletion for trash and emits only the letter ID', async () => {
    await TestBed.configureTestingModule({ imports: [MailInfo] }).compileComponents();
    const fixture = TestBed.createComponent(MailInfo);
    fixture.componentRef.setInput('mail', makeMail({ folder: 'trash' }));
    fixture.detectChanges();
    let restored = '';
    fixture.componentInstance.restoreRequested.subscribe((id) => (restored = id));
    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    buttons.find((button) => button.textContent?.includes('Восстановить'))!.click();
    expect(restored).toBe('mail-1');
    expect(buttons.some((button) => button.textContent?.includes('Удалить полностью'))).toBe(true);
    expect(buttons.some((button) => button.textContent?.includes('В архив'))).toBe(false);
  });
});
