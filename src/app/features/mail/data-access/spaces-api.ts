import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { SERVER_API_BASE_URL } from '../../../server-api.config';
import { SessionHttp } from '../../auth/session-http';
import type { CreateSpaceRequest, Space } from '../models/space';

@Injectable({ providedIn: 'root' })
export class SpacesApi {
  private readonly http = inject(SessionHttp);
  private readonly url = `${inject(SERVER_API_BASE_URL)}/spaces`;

  fetchSpaces(): Observable<readonly Space[]> {
    return this.http.request<Space[]>('GET', this.url);
  }

  createSpace(request: CreateSpaceRequest): Observable<Space> {
    return this.http.request<Space>('POST', this.url, request);
  }
}
