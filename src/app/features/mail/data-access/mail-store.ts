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
  private changesDuringFetch: Set<string> | null = null;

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
  readonly mailUnavailable = computed(
    () =>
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
    if (!this.loaded) await this.fetchMails(true);
  }

  refresh(): Promise<void> {
    return this.fetchMails(false);
  }

  private async fetchMails(showLoading: boolean): Promise<void> {
    if (this.changesDuringFetch) return;
    const changedIds = new Set(this.pendingIdsState());
    this.changesDuringFetch = changedIds;
    if (showLoading) {
      this.loadingState.set(true);
      this.errorState.set(null);
    }
    try {
      const fetched = await this.request(this.api.fetchMails());
      if (this.destroyRef.destroyed) return;
      const byId = new Map(fetched.map((mail) => [mail.id, mail]));
      // The response can predate writes made while the list was in flight.
      for (const mail of this.mailsState()) {
        if (changedIds.delete(mail.id)) byId.set(mail.id, mail);
      }
      for (const id of changedIds) byId.delete(id);
      this.mailsState.set([...byId.values()]);
      this.loaded = true;
      this.errorState.set(null);
      await this.markSelectedAsRead();
    } catch {
      if (showLoading && !this.destroyRef.destroyed) {
        this.errorState.set('Could not load messages');
      }
    } finally {
      this.changesDuringFetch = null;
      if (showLoading) this.loadingState.set(false);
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
      this.changesDuringFetch?.add(created.id);
      this.mailsState.update((mails) =>
        mails.some((mail) => mail.id === created.id) ? mails : [...mails, created],
      );
      return { ok: true, value: created };
    } catch {
      return { ok: false, error: 'Could not save the message. Try again.' };
    }
  }

  updateDraft(id: string, changes: ComposeMailRequest): Promise<SaveResult<Mail>> {
    if (this.mailsState().find((mail) => mail.id === id)?.folder !== 'drafts') {
      return Promise.resolve({
        ok: false,
        error: 'This draft can no longer be edited',
      });
    }
    return this.updateMail(id, this.api.updateDraft(id, changes));
  }

  assignSpace(id: string, spaceId: string | null): Promise<SaveResult<Mail>> {
    return this.updateMail(id, this.api.assignSpace(id, spaceId));
  }

  reschedule(id: string, scheduledAt: string): Promise<SaveResult<Mail>> {
    return this.updateMail(id, this.api.reschedule(id, scheduledAt));
  }

  cancelSchedule(id: string): Promise<SaveResult<Mail>> {
    return this.updateMail(id, this.api.cancelSchedule(id));
  }

  changeFolder(id: string, folder: MovableFolder): Promise<SaveResult<Mail>> {
    return this.updateMail(id, this.api.move(id, folder));
  }

  trashMail(id: string): Promise<SaveResult<Mail>> {
    const mail = this.mailsState().find((mail) => mail.id === id);
    if (!mail || mail.folder === 'trash') {
      return Promise.resolve({
        ok: false,
        error: 'The message is already in Trash or unavailable',
      });
    }
    return this.updateMail(id, this.api.trash(id));
  }

  restoreMail(id: string): Promise<SaveResult<Mail>> {
    const mail = this.mailsState().find((mail) => mail.id === id);
    if (!mail || mail.folder !== 'trash') {
      return Promise.resolve({ ok: false, error: 'Only messages in Trash can be restored' });
    }
    return this.updateMail(id, this.api.restore(id));
  }

  async deleteMail(id: string): Promise<SaveResult<void>> {
    if (this.mailsState().find((mail) => mail.id === id)?.folder !== 'trash') {
      return { ok: false, error: 'Only messages in Trash can be permanently deleted' };
    }
    if (!this.startMutation(id))
      return { ok: false, error: 'Wait for the current action to finish' };
    try {
      await this.request(this.api.deleteMail(id));
      this.mailsState.update((mails) => mails.filter((mail) => mail.id !== id));
      if (this.selectedIdState() === id) this.selectedIdState.set(null);
      return { ok: true, value: undefined };
    } catch {
      const error = 'Could not delete the message';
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
    if (!this.startMutation(id))
      return { ok: false, error: 'Wait for the current action to finish' };
    try {
      const updated = await this.request(source);
      this.mailsState.update((mails) => mails.map((mail) => (mail.id === id ? updated : mail)));
      return { ok: true, value: updated };
    } catch {
      const error = 'Could not update the message. Try again.';
      this.actionErrorState.set(error);
      return { ok: false, error };
    } finally {
      this.finishMutation(id);
    }
  }

  private startMutation(id: string): boolean {
    if (this.isPending(id)) return false;
    this.changesDuringFetch?.add(id);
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
