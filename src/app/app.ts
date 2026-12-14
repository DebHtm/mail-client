import { Language } from './shared/i18n/language';
import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthSession } from './features/auth/auth-session';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly t = inject(Language).text;
  protected readonly session = inject(AuthSession);
}
