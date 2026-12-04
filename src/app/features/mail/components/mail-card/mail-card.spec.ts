import { TestBed } from '@angular/core/testing';
import { MailCard } from './mail-card';
import { makeMail } from '../../testing/mail-fixtures';

describe('MailCard', () => {
  it('renders and selects the supplied letter', async () => {
    await TestBed.configureTestingModule({ imports: [MailCard] }).compileComponents();
    const fixture = TestBed.createComponent(MailCard);
    fixture.componentRef.setInput('mail', makeMail({ id: 'second', subject: 'Review' }));
    fixture.detectChanges();
    let selected = '';
    fixture.componentInstance.mailSelected.subscribe((id) => (selected = id));
    (fixture.nativeElement.querySelector('.mail-card') as HTMLElement).click();
    expect(selected).toBe('second');
    expect(fixture.nativeElement.textContent).toContain('Review');
  });
});
