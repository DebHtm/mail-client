import { Language } from '../../shared/i18n/language';
import { LanguageSwitch } from '../../shared/i18n/language-switch';
import { DOCUMENT, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CircleHelp, LucideAngularModule, Mail, Shield, ShieldCheck } from 'lucide-angular';

@Component({
  selector: 'app-auth-layout',
  imports: [LucideAngularModule, RouterLink, LanguageSwitch],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.scss',
})
export class AuthLayout {
  protected readonly t = inject(Language).text;
  readonly heading = input.required<string>();
  readonly description = input.required<string>();
  readonly isHelpPage = input(false);

  protected readonly secureConnection = inject(DOCUMENT).location?.protocol === 'https:';
  protected readonly icons = {
    help: CircleHelp,
    mail: Mail,
    shield: Shield,
    shieldCheck: ShieldCheck,
  };
}
