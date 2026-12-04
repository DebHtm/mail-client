import { Component, input, output } from '@angular/core';
import { Mail } from '../../models/mail';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-mail-card',
  imports: [DatePipe],
  templateUrl: './mail-card.html',
  styleUrl: './mail-card.scss',
})
export class MailCard {
  readonly mail = input.required<Mail>();
  readonly mailSelected = output<string>();
}
