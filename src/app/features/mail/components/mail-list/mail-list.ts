import { Component, input, output } from '@angular/core';
import { MailCardleter } from '../mail-cardleter/mail-cardleter';
import { Mail } from '../../models/mail';

@Component({
  selector: 'app-mail-list',
  imports: [MailCardleter],
  templateUrl: './mail-list.html',
  styleUrl: './mail-list.scss',
})
export class MailList {
  readonly unreadMails = input.required<Mail[]>();
  readonly todayMails = input.required<Mail[]>();
  readonly earlierMails = input.required<Mail[]>();
  readonly mailSelected = output<string>();
}
