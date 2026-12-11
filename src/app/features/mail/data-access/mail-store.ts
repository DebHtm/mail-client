import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom, type Observable } from 'rxjs';
import type { Mail } from '../models/mail';
import type { MailFolder, MovableFolder } from '../models/mail-folder';
import type { ComposeMailRequest, ReplyRequest, SaveResult } from '../models/mail-commands';
import { countFolders, filterMails, groupMails } from '../domain/mail-selectors';
import { MailApi } from './mail-api';
import { CurrentDay } from './current-day';

@Injectable({ providedIn: 'root' })
export class MailStore {
  private readonly api = inject(MailApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly today = inject(CurrentDay);
  private readonly mailsState = signal<readonly Mail[]>([]);
  private readonly selectedIdState = signal<string | null>(null);
  private readonly folderState = signal<MailFolder>('inbox');
  private readonly selectedSpaceState = signal<string | null>(null);
  private readonly searchState = signal('');
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);
  private readonly pendingIdsState = signal<readonly string[]>([]);
  private readonly actionErrorState = signal<string | null>(null);
  private loaded = false;
  private creationsDuringLoad: Set<string> | null = null;

  readonly mails = this.mailsState.asReadonly();
  readonly folder = this.folderState.asReadonly();
  readonly selectedSpace = this.selectedSpaceState.asReadonly();
  readonly searchQuery = this.searchState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly pendingIds = this.pendingIdsState.asReadonly();
  readonly actionError = this.actionErrorState.asReadonly();
  readonly selectedMail = computed(
    () => this.mailsState().find((mail) => mail.id === this.selectedIdState()) ?? null,
  );
  readonly mailUnavailable = computed(() =>
    this.selectedIdState() !== null && !this.loading() && !this.error() && !this.selectedMail(),
  );
  readonly folderCounts = computed(() => countFolders(this.mailsState()));
  readonly visibleMails = computed(() =>
    filterMails(
      this.mailsState(),
      this.folderState(),
      this.selectedSpaceState(),
      this.searchState(),
    ),
  );
  readonly groupedMails = computed(() => groupMails(this.visibleMails(), this.today.key()));

  isPending(id: string): boolean {
    return this.pendingIdsState().includes(id);
  }

  selectFolder(folder: MailFolder): void {
    this.folderState.set(folder);
  }
  selectSpace(id: string | null): void {
    this.selectedSpaceState.set(id);
  }
  setSearchQuery(query: string): void {
    this.searchState.set(query);
  }

  selectMail(id: string | null): void {
    this.selectedIdState.set(id);
    void this.markSelectedAsRead();
  }

  async load(): Promise<void> {
    if (this.loadingState() || this.loaded) return;
    const createdIds = new Set<string>();
    this.creationsDuringLoad = createdIds;
    this.loadingState.set(true);
    this.errorState.set(null);
    try {
      const fetched = await this.request(this.api.fetchMails());
      const fetchedIds = new Set(fetched.map((mail) => mail.id));
      const missingCreations = this.mailsState().filter(
        (mail) => createdIds.has(mail.id) && !fetchedIds.has(mail.id),
      );
      this.mailsState.set([...fetched, ...missingCreations]);
      this.loaded = true;
      await this.markSelectedAsRead();
    } catch {
      if (!this.destroyRef.destroyed) this.errorState.set('Не удалось загрузить письма');
    } finally {
      this.creationsDuringLoad = null;
      this.loadingState.set(false);
    }
  }

  createMail(values: ComposeMailRequest): Promise<SaveResult<Mail>> {
    return this.saveNewMail(this.api.createMail(values));
  }

  reply(request: ReplyRequest): Promise<SaveResult<Mail>> {
    return this.saveNewMail(this.api.reply(request));
  }

