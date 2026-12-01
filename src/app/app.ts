import { Component } from '@angular/core';
import { MailLayout } from './features/mail/layout/mail-layout/mail-layout';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [MailLayout, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
