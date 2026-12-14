import { TestBed } from '@angular/core/testing';
import { MailInfo } from './mail-info';
import { makeMail, TEST_SPACE } from '../../testing/mail-fixtures';

describe('MailInfo actions', () => {
  it('lists unique web links and renders attachment metadata and download addresses', async () => {
    await TestBed.configureTestingModule({ imports: [MailInfo] }).compileComponents();
    const fixture = TestBed.createComponent(MailInfo);
    const url = 'https://example.com/projects';
    fixture.componentRef.setInput(
      'mail',
      makeMail({
        body: ['Guide, again and unsafe'],
        links: [
          { start: 0, end: 5, url },
          { start: 7, end: 12, url },
          { start: 17, end: 23, url: 'javascript:void(0)' },
        ],
        attachments: [
          { id: 'pdf-1', name: 'Report.PDF', size: 142_000 },
          { id: 'notes-2', name: 'Notes.txt', size: 800 },
        ],
      }),
    );
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('.mail-body__inline-link')).toHaveLength(2);
    const cards = root.querySelectorAll<HTMLAnchorElement>(
      '[aria-labelledby="mail-links-title"] a',
    );
    expect(cards).toHaveLength(1);
    expect(cards[0].href).toBe(url);
    expect(cards[0].rel).toBe('noopener noreferrer');
    expect(cards[0].textContent).toContain('Guide');
    const files = root.querySelectorAll<HTMLAnchorElement>('.mail-body__attachment-list a');
    expect(files).toHaveLength(2);
    expect(files[0].textContent).toContain('PDF · 142 KB');
    expect(files[0].download).toBe('Report.PDF');
    expect(files[0].href).toBe('http://localhost:3001/emails/mail-1/attachments/pdf-1');
    expect(root.querySelector<HTMLAnchorElement>('.mail-body__download-all')?.href).toBe(
      'http://localhost:3001/emails/mail-1/attachments',
    );
  });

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
    buttons.find((button) => button.textContent?.includes('Restore'))!.click();
    expect(restored).toBe('mail-1');
    expect(buttons.some((button) => button.textContent?.includes('Delete permanently'))).toBe(true);
    expect(buttons.some((button) => button.textContent?.includes('Move to archive'))).toBe(false);
  });
});
