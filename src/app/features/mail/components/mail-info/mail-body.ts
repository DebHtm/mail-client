import { Language } from '../../../../shared/i18n/language';
import { Component, computed, inject, input } from '@angular/core';
import {
  LucideAngularModule,
  Code,
  Download,
  ExternalLink,
  FileText,
  Link2,
  Paperclip,
  Sparkles,
} from 'lucide-angular';
import { SERVER_API_BASE_URL } from '../../../../server-api.config';
import { linkedParagraphs } from '../../domain/mail-links';
import type { Mail } from '../../models/mail';

@Component({
  selector: 'app-mail-body',
  imports: [LucideAngularModule],
  templateUrl: './mail-body.html',
  styleUrl: './mail-body.scss',
})
export class MailBody {
  private readonly language = inject(Language);
  protected readonly t = this.language.text;
  readonly mail = input.required<Mail>();
  protected readonly icons = {
    code: Code,
    download: Download,
    external: ExternalLink,
    file: FileText,
    link: Link2,
    paperclip: Paperclip,
    summary: Sparkles,
  };
  protected readonly paragraphs = computed(() =>
    linkedParagraphs(this.mail().body, this.mail().links ?? []),
  );
  protected readonly links = computed(() => {
    const links = new Map<string, { url: string; label: string; address: string }>();
    for (const { url, text } of this.paragraphs().flat()) {
      if (!url || links.has(url)) continue;
      const { protocol, host, pathname, search, hash } = new URL(url);
      const address = `${protocol}//${host}${pathname === '/' ? '' : pathname}${search}${hash}`;
      links.set(url, { url, address, label: text.trim() || host });
    }
    return [...links.values()];
  });
  protected readonly attachments = computed(() => {
    const sizeFormat = new Intl.NumberFormat(this.language.current(), { maximumFractionDigits: 1 });
    return (this.mail().attachments ?? []).map((attachment) => {
      const extension = /\.([a-z0-9]{1,10})$/i.exec(attachment.name)?.[1]?.toUpperCase();
      const { size } = attachment;
      const displaySize =
        size >= 1_000_000
          ? `${sizeFormat.format(size / 1_000_000)} ${this.t('MB')}`
          : size >= 1_000
            ? `${sizeFormat.format(size / 1_000)} ${this.t('KB')}`
            : `${sizeFormat.format(size)} ${this.t('B')}`;
      return { ...attachment, extension, displaySize };
    });
  });
  protected readonly attachmentCount = computed(() => {
    const count = this.attachments().length;
    const locale = this.language.current();
    const plural = new Intl.PluralRules(locale).select(count);
    const label =
      locale === 'uk'
        ? { one: 'файл', few: 'файли', many: 'файлів', other: 'файлу' }[
            plural as 'one' | 'few' | 'many' | 'other'
          ]
        : plural === 'one'
          ? 'file'
          : 'files';
    return `${new Intl.NumberFormat(locale).format(count)} ${label}`;
  });
  protected readonly attachmentsUrl = computed(
    () => `${this.apiUrl}/emails/${encodeURIComponent(this.mail().id)}/attachments`,
  );
  private readonly apiUrl = inject(SERVER_API_BASE_URL);

  protected attachmentUrl(id: string): string {
    return `${this.attachmentsUrl()}/${encodeURIComponent(id)}`;
  }
}
