import { Language } from '../../shared/i18n/language';
import { inject, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthLayout } from './auth-layout';

@Component({
  selector: 'app-auth-help',
  imports: [AuthLayout, RouterLink],
  templateUrl: './auth-help.html',
  styleUrl: './auth-help.scss',
})
export class AuthHelp {
  protected readonly t = inject(Language).text;
}
