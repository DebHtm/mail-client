import { Language } from '../../../../shared/i18n/language';
import { DecimalPipe } from '@angular/common';
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
  type OnChanges,
  type SimpleChanges,
} from '@angular/core';
import { Clock, FileText, Link, LucideAngularModule, Paperclip } from 'lucide-angular';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Mail } from '../../models/mail';
import type { MailAttachment, MailLink } from '../../models/mail-content';
import type { Space } from '../../models/space';
import type { ComposerFolder } from '../../models/mail-folder';
import type { ComposeMailRequest } from '../../models/mail-commands';
import { ModalKeyboard } from '../../../../shared/directives/modal-keyboard';
import { trimmedRequired } from '../../../../shared/forms/trimmed-required';
import { editLinkRanges, webAddress } from '../../domain/mail-links';
import { MailScheduleForm } from '../mail-schedule-form/mail-schedule-form';

type ComposerAttachment = MailAttachment | File;
const MAX_FILES = 10;
const MAX_FILE_SIZE = 10_000_000;
const MAX_TOTAL_SIZE = 25_000_000;

@Component({
  selector: 'app-mail-composer',
  imports: [DecimalPipe, LucideAngularModule, ReactiveFormsModule, ModalKeyboard, MailScheduleForm],
  templateUrl: './mail-composer.html',
  styleUrl: './mail-composer.scss',
})
export class MailComposer implements OnChanges {
  private readonly language = inject(Language);
  protected readonly t = this.language.text;
  protected readonly locale = this.language.current;
  readonly draft = input<Mail | null>(null);
  readonly spaces = input<readonly Space[] | null>(null);
  readonly saving = input(false);
  readonly saveError = input<string | null>(null);
  readonly closed = output<void>();
  readonly saveRequested = output<ComposeMailRequest>();
  protected readonly availableSpaces = computed(() => {
    const spaces = this.spaces() ?? [];
    const previous = this.draft()?.space;
    return previous && !spaces.some((space) => space.id === previous.id)
      ? [...spaces, previous]
      : spaces;
  });
  protected readonly icons = { paperclip: Paperclip, link: Link, clock: Clock, file: FileText };
  protected readonly attachments = signal<readonly ComposerAttachment[]>([]);
  protected readonly attachmentError = signal('');
  protected readonly links = signal<readonly MailLink[]>([]);
  protected readonly bodyText = signal('');
  protected readonly tool = signal<'link' | 'schedule' | null>(null);
  protected readonly linkError = signal('');
  protected readonly editingLink = signal<MailLink | null>(null);
  protected readonly linkForm = new FormGroup({
    url: new FormControl('', { nonNullable: true }),
    label: new FormControl('', { nonNullable: true }),
  });
  private readonly injector = inject(Injector);
  private readonly messageField =
    viewChild.required<ElementRef<HTMLTextAreaElement>>('messageField');
  private readonly linkAddress = viewChild<ElementRef<HTMLInputElement>>('linkAddress');
  private readonly scheduleForm = viewChild(MailScheduleForm);
  private linkRange = { start: 0, end: 0 };

  readonly form = new FormGroup({
    recipient: new FormControl('', {
      nonNullable: true,
      validators: [trimmedRequired, Validators.email],
    }),
    subject: new FormControl('', { nonNullable: true, validators: [trimmedRequired] }),
    body: new FormControl('', { nonNullable: true, validators: [trimmedRequired] }),
    spaceId: new FormControl('', { nonNullable: true }),
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['draft']) return;
    const draft = this.draft();
    const body = draft?.body.join('\n\n') ?? '';
    this.form.reset({
      recipient: draft?.recipient ?? '',
      subject: draft?.subject ?? '',
      body,
      spaceId: draft?.space?.id ?? '',
    });
    this.bodyText.set(body);
    this.links.set(draft?.links ?? []);
    this.attachments.set(draft?.attachments ?? []);
    this.attachmentError.set('');
    this.tool.set(null);
  }

  close(): void {
    if (!this.saving()) this.closed.emit();
  }

  protected dismiss(): void {
    if (this.saving()) return;
    if (this.tool()) this.tool.set(null);
    else this.close();
  }

  protected confirm(): void {
    switch (this.tool()) {
      case 'link':
        this.applyLink();
        break;
      case 'schedule':
        this.scheduleForm()?.submit();
        break;
      default:
        this.submit('sent');
    }
  }

