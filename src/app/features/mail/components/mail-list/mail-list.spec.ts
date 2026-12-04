import { TestBed } from '@angular/core/testing';
import { MailList } from './mail-list';
import { makeMail } from '../../testing/mail-fixtures';

describe('MailList', () => {
  it('renders only nonempty groups and forwards the selected ID', async () => {
    await TestBed.configureTestingModule({ imports: [MailList] }).compileComponents();
    const fixture = TestBed.createComponent(MailList);
    fixture.componentRef.setInput('unreadMails', [makeMail({ id: 'unread', isRead: false })]);
    fixture.componentRef.setInput('todayMails', []);
    fixture.componentRef.setInput('earlierMails', [makeMail({ id: 'earlier' })]);
    fixture.detectChanges();
    let selected = '';
    fixture.componentInstance.mailSelected.subscribe((id) => (selected = id));
    expect(fixture.nativeElement.querySelectorAll('section').length).toBe(2);
    (fixture.nativeElement.querySelectorAll('.mail-card')[1] as HTMLElement).click();
    expect(selected).toBe('earlier');
  });
});
