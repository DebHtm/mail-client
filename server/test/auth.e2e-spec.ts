import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHash } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/config/configure-app';
import { PrismaService } from '../src/database/prisma.service';
import { Prisma } from '../src/generated/prisma/client';

function getSessionCookie(header: unknown): string {
  if (Array.isArray(header) && typeof header[0] === 'string') return header[0];
  throw new Error('Expected a session cookie');
}

describe('Authentication (e2e)', () => {
  let app: INestApplication<App>;
  const profile = {
    id: '03e17c8f-b45a-4f4b-812b-e5c94558295a',
    email: 'alex@example.com',
    createdAt: new Date('2026-12-09T12:00:00.000Z'),
  };
  const password = 'a test passphrase with spaces';
  const origin = 'http://localhost:4200';
  const createUser = jest.fn<
    Promise<typeof profile>,
    [Prisma.UserCreateArgs]
  >();
  const findUser = jest.fn<
    Promise<(typeof profile & { passwordHash: string }) | null>,
    []
  >();
  const createSession = jest.fn();
  const findSession = jest.fn<
    Promise<{ user: typeof profile } | null>,
    [Prisma.SessionFindUniqueArgs]
  >();
  const deleteSessions = jest.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({
        client: {
          user: { create: createUser, findUnique: findUser },
          session: {
            create: createSession,
            findUnique: findSession,
            deleteMany: deleteSessions,
          },
        },
      })
      .compile();

    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  beforeEach(() => jest.resetAllMocks());

  afterAll(async () => {
    await app.close();
  });

  it('creates a user and returns only the public profile', async () => {
    createUser.mockResolvedValueOnce(profile);

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: '  Alex@Example.COM  ', password })
      .expect(201)
      .expect({ ...profile, createdAt: profile.createdAt.toISOString() });

    const [create] = createUser.mock.lastCall ?? [];
    expect(create?.data.email).toBe('alex@example.com');
    expect(create?.data.passwordHash).toMatch(/^\$scrypt\$/);
    expect(create?.data.passwordHash).not.toContain(password);
  });

  async function registerFixture() {
    createUser.mockResolvedValueOnce(profile);
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: profile.email, password })
      .expect(201);
    const passwordHash = createUser.mock.lastCall?.[0].data.passwordHash;
    if (!passwordHash) throw new Error('Registration did not persist a hash');
    return { ...profile, passwordHash };
  }

  it('signs in with a registered password and stores only a session token hash', async () => {
    findUser.mockResolvedValueOnce(await registerFixture());

    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Origin', origin)
      .send({ email: ' Alex@Example.COM ', password })
      .expect(200)
      .expect('Access-Control-Allow-Credentials', 'true')
      .expect({ ...profile, createdAt: profile.createdAt.toISOString() });

    const cookie = getSessionCookie(response.headers['set-cookie']);
    expect(cookie).toMatch(/^mail_session=[\w-]{43};/);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Max-Age=86400');
    const token = cookie.slice('mail_session='.length, cookie.indexOf(';'));
    expect(createSession).toHaveBeenCalledWith({
      data: {
        tokenHash: createHash('sha256').update(token).digest('hex'),
        userId: profile.id,
        expiresAt: expect.any(Date) as Date,
      },
    });
  });

  it('returns the same rejection for a wrong password and an unknown email', async () => {
    findUser
      .mockResolvedValueOnce(await registerFixture())
      .mockResolvedValueOnce(null);
    const invalid = {
      statusCode: 401,
      message: 'Invalid email or password',
      error: 'Unauthorized',
    };

    await request(app.getHttpServer())
      .post('/auth/login')
      .set('Origin', origin)
      .send({ email: profile.email, password: 'a different passphrase' })
      .expect(401)
      .expect(invalid);
    await request(app.getHttpServer())
      .post('/auth/login')
      .set('Origin', origin)
      .send({ email: 'unknown@example.com', password })
      .expect(401)
      .expect(invalid);
    expect(createSession).not.toHaveBeenCalled();
  });

  it('revokes the session and expires the cookie on logout', async () => {
    const token = 'a'.repeat(43);
    const response = await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Origin', origin)
      .set('Cookie', `other=value; mail_session=${token}`)
      .expect(204);

    const cookie = getSessionCookie(response.headers['set-cookie']);
    expect(cookie).toMatch(/^mail_session=;/);
    expect(cookie).toContain('Expires=Thu, 01 Jan 1970');
    expect(deleteSessions).toHaveBeenCalledWith({
      where: { tokenHash: createHash('sha256').update(token).digest('hex') },
    });

    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Origin', origin)
      .expect(204);
    expect(deleteSessions).toHaveBeenCalledTimes(1);
  });

  it('returns the profile for a valid session cookie', async () => {
    const token = 'a'.repeat(43);
    findSession.mockResolvedValueOnce({ user: profile });

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', `other=value; mail_session=${token}`)
      .expect(200)
      .expect('Cache-Control', 'no-store')
      .expect({ ...profile, createdAt: profile.createdAt.toISOString() });

    const lookup = findSession.mock.lastCall?.[0];
    expect(lookup?.where).toEqual({
      tokenHash: createHash('sha256').update(token).digest('hex'),
      expiresAt: { gt: expect.any(Date) as Date },
    });
  });

  it('rejects missing and malformed cookies before querying sessions', async () => {
    await request(app.getHttpServer()).get('/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', 'mail_session=invalid-token')
      .expect(401);

    expect(findSession).not.toHaveBeenCalled();
  });

  it('rejects a session token with no active database session', async () => {
    findSession.mockResolvedValueOnce(null);

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', `mail_session=${'a'.repeat(43)}`)
      .expect(401)
      .expect('Cache-Control', 'no-store');
  });

  it.each(['/auth/login', '/auth/logout'])(
    'rejects missing and untrusted origins for %s',
    async (path) => {
      await request(app.getHttpServer()).post(path).expect(403);
      await request(app.getHttpServer())
        .post(path)
        .set('Origin', 'https://other.example')
        .expect(403);
      expect(findUser).not.toHaveBeenCalled();
      expect(deleteSessions).not.toHaveBeenCalled();
    },
  );

  it('returns a conflict when the database rejects a duplicate email', async () => {
    createUser.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Duplicate email', {
        code: 'P2002',
        clientVersion: Prisma.prismaVersion.client,
      }),
    );

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: profile.email, password })
      .expect(409);
  });

  it.each([
    { email: 'invalid', password },
    { email: profile.email, password: 'short' },
    { email: profile.email, password: 'a'.repeat(129) },
    { email: profile.email, password, isAdmin: true },
  ])('rejects invalid registration payload %#', async (body) => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(body)
      .expect(400);

    expect(createUser).not.toHaveBeenCalled();
  });
});