  protected openSchedule(): void {
    if (this.saving()) return;
    this.tool.set('schedule');
    afterNextRender(() => this.scheduleForm()?.focus(), { injector: this.injector });
  }

  protected addFiles(picker: HTMLInputElement): void {
    const files = Array.from(picker.files ?? []);
    picker.value = '';
    if (!files.length || this.saving()) return;
    const attachments = [...this.attachments(), ...files];
    if (attachments.length > MAX_FILES) {
      this.attachmentError.set('You can attach up to 10 files.');
    } else if (files.some((file) => file.size > MAX_FILE_SIZE)) {
      this.attachmentError.set('Each file must be 10 MB or smaller.');
    } else if (attachments.reduce((total, file) => total + file.size, 0) > MAX_TOTAL_SIZE) {
      this.attachmentError.set('Total attachment size must be 25 MB or smaller.');
    } else {
      this.attachments.set(attachments);
      this.attachmentError.set('');
    }
  }

  protected removeFile(index: number): void {
    this.attachments.update((files) => files.filter((_, position) => position !== index));
    this.attachmentError.set('');
  }

  protected openLink(link?: MailLink): void {
    if (this.saving()) return;
    const textarea = this.messageField().nativeElement;
    const body = this.form.controls.body.value;
    const { selectionStart: start, selectionEnd: end } = textarea;
    const existing =
      link ??
      this.links().find((item) => start >= item.start && end <= item.end && start < item.end);
    this.editingLink.set(existing ?? null);
    this.linkRange = existing ?? { start, end };
    this.linkForm.reset({
      url: existing?.url ?? '',
      label: body.slice(this.linkRange.start, this.linkRange.end),
    });
    this.linkError.set('');
    this.tool.set('link');
    afterNextRender(() => this.linkAddress()?.nativeElement.focus(), { injector: this.injector });
  }

  protected applyLink(): void {
    if (this.saving()) return;
    const { url, label } = this.linkForm.getRawValue();
    const address = webAddress(url.trim());
    if (!address) {
      this.linkError.set('Enter a URL that starts with http:// or https://.');
      return;
    }
    const text = label.trim() ? label : url.trim();
    const { start, end } = this.linkRange;
    const previousLink = this.editingLink();
    const body = this.form.controls.body.value;
    const links = this.links().filter((link) => link !== previousLink);
    this.links.set(
      [
        ...editLinkRanges(links, start, end, text.length),
        { start, end: start + text.length, url: address },
      ].sort((a, b) => a.start - b.start),
    );
    const updated = body.slice(0, start) + text + body.slice(end);
    this.bodyText.set(updated);
    this.form.controls.body.setValue(updated);
    this.tool.set(null);
    afterNextRender(
      () => {
        const field = this.messageField().nativeElement;
        field.focus();
        field.setSelectionRange(start + text.length, start + text.length);
      },
      { injector: this.injector },
    );
  }

  protected unlink(): void {
    const previousLink = this.editingLink();
    this.links.update((links) => links.filter((link) => link !== previousLink));
    this.tool.set(null);
    this.messageField().nativeElement.focus();
  }

  protected bodyEdited(body: string): void {
    const previous = this.bodyText();
    if (previous === body) return;
    let start = 0;
    while (start < Math.min(previous.length, body.length) && previous[start] === body[start])
      start++;
    let end = previous.length;
    let newEnd = body.length;
    while (end > start && newEnd > start && previous[end - 1] === body[newEnd - 1]) {
      end--;
      newEnd--;
    }
    this.links.update((links) =>
      editLinkRanges(links, start, end, newEnd - start).filter((link) =>
        body.slice(link.start, link.end).trim(),
      ),
    );
    this.bodyText.set(body);
    if (this.tool() === 'link') this.tool.set(null);
  }

  submit(folder: ComposerFolder, scheduledAt?: string): void {
    if (this.saving()) return;
    if (folder === 'sent' && this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const attachments = this.attachments();
    this.saveRequested.emit({
      ...this.form.getRawValue(),
      folder,
      links: this.links(),
      attachmentIds: attachments.flatMap((file) => ('id' in file ? [file.id] : [])),
      files: attachments.filter((file): file is File => !('id' in file)),
      ...(scheduledAt ? { scheduledAt } : {}),
    });
  }
}
