import { Injectable, computed, inject, signal } from '@angular/core';

import { MailApi } from './mail-api';
import { Mail, MailColor, MailFolder, Space } from '../models/mail';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Injectable({
  providedIn: 'root',
})
export class MailStore {
  private readonly api = inject(MailApi);

  private readonly mailsState = signal<Mail[]>([]);
  private readonly spaceState = signal<Space[]>([]);
  private readonly selectedIdState = signal<string | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);
  private readonly spacesErrorState = signal<string | null>(null);
  private readonly selectedSpaceState = signal<string | null>(null);
  readonly selectedSpace = this.selectedSpaceState.asReadonly();
  readonly assigningSpace = signal(false);
  readonly assignmentError = signal<string | null>(null);

  selectSpace(id: string | null): void {
    this.selectedSpaceState.set(id);
  }

  assignSpace(mailId: string, spaceId: string | null): void {
    if (this.assigningSpace()) return;
    const space = this.spaceState().find((item) => String(item.id) === spaceId);
    if (spaceId !== null && !space) return;
    this.assigningSpace.set(true);
    this.assignmentError.set(null);
    const value = space ? { id: String(space.id), label: space.name, color: space.color } : null;
    this.api.assignSpace(mailId, value).subscribe({
      next: (updatedMail) => {
        this.mailsState.update((mails) =>
          mails.map((mail) => (mail.id === mailId ? { ...mail, space: updatedMail.space } : mail)),
        );
        this.assigningSpace.set(false);
      },
      error: () => {
        this.assignmentError.set('Не удалось изменить пространство. Повторите выбор.');
        this.assigningSpace.set(false);
      },
    });
  }

  changeFolder(mailId: string, folder: MailFolder): void {
    this.api.changeFolder(mailId, folder).subscribe({
      next: (updatedMail) => {
        this.mailsState.update((mails) =>
          mails.map((mail) =>
            mail.id === mailId ? { ...mail, folder: updatedMail.folder } : mail,
          ),
        );
      },
      error: (error) => {
        console.error('Не удалось изменить папку письма', error);
      },
    });
  }

  private readonly folderState = signal<MailFolder>('inbox');
  private readonly searchState = signal('');
  readonly searchQuery = this.searchState.asReadonly();
  private readonly searchTerms = computed(() =>
    this.searchState().trim().toLocaleLowerCase().split(/\s+/).filter(Boolean),
  );

  setSearchQuery(query: string): void {
    this.searchState.set(query);
  }
  readonly folder = this.folderState.asReadonly();
  readonly folderCounts = computed(() => {
    const counts: Record<MailFolder, number> = {
      inbox: 0,
      snoozed: 0,
      sent: 0,
      drafts: 0,
      archive: 0,
      trash: 0,
    };
    for (const mail of this.mailsState()) counts[mail.folder]++;
    return counts;
  });
  readonly visibleMails = computed(() =>
    this.mailsState()
      .filter((mail) => mail.folder === this.folderState())
      .filter(
        (mail) =>
          this.selectedSpaceState() === null || mail.space?.id === this.selectedSpaceState(),
      )
      .filter((mail) => {
        const terms = this.searchTerms();
        if (!terms.length) return true;
        const text = [
          mail.sender.name,
          mail.sender.email,
          mail.recipient,
          mail.subject,
          mail.preview,
          mail.summary,
          ...mail.body,
        ]
          .join(' ')
          .toLocaleLowerCase();
        return terms.every((term) => text.includes(term));
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
  );

  selectFolder(folder: MailFolder): void {
    this.folderState.set(folder);
  }

  readonly mails = this.mailsState.asReadonly();
  readonly spaces = this.spaceState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly spacesError = this.spacesErrorState.asReadonly();

  readonly selectedMail = computed(
    () => this.mailsState().find((mail) => mail.id === this.selectedIdState()) ?? null,
  );

  private readonly untilDestroyed = takeUntilDestroyed<Mail[]>();
  private readonly destroyer = takeUntilDestroyed<Space[]>();

  loadMail(): void {
    if (this.loadingState()) return;

    this.loadingState.set(true);
    this.errorState.set(null);

    this.api
      .fetchMails()
      .pipe(this.untilDestroyed)
      .subscribe({
        next: (mails) => {
          this.mailsState.set(mails);

          const selectedExists = mails.some((mail) => mail.id === this.selectedIdState());

          if (!selectedExists) {
            this.selectedIdState.set(null);
          }

          this.loadingState.set(false);
        },
        error: () => {
          this.errorState.set('Не удалось загрузить письма');
          this.loadingState.set(false);
        },
      });
  }

  loadSpace(): void {
    this.spacesErrorState.set(null);
    this.api
      .fetchSpace()
      .pipe(this.destroyer)
      .subscribe({
        next: (spaces) => {
          this.spaceState.set(spaces);
        },
        error: () => {
          this.spacesErrorState.set('Не удалось загрузить пространства');
        },
      });
  }

  selectMail(id: string | null): void {
    this.selectedIdState.set(id);

    if (id === null) return;

    const mail = this.mailsState().find((mail) => mail.id === id);

    if (!mail || mail.isRead) return;

    this.api.markAsRead(id).subscribe({
      next: (updatedMail) => {
        this.mailsState.update((mails) =>
          mails.map((mail) => (mail.id === updatedMail.id ? updatedMail : mail)),
        );
      },
      error: (error) => {
        console.log('Не удалось отметить письмо прочитанным', error);
      },
    });
  }

  trashMail(id: string, folder: MailFolder): void {
    if (folder === 'trash') return;
    this.api.moveToTrash(id, folder).subscribe({
      next: (updateMail) => {
        this.mailsState.update((mails) =>
          mails.map((mail) => (mail.id === updateMail.id ? updateMail : mail)),
        );
      },
      error: (error) => {
        console.log('Ne ydalos polijit v karziny', error);
      },
    });
  }

  moveMail(id: string, folder: MailFolder): void {
    this.api.moveToMail(id, folder).subscribe({
      next: (updateMail) => {
        this.mailsState.update((mails) =>
          mails.map((mail) => (mail.id === updateMail.id ? updateMail : mail)),
        );
      },
      error: (error) => {
        console.log('Ne ydalos vostavit', error);
      },
    });
  }

  readonly groupedMails = computed(() => {
    const unread: Mail[] = [];
    const today: Mail[] = [];
    const earlier: Mail[] = [];
    const now = new Date();

    for (const mail of this.visibleMails()) {
      if (!mail.isRead) {
        unread.push(mail);
        continue;
      }

      const date = new Date(mail.createdAt);

      const isToday =
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth() &&
        date.getDate() === now.getDate();

      if (isToday) {
        today.push(mail);
      } else {
        earlier.push(mail);
      }
    }

    return { unread, today, earlier };
  });

  addSpace(name: string, color: MailColor): void {
    this.api.addSpace(name, color).subscribe({
      next: (createdSpace) => {
        this.spaceState.update((spaces) => [...spaces, createdSpace]);
      },
      error: (error) => {
        console.error('Не удалось создать пространство', error);
      },
    });
  }

  updateDraft(id: string, changes: Partial<Omit<Mail, 'id'>>, onSuccess: () => void, onError: () => void): void {
    this.api.updateDraft(id, changes).subscribe({
      next: updatedMail => {
        this.mailsState.update(mails => mails.map(mail => mail.id === id ? updatedMail : mail));
        onSuccess();
      },
      error: () => onError(),
    });
  }

  addMail(mail: Omit<Mail, 'id'>, onSuccess: () => void, onError?: () => void): void {
    this.api.addMail(mail).subscribe({
      next: (createdMail) => {
        this.mailsState.update((mails) => [...mails, createdMail]);
        onSuccess();
      },
      error: (error) => {
        console.error('Не удалось сохранить письмо', error);
        onError?.();
      },
    });
  }

  deleteMail(id: string): void {
    this.api.deleteMail(id).subscribe({
      next: () => {
        this.mailsState.update((mails) => mails.filter((mail) => mail.id !== id));

        if (this.selectedIdState() === id) {
          this.selectedIdState.set(null);
        }
      },
      error: (error) => {
        console.error('Не удалось удалить письмо', error);
      },
    });
  }
}
