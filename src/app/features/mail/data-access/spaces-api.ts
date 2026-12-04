import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, type Observable } from 'rxjs';
import type { CreateSpaceRequest, Space } from '../models/space';
import { MAIL_API_BASE_URL } from './mail-api.config';
import { fromSpaceDto, type SpaceDto } from './space-dto';

@Injectable({ providedIn: 'root' })
export class SpacesApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(MAIL_API_BASE_URL)}/space`;

  fetchSpaces(): Observable<readonly Space[]> {
    return this.http.get<SpaceDto[]>(this.url).pipe(map((spaces) => spaces.map(fromSpaceDto)));
  }

  createSpace(request: CreateSpaceRequest): Observable<Space> {
    return this.http.post<SpaceDto>(this.url, request).pipe(map(fromSpaceDto));
  }
}
