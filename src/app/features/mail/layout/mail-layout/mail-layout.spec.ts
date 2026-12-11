import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { MailLayout } from './mail-layout';
import { MailComposer } from '../../components/mail-composer/mail-composer';
import { MailInfo } from '../../components/mail-info/mail-info';
import { MailStore } from '../../data-access/mail-store';
import { CURRENT_MAIL_USER } from '../../data-access/current-user';
import { makeMail, TEST_SPACE } from '../../testing/mail-fixtures';
import type { Mail } from '../../models/mail';
import { vi } from 'vitest';

describe('MailLayout workflows', () => {
  async function setup(mail: Mail, additionalMails: readonly Mail[] = []) {
    await TestBed.configureTestingModule({
      imports: [MailLayout],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: CURRENT_MAIL_USER, useValue: makeMail().sender },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: mail.id })),
            queryParamMap: of(convertToParamMap({ folder: mail.folder })),
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(MailLayout);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('http://localhost:3001/emails').flush([mail, ...additionalMails]);
    http.expectOne('http://localhost:3001/spaces').flush([TEST_SPACE]);
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, http };
  }

  it('shows the original subject and opens it in its own folder', async () => {
    const original = makeMail({ id: 'original-1', folder: 'archive', subject: 'Original subject' });
    const reply = makeMail({ inReplyToId: original.id, folder: 'sent', subject: 'Reply subject' });
    const { fixture, http } = await setup(reply, [original]);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('#mail-subject')?.textContent?.trim()).toBe(reply.subject);
    const card = root.querySelector<HTMLElement>('app-mail-original')!;
    expect(card.textContent).toContain(original.subject);
    card.querySelector('button')!.click();
    expect(navigate).toHaveBeenCalledWith(['/mail', original.id], {
      queryParams: { folder: original.folder },
    });
    http.verify();
  });

  it('prefills a draft, patches the same ID and closes only after success', async () => {
    const draft = makeMail({
      folder: 'drafts',
      space: TEST_SPACE,
    });
    const { fixture, http } = await setup(draft);
    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    buttons.find((button) => button.textContent?.includes('Редактировать'))!.click();
    fixture.detectChanges();
    const composer = fixture.debugElement.query(By.directive(MailComposer))
      .componentInstance as MailComposer;
    expect(composer.form.controls.subject.value).toBe(draft.subject);
    composer.form.controls.subject.setValue('Changed draft');
    composer.submit('sent');
    fixture.detectChanges();
    const request = http.expectOne(`http://localhost:3001/emails/${draft.id}/draft`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body.folder).toBe('sent');
    expect(request.request.body.spaceId).toBe(TEST_SPACE.id);
    expect(fixture.nativeElement.querySelector('#composer-space')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.sidebar__section a')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-mail-composer')).not.toBeNull();
    request.flush({ ...draft, folder: 'sent', subject: 'Changed draft' });
    await fixture.whenStable();
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('app-mail-composer')).toBeNull();
    });
    expect(TestBed.inject(MailStore).mails().length).toBe(1);
    expect(TestBed.inject(MailStore).mails()[0].folder).toBe('sent');
    http.verify();
  });

  it('retains the editor and its text when saving fails', async () => {
    const { fixture, http } = await setup(makeMail());
    (fixture.nativeElement.querySelector('.sidebar__btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    const composer = fixture.debugElement.query(By.directive(MailComposer))
      .componentInstance as MailComposer;
    composer.form.controls.body.setValue('Do not lose this');
    composer.submit('drafts');
    http
      .expectOne('http://localhost:3001/emails')
      .flush('failed', { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-mail-composer')).not.toBeNull();
    expect(composer.form.controls.body.value).toBe('Do not lose this');
    expect(composer.saveError()).toBeTruthy();
    http.verify();
  });

  it('creates a linked reply and lets MailInfo reset its own form after success', async () => {
    const original = makeMail({ space: TEST_SPACE });
    const { fixture, http } = await setup(original);
    const info = fixture.debugElement.query(By.directive(MailInfo)).componentInstance as MailInfo;
    info.form.controls.body.setValue('Answer');
    info.submitReply();
    const request = http.expectOne(`http://localhost:3001/emails/${original.id}/replies`);
    expect(request.request.body).toEqual({ body: 'Answer' });
    expect(info.form.controls.body.value).toBe('Answer');
    request.flush(makeMail({ id: 'reply-1', inReplyToId: original.id, folder: 'sent' }));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(info.form.controls.body.value).toBe('');
    expect(TestBed.inject(MailStore).mails().length).toBe(2);
    http.verify();
  });
});
