import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { ArrowRight, LucideAngularModule, Reply } from 'lucide-angular';
import type { Mail } from '../../models/mail';

@Component({
  selector: 'app-mail-original',
  imports: [DatePipe, LucideAngularModule],
  templateUrl: './mail-original.html',
  styleUrl: './mail-original.scss',
})
export class MailOriginal {
  readonly mail = input.required<Mail | null>();
  readonly openRequested = output<string>();
  protected readonly icons = { arrow: ArrowRight, reply: Reply };
}
