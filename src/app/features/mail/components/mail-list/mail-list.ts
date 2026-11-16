import { Component } from '@angular/core';
import { MailCardleter } from '../mail-cardleter/mail-cardleter';

@Component({
  selector: 'app-mail-list',
  imports: [MailCardleter],
  templateUrl: './mail-list.html',
  styleUrl: './mail-list.scss',
})
export class MailList {}
