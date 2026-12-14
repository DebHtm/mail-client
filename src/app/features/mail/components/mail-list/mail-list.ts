import { Language } from '../../../../shared/i18n/language';
import { inject, Component, input, output } from '@angular/core';
import { MailCard } from '../mail-card/mail-card';
import { Mail } from '../../models/mail';

@Component({
  selector: 'app-mail-list',
  imports: [MailCard],
  templateUrl: './mail-list.html',
  styleUrl: './mail-list.scss',
})
export class MailList {
  protected readonly t = inject(Language).text;
  readonly unreadMails = input.required<readonly Mail[]>();
  readonly todayMails = input.required<readonly Mail[]>();
  readonly earlierMails = input.required<readonly Mail[]>();
  readonly mailSelected = output<string>();
}
