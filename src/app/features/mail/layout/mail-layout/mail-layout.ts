import { Component, DestroyRef, inject, OnInit, output, signal } from '@angular/core';
import { MailHeader } from '../../components/mail-header/mail-header';
import { MailSidebar } from '../../components/mail-sidebar/mail-sidebar';
import { MailList } from '../../components/mail-list/mail-list';
import { MailInfo } from '../../components/mail-info/mail-info';
import { MailStore } from '../../data-access/mail-store';
import { MailSpace } from '../../components/mail-space/mail-space';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MailColor, MailFolder } from '../../models/mail';

@Component({
  selector: 'app-mail-layout',
  imports: [MailHeader, MailSidebar, MailList, MailInfo, MailSpace],
  templateUrl: './mail-layout.html',
  styleUrl: './mail-layout.scss',
})
export class MailLayout implements OnInit {
  protected readonly store = inject(MailStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly spaceFormOpen = signal(false);

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.store.selectMail(params.get('id'));
    });

    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const folder = params.get('folder');
      const folders: MailFolder[] = ['inbox', 'snoozed', 'sent', 'drafts', 'archive'];
      this.store.selectFolder(folders.find(item => item === folder) ?? 'inbox');
      this.store.selectSpace(params.get('space'));
    });

    this.store.loadMail();
    this.store.loadSpace();
  }

  protected openMail(id: string): void {
    void this.router.navigate(['/mail', id], { queryParamsHandling: 'preserve' });
  }
}
