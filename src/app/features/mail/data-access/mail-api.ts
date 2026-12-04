import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Mail, MailColor, MailFolder, MailSpace, Space } from '../models/mail';

@Injectable({
  providedIn: 'root',
})
export class MailApi {
  private readonly apiUrl = 'http://localhost:3000/emails';
  private readonly spaceUrl = 'http://localhost:3000/space';

  constructor(private http: HttpClient) {}

  fetchMails(): Observable<Mail[]> {
    return this.http.get<Mail[]>(this.apiUrl);
  }

  addMail(mail: Omit<Mail, 'id'>): Observable<Mail> {
    return this.http.post<Mail>(this.apiUrl, mail);
  }

  updateDraft(id: string, changes: Partial<Omit<Mail, 'id'>>): Observable<Mail> {
    return this.http.patch<Mail>(`${this.apiUrl}/${encodeURIComponent(id)}`, changes);
  }

  fetchMail(id: string): Observable<Mail> {
    return this.http.get<Mail>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }

  markAsRead(id: string): Observable<Mail> {
    return this.http.patch<Mail>(`${this.apiUrl}/${encodeURIComponent(id)}`, { isRead: true });
  }

  moveToTrash(id: string, folder: MailFolder): Observable<Mail> {
    return this.http.patch<Mail>(`${this.apiUrl}/${encodeURIComponent(id)}`, {
      folder: 'trash',
      previousFolder: folder,
    });
  }

  moveToMail(id: string, folder: MailFolder): Observable<Mail> {
    return this.http.patch<Mail>(`${this.apiUrl}/${encodeURIComponent(id)}`, {
      folder: folder,
      previousFolder: null,
    });
  }

  deleteMail(id: string): Observable<Mail> {
    return this.http.delete<Mail>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }

  fetchSpace(): Observable<Space[]> {
    return this.http.get<Space[]>(this.spaceUrl);
  }

  assignSpace(id: string, space: MailSpace | null): Observable<Mail> {
    return this.http.patch<Mail>(`${this.apiUrl}/${encodeURIComponent(id)}`, { space });
  }

  addSpace(name: string, color: MailColor): Observable<Space> {
    return this.http.post<Space>(this.spaceUrl, { name, color });
  }

  changeFolder(id: string, fold: MailFolder): Observable<Mail> {
    return this.http.patch<Mail>(`${this.apiUrl}/${encodeURIComponent(id)}`, { folder: fold });
  }
}
