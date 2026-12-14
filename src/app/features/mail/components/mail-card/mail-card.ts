import { Language } from '../../../../shared/i18n/language';
import { inject, Component, input, output } from '@angular/core';
import { Mail } from '../../models/mail';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-mail-card',
  imports: [DatePipe],
  templateUrl: './mail-card.html',
  styleUrl: './mail-card.scss',
})
export class MailCard {
  private readonly language = inject(Language);
  protected readonly t = this.language.text;
  protected readonly locale = this.language.current;
  readonly mail = input.required<Mail>();
  readonly mailSelected = output<string>();
}
