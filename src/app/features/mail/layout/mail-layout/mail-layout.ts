import { Component, DestroyRef, inject, OnInit, output, signal } from '@angular/core';
import { MailHeader } from '../../components/mail-header/mail-header';
import { MailSidebar } from '../../components/mail-sidebar/mail-sidebar';
import { MailList } from '../../components/mail-list/mail-list';
import { MailInfo } from '../../components/mail-info/mail-info';
import { MailStore } from '../../data-access/mail-store';
import { MailSpace } from '../../components/mail-space/mail-space';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Mail, MailColor, MailFolder, MailSpace as MailSpaceData } from '../../models/mail';
import { MailComposer } from '../../components/mail-composer/mail-composer';

@Component({
  selector: 'app-mail-layout',
  imports: [MailHeader, MailSidebar, MailList, MailInfo, MailSpace, MailComposer],
  templateUrl: './mail-layout.html',
  styleUrl: './mail-layout.scss',
})
export class MailLayout implements OnInit {
  protected readonly store = inject(MailStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly spaceFormOpen = signal(false);
  protected readonly writeMassage = signal(false);
  protected readonly editingDraft = signal<Mail | null>(null);
  protected readonly composerSaving = signal(false);
  protected readonly composerError = signal<string | null>(null);

  protected openComposer(draft?: Mail): void {
    if (this.composerSaving()) return;
    if (draft && draft.folder !== 'drafts') return;
    this.editingDraft.set(draft ?? null);
    this.composerError.set(null);
    this.writeMassage.set(true);
  }

  protected closeComposer(): void {
    if (this.composerSaving()) return;
    this.writeMassage.set(false);
    this.editingDraft.set(null);
    this.composerError.set(null);
  }
  protected readonly readerWidth = signal(55);
  protected readonly resizingReader = signal(false);

  protected startReaderResize(event: PointerEvent): void {
    if (event.button !== 0) return;
    const handle = event.currentTarget as HTMLElement;
    handle.setPointerCapture(event.pointerId);
    this.resizingReader.set(true);
    event.preventDefault();
  }

  protected resizeReader(event: PointerEvent, workspace: HTMLElement): void {
    if (!this.resizingReader()) return;
    const bounds = workspace.getBoundingClientRect();
    const maxWidth = bounds.width - 280 - 24;
    if (maxWidth < 360) return;
    const width = Math.max(360, Math.min(maxWidth, bounds.right - event.clientX));
    this.readerWidth.set(width / bounds.width * 100);
  }

  protected stopReaderResize(): void {
    this.resizingReader.set(false);
  }

  protected resizeReaderByKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    this.readerWidth.update(width => Math.max(25, Math.min(75,
      width + (event.key === 'ArrowLeft' ? 2 : -2),
    )));
  }

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.store.selectMail(params.get('id'));
    });

    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const folder = params.get('folder');
      const folders: MailFolder[] = ['inbox', 'snoozed', 'sent', 'drafts', 'archive', 'trash'];
      this.store.selectFolder(folders.find(item => item === folder) ?? 'inbox');
      this.store.selectSpace(params.get('space'));
    });

    this.store.loadMail();
    this.store.loadSpace();
  }

  protected openMail(id: string): void {
    void this.router.navigate(['/mail', id], { queryParamsHandling: 'preserve' });
  }

  protected createReply(values: {
    recipient: string;
    subject: string;
    body: string;
    space: MailSpaceData | null;
  }, info: MailInfo): void {
    const originalId = info.mail().id;
    const originalBody = info.form.controls.body.value;
    this.store.addMail({
      recipient: values.recipient,
      subject: values.subject,
      body: values.body.split('\n\n'),
      folder: 'sent',
      space: values.space,
      inReplyToId: originalId,
      sender: {
        name: 'Вы', email: 'me@my-mail.dev', initials: 'ВЫ',
        avatarUrl: null, avatarTheme: 'purple',
      },
      isRead: true,
      needsReply: false,
      preview: values.body.slice(0, 120),
      summary: '',
      quickReplies: [],
      createdAt: new Date().toISOString(),
    }, () => {
      if (info.mail().id === originalId && info.form.controls.body.value === originalBody) {
        info.form.reset();
      }
    });
  }

  protected createMail(values: {
  recipient: string;
  subject: string;
  body: string;
  spaceId: string;
  folder: MailFolder;
}): void {
  if (this.composerSaving()) return;
  this.composerSaving.set(true);
  this.composerError.set(null);
  const onSuccess = () => {
    this.composerSaving.set(false);
    this.closeComposer();
  };
  const onError = () => {
    this.composerSaving.set(false);
    this.composerError.set('Не удалось сохранить письмо. Попробуйте ещё раз.');
  };
  const space = this.store.spaces().find(
    space => String(space.id) === values.spaceId,
  );

  const draft = this.editingDraft();
  if (draft) {
    this.store.updateDraft(draft.id, {
      recipient: values.recipient,
      subject: values.subject,
      body: values.body.split('\n\n'),
      folder: values.folder,
      space: space ? { id: String(space.id), label: space.name, color: space.color } : null,
      preview: values.body.slice(0, 120),
      summary: '',
      quickReplies: [],
      ...(values.folder === 'sent' ? { createdAt: new Date().toISOString() } : {}),
    }, onSuccess, onError);
    return;
  }

  this.store.addMail({
    recipient: values.recipient,
    subject: values.subject,
    body: values.body.split('\n\n'),
    folder: values.folder,
    space: space
      ? { id: String(space.id), label: space.name, color: space.color }
      : null,
    sender: {
      name: 'Вы',
      email: 'me@my-mail.dev',
      initials: 'ВЫ',
      avatarUrl: null,
      avatarTheme: 'purple',
    },
    isRead: true,
    needsReply: false,
    preview: values.body.slice(0, 120),
    summary: '',
    quickReplies: [],
    createdAt: new Date().toISOString(),
  },
    onSuccess,
    onError,
);
}
}
