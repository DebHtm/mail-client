import { Component } from '@angular/core';
import { MailLayout } from './features/mail/layout/mail-layout/mail-layout';

@Component({
  selector: 'app-root',
  imports: [MailLayout],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
