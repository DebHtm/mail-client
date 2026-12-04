import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, type Observable } from 'rxjs';
import type { Mail, NewMail } from '../models/mail';
import type { MailChanges } from '../models/mail-commands';
import { MAIL_API_BASE_URL } from './mail-api.config';
import { fromMailDto, toMailChangesDto, toMailDto, type MailDto } from './mail-dto';

@Injectable({ providedIn: 'root' })
export class MailApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(MAIL_API_BASE_URL)}/emails`;

  fetchMails(): Observable<readonly Mail[]> {
    return this.http.get<MailDto[]>(this.url).pipe(map((mails) => mails.map(fromMailDto)));
  }

  fetchMail(id: string): Observable<Mail> {
    return this.http.get<MailDto>(this.mailUrl(id)).pipe(map(fromMailDto));
  }

  createMail(mail: NewMail): Observable<Mail> {
    return this.http.post<MailDto>(this.url, toMailDto(mail)).pipe(map(fromMailDto));
  }

  updateMail(id: string, changes: MailChanges): Observable<Mail> {
    return this.http
      .patch<MailDto>(this.mailUrl(id), toMailChangesDto(changes))
      .pipe(map(fromMailDto));
  }

  deleteMail(id: string): Observable<void> {
    return this.http.delete<void>(this.mailUrl(id));
  }

  private mailUrl(id: string): string {
    return `${this.url}/${encodeURIComponent(id)}`;
  }
}
