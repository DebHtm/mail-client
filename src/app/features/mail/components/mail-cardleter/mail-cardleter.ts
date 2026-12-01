import { Component, input, output } from '@angular/core';
import { Mail } from '../../models/mail';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-mail-cardleter',
  imports: [DatePipe],
  templateUrl: './mail-cardleter.html',
  styleUrl: './mail-cardleter.scss',
})
export class MailCardleter {
   readonly mail = input.required<Mail>();
   readonly mailSelected = output<string>();
}
