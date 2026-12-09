import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import type { CreateSpaceRequest, Space } from '../models/space';
import type { SaveResult } from '../models/mail-commands';
import { SpacesApi } from './spaces-api';

@Injectable({ providedIn: 'root' })
export class SpacesStore {
  private readonly api = inject(SpacesApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly spacesState = signal<readonly Space[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);
  private readonly savingState = signal(false);
  private readonly saveErrorState = signal<string | null>(null);
  private loaded = false;
  private creationsDuringLoad: Set<string> | null = null;

  readonly spaces = this.spacesState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly saving = this.savingState.asReadonly();
  readonly saveError = this.saveErrorState.asReadonly();

  async load(): Promise<void> {
    if (this.loadingState() || this.loaded) return;
    const createdIds = new Set<string>();
    this.creationsDuringLoad = createdIds;
    this.loadingState.set(true);
    this.errorState.set(null);
    try {
      const fetched = await firstValueFrom(
        this.api.fetchSpaces().pipe(takeUntilDestroyed(this.destroyRef)),
      );
      const fetchedIds = new Set(fetched.map((space) => space.id));
      const missingCreations = this.spacesState().filter(
        (space) => createdIds.has(space.id) && !fetchedIds.has(space.id),
      );
      this.spacesState.set([...fetched, ...missingCreations]);
      this.loaded = true;
    } catch {
      if (!this.destroyRef.destroyed) this.errorState.set('Не удалось загрузить пространства');
    } finally {
      this.creationsDuringLoad = null;
      this.loadingState.set(false);
    }
  }

  async createSpace(request: CreateSpaceRequest): Promise<SaveResult<Space>> {
    if (this.savingState()) return { ok: false, error: 'Пространство уже сохраняется' };
    const name = request.name.trim();
    if (!name) return { ok: false, error: 'Укажите название пространства' };
    this.savingState.set(true);
    this.saveErrorState.set(null);
    try {
      const space = await firstValueFrom(
        this.api.createSpace({ ...request, name }).pipe(takeUntilDestroyed(this.destroyRef)),
      );
      this.creationsDuringLoad?.add(space.id);
      this.spacesState.update((spaces) =>
        spaces.some((existing) => existing.id === space.id) ? spaces : [...spaces, space],
      );
      return { ok: true, value: space };
    } catch {
      const error = 'Не удалось создать пространство. Попробуйте ещё раз.';
      this.saveErrorState.set(error);
      return { ok: false, error };
    } finally {
      this.savingState.set(false);
    }
  }

  clearSaveError(): void {
    this.saveErrorState.set(null);
  }
}
