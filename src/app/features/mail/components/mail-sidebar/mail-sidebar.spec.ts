import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MailSidebar } from './mail-sidebar';
import { makeMail, TEST_SPACE } from '../../testing/mail-fixtures';
import { countFolders } from '../../domain/mail-selectors';

describe('MailSidebar', () => {
  it('uses the folder catalog, correct counts, selected state and compose event', async () => {
    await TestBed.configureTestingModule({
      imports: [MailSidebar],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(MailSidebar);
    fixture.componentRef.setInput('selectedFolder', 'trash');
    fixture.componentRef.setInput('folderCounts', countFolders([makeMail({ folder: 'trash' })]));
    fixture.componentRef.setInput('spaces', [TEST_SPACE]);
    fixture.detectChanges();
    let composing = false;
    fixture.componentInstance.composeRequested.subscribe(() => (composing = true));
    (fixture.nativeElement.querySelector('.sidebar__btn') as HTMLButtonElement).click();
    expect(composing).toBe(true);
    const trash = fixture.nativeElement.querySelector(
      'a[aria-current="page"]',
    ) as HTMLAnchorElement;
    expect(trash.textContent).toContain('Корзина');
    expect(trash.querySelector('.sidebar__badge')?.textContent).toBe('1');
    expect(trash.getAttribute('href')).toContain('folder=trash');
  });
});