  private async saveNewMail(source: Observable<Mail>): Promise<SaveResult<Mail>> {
    try {
      const created = await this.request(source);
      this.creationsDuringLoad?.add(created.id);
      this.mailsState.update((mails) =>
        mails.some((mail) => mail.id === created.id) ? mails : [...mails, created],
      );
      return { ok: true, value: created };
    } catch {
      return { ok: false, error: 'Не удалось сохранить письмо. Попробуйте ещё раз.' };
    }
  }

  updateDraft(id: string, changes: ComposeMailRequest): Promise<SaveResult<Mail>> {
    if (this.mailsState().find((mail) => mail.id === id)?.folder !== 'drafts') {
      return Promise.resolve({
        ok: false,
        error: 'Этот черновик больше недоступен для редактирования',
      });
    }
    return this.updateMail(id, this.api.updateDraft(id, changes));
  }

  assignSpace(id: string, spaceId: string | null): Promise<SaveResult<Mail>> {
    return this.updateMail(id, this.api.assignSpace(id, spaceId));
  }

  changeFolder(id: string, folder: MovableFolder): Promise<SaveResult<Mail>> {
    return this.updateMail(id, this.api.move(id, folder));
  }

  trashMail(id: string): Promise<SaveResult<Mail>> {
    const mail = this.mailsState().find((mail) => mail.id === id);
    if (!mail || mail.folder === 'trash') {
      return Promise.resolve({ ok: false, error: 'Письмо уже в корзине или недоступно' });
    }
    return this.updateMail(id, this.api.trash(id));
  }

  restoreMail(id: string): Promise<SaveResult<Mail>> {
    const mail = this.mailsState().find((mail) => mail.id === id);
    if (!mail || mail.folder !== 'trash') {
      return Promise.resolve({ ok: false, error: 'Восстановить можно только письмо из корзины' });
    }
    return this.updateMail(id, this.api.restore(id));
  }

  async deleteMail(id: string): Promise<SaveResult<void>> {
    if (this.mailsState().find((mail) => mail.id === id)?.folder !== 'trash') {
      return { ok: false, error: 'Окончательно удалить можно только письмо из корзины' };
    }
    if (!this.startMutation(id)) return { ok: false, error: 'Дождитесь завершения операции' };
    try {
      await this.request(this.api.deleteMail(id));
      this.mailsState.update((mails) => mails.filter((mail) => mail.id !== id));
      if (this.selectedIdState() === id) this.selectedIdState.set(null);
      return { ok: true, value: undefined };
    } catch {
      const error = 'Не удалось удалить письмо';
      this.actionErrorState.set(error);
      return { ok: false, error };
    } finally {
      this.finishMutation(id);
    }
  }

  private async markSelectedAsRead(): Promise<void> {
    const mail = this.selectedMail();
    if (mail && !mail.isRead && !this.isPending(mail.id)) {
      await this.updateMail(mail.id, this.api.markRead(mail.id));
    }
  }

  private async updateMail(id: string, source: Observable<Mail>): Promise<SaveResult<Mail>> {
    if (!this.startMutation(id)) return { ok: false, error: 'Дождитесь завершения операции' };
    try {
      const updated = await this.request(source);
      this.mailsState.update((mails) => mails.map((mail) => (mail.id === id ? updated : mail)));
      return { ok: true, value: updated };
    } catch {
      const error = 'Не удалось изменить письмо. Попробуйте ещё раз.';
      this.actionErrorState.set(error);
      return { ok: false, error };
    } finally {
      this.finishMutation(id);
    }
  }

  private startMutation(id: string): boolean {
    if (this.isPending(id)) return false;
    this.actionErrorState.set(null);
    this.pendingIdsState.update((ids) => [...ids, id]);
    return true;
  }

  private finishMutation(id: string): void {
    this.pendingIdsState.update((ids) => ids.filter((value) => value !== id));
  }

  private request<T>(source: Observable<T>): Promise<T> {
    return firstValueFrom(source.pipe(takeUntilDestroyed(this.destroyRef)));
  }
}
