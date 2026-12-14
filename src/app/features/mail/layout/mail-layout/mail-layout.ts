import { Language } from '../../../../shared/i18n/language';
import { Component, computed, DestroyRef, inject, signal, type OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthSession } from '../../../auth/auth-session';
import { MailHeader } from '../../components/mail-header/mail-header';
import { MailSidebar } from '../../components/mail-sidebar/mail-sidebar';
import { MailList } from '../../components/mail-list/mail-list';
import { MailInfo } from '../../components/mail-info/mail-info';
import { SpaceCreate } from '../../components/space-create/space-create';
import { MailComposer } from '../../components/mail-composer/mail-composer';
import { MailStore } from '../../data-access/mail-store';
import { SpacesStore } from '../../data-access/spaces-store';
import { CURRENT_MAIL_USER } from '../../data-access/current-user';
import { parseMailFolder } from '../../models/mail-folder';
import type { Mail } from '../../models/mail';
import type { ComposeMailRequest, ReplyReceipt, ReplyRequest } from '../../models/mail-commands';
import type { CreateSpaceRequest } from '../../models/space';
import { ResizePane } from '../../../../shared/directives/resize-pane';

@Component({
  selector: 'app-mail-layout',
  imports: [MailHeader, MailSidebar, MailList, MailInfo, SpaceCreate, MailComposer, ResizePane],
  templateUrl: './mail-layout.html',
  styleUrl: './mail-layout.scss',
})
export class MailLayout implements OnInit {
  protected readonly t = inject(Language).text;
  protected readonly mailStore = inject(MailStore);
  protected readonly spacesStore = inject(SpacesStore);
  protected readonly currentUser = inject(CURRENT_MAIL_USER);
  private readonly session = inject(AuthSession);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly spaceDialogOpen = signal(false);
  protected readonly composerOpen = signal(false);
  protected readonly editingDraft = signal<Mail | null>(null);
  protected readonly composerSaving = signal(false);
  protected readonly composerError = signal<string | null>(null);
  protected readonly replyingToId = signal<string | null>(null);
  protected readonly replyError = signal<{ mailId: string; message: string } | null>(null);
  protected readonly replyReceipt = signal<ReplyReceipt | null>(null);
  protected readonly navigationError = signal<string | null>(null);
  protected readonly originalMail = computed(() => {
    const id = this.mailStore.selectedMail()?.inReplyToId;
    return id ? (this.mailStore.mails().find((mail) => mail.id === id) ?? null) : null;
  });
  protected readonly loggingOut = signal(false);
  protected readonly logoutError = signal<string | null>(null);

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.mailStore.selectMail(params.get('id'));
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.mailStore.selectFolder(parseMailFolder(params.get('folder')));
      this.mailStore.selectSpace(params.get('space'));
    });
    void this.mailStore.load();
    void this.spacesStore.load();
  }

  protected async logout(): Promise<void> {
    if (this.loggingOut()) return;
    this.loggingOut.set(true);
    this.logoutError.set(null);
    try {
      await this.session.logout();
      await this.router.navigateByUrl('/login', { replaceUrl: true });
    } catch {
      this.logoutError.set('Could not sign out. Try again.');
    } finally {
      this.loggingOut.set(false);
    }
  }

  protected openComposer(draft?: Mail): void {
    if (this.composerSaving() || (draft && draft.folder !== 'drafts')) return;
    this.editingDraft.set(draft ?? null);
    this.composerError.set(null);
    this.spaceDialogOpen.set(false);
    this.composerOpen.set(true);
  }

  protected closeComposer(): void {
    if (this.composerSaving()) return;
    this.composerOpen.set(false);
    this.editingDraft.set(null);
    this.composerError.set(null);
  }

  protected openSpaceDialog(): void {
    if (this.composerOpen()) return;
    this.spacesStore.clearSaveError();
    this.spaceDialogOpen.set(true);
  }

  protected closeSpaceDialog(): void {
    if (!this.spacesStore.saving()) this.spaceDialogOpen.set(false);
  }

  protected async createSpace(request: CreateSpaceRequest): Promise<void> {
    const result = await this.spacesStore.createSpace(request);
    if (result.ok && !this.destroyRef.destroyed) this.closeSpaceDialog();
  }

  protected openMail(id: string): void {
    this.navigationError.set(null);
    void this.router.navigate(['/mail', id], { queryParamsHandling: 'preserve' });
  }

  protected openOriginalMail(id: string): void {
    const original = this.mailStore.mails().find((mail) => mail.id === id);
    if (!original) {
      this.navigationError.set('Original message unavailable');
      return;
    }
    this.navigationError.set(null);
    this.mailStore.setSearchQuery('');
    void this.router.navigate(['/mail', id], { queryParams: { folder: original.folder } });
  }

  protected async saveMail(values: ComposeMailRequest): Promise<void> {
    if (this.composerSaving()) return;
    this.composerSaving.set(true);
    this.composerError.set(null);
    const draft = this.editingDraft();
    const result = draft
      ? await this.mailStore.updateDraft(draft.id, values)
      : await this.mailStore.createMail(values);
    if (this.destroyRef.destroyed) return;
    this.composerSaving.set(false);
    if (result.ok) {
      this.closeComposer();
      if (result.value.scheduledAt) {
        void this.router.navigate(['/mail', result.value.id], { queryParams: { folder: 'sent' } });
      }
    } else {
      this.composerError.set(result.error);
    }
  }

  protected async sendReply(request: ReplyRequest): Promise<void> {
    if (this.replyingToId()) return;
    const original = this.mailStore.mails().find((mail) => mail.id === request.mailId);
    if (!original || !request.body.trim()) return;
    this.replyingToId.set(request.mailId);
    this.replyError.set(null);
    const result = await this.mailStore.reply(request);
    if (this.destroyRef.destroyed) return;
    this.replyingToId.set(null);
    if (result.ok) this.replyReceipt.set({ ...request, savedMailId: result.value.id });
    else this.replyError.set({ mailId: request.mailId, message: result.error });
  }

  protected async cancelSchedule(id: string): Promise<void> {
    const result = await this.mailStore.cancelSchedule(id);
    if (result.ok && !this.destroyRef.destroyed && this.mailStore.selectedMail()?.id === id) {
      void this.router.navigate(['/mail', id], { queryParams: { folder: 'drafts' } });
    }
  }
}
