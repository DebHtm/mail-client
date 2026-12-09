import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SpacesStore } from './spaces-store';

describe('SpacesStore', () => {
  let store: SpacesStore;
  let http: HttpTestingController;
  const url = 'http://localhost:3000/space';
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(SpacesStore);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('normalizes IDs and adds only confirmed creations', async () => {
    const loading = store.load();
    http.expectOne(url).flush([{ id: 123, name: 'Work', color: 'purple' }]);
    await loading;
    expect(store.spaces()[0].id).toBe('123');
    const saving = store.createSpace({ name: '  Study  ', color: 'teal' });
    expect(store.spaces().length).toBe(1);
    const request = http.expectOne(url);
    expect(request.request.body).toEqual({ name: 'Study', color: 'teal' });
    request.flush({ id: 124, name: 'Study', color: 'teal' });
    expect((await saving).ok).toBe(true);
    expect(store.spaces()[1].id).toBe('124');
    expect(store.saving()).toBe(false);
  });

  it('keeps a confirmed space when the initial list arrives without it', async () => {
    const loading = store.load();
    const listRequest = http.expectOne({ method: 'GET', url });
    const saving = store.createSpace({ name: 'Study', color: 'teal' });
    http.expectOne({ method: 'POST', url }).flush({ id: 124, name: 'Study', color: 'teal' });
    expect((await saving).ok).toBe(true);

    listRequest.flush([{ id: 123, name: 'Work', color: 'purple' }]);
    await loading;

    expect(store.spaces().map((space) => space.id)).toEqual(['123', '124']);
  });

  it('keeps one copy when the initial list includes a space before its POST response', async () => {
    const loading = store.load();
    const listRequest = http.expectOne({ method: 'GET', url });
    const saving = store.createSpace({ name: 'Study', color: 'teal' });
    const createRequest = http.expectOne({ method: 'POST', url });

    listRequest.flush([
      { id: 123, name: 'Work', color: 'purple' },
      { id: '124', name: 'Study', color: 'teal' },
    ]);
    await loading;
    createRequest.flush({ id: 124, name: 'Study', color: 'teal' });
    expect((await saving).ok).toBe(true);

    expect(store.spaces().map((space) => space.id)).toEqual(['123', '124']);
  });

  it('keeps a confirmed space after a failed initial load and a retry', async () => {
    const created = { id: 124, name: 'Study', color: 'teal' };
    const loading = store.load();
    const listRequest = http.expectOne({ method: 'GET', url });
    const saving = store.createSpace({ name: 'Study', color: 'teal' });
    http.expectOne({ method: 'POST', url }).flush(created);
    expect((await saving).ok).toBe(true);

    listRequest.flush('failed', { status: 500, statusText: 'Error' });
    await loading;
    expect(store.error()).toBeTruthy();
    expect(store.spaces().map((space) => space.id)).toEqual(['124']);

    const retry = store.load();
    http
      .expectOne({ method: 'GET', url })
      .flush([{ id: 123, name: 'Work', color: 'purple' }, created]);
    await retry;
    expect(store.error()).toBeNull();
    expect(store.spaces().map((space) => space.id)).toEqual(['123', '124']);
  });

  it('keeps existing spaces after an error and exposes a retryable error', async () => {
    const saving = store.createSpace({ name: 'Study', color: 'teal' });
    expect((await store.createSpace({ name: 'Duplicate', color: 'teal' })).ok).toBe(false);
    http.expectOne(url).flush('failed', { status: 500, statusText: 'Error' });
    expect((await saving).ok).toBe(false);
    expect(store.spaces()).toEqual([]);
    expect(store.saveError()).toBeTruthy();
    expect(store.saving()).toBe(false);
  });
});
