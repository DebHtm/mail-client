import { Language } from '../../../../shared/i18n/language';
import { DatePipe } from '@angular/common';
import { inject, Component, input, output } from '@angular/core';
import { ArrowRight, LucideAngularModule, Reply } from 'lucide-angular';
import type { Mail } from '../../models/mail';

@Component({
  selector: 'app-mail-original',
  imports: [DatePipe, LucideAngularModule],
  templateUrl: './mail-original.html',
  styleUrl: './mail-original.scss',
})
export class MailOriginal {
  private readonly language = inject(Language);
  protected readonly t = this.language.text;
  protected readonly locale = this.language.current;
  readonly mail = input.required<Mail | null>();
  readonly openRequested = output<string>();
  protected readonly icons = { arrow: ArrowRight, reply: Reply };
}
