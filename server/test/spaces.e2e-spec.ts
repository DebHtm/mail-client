import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { createHash, randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/config/configure-app';
import { PrismaService } from '../src/database/prisma.service';

const databaseUrl = process.env.SPACES_TEST_DATABASE_URL;
const describeWithDatabase = databaseUrl ? describe : describe.skip;

describeWithDatabase('Spaces with PostgreSQL (e2e)', () => {
  const origin = 'http://localhost:4200';
  const password = 'a test passphrase with spaces';
  const emailSuffix = `${randomUUID()}@example.test`;
  const emails = ['first', 'second', 'mailbox-a', 'mailbox-b'].map(
    (name) => `${name}-${emailSuffix}`,
  );
  let app: INestApplication<App>;
  let initialized = false;

  beforeAll(async () => {
    const config = new ConfigService({
      DATABASE_URL: databaseUrl,
      CORS_ORIGIN: origin,
      NODE_ENV: 'test',
    });
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ConfigService)
      .useValue(config)
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    initialized = true;
  });

  afterAll(async () => {
    if (!app) return;
    try {
      if (initialized) {
        await app
          .get(PrismaService)
          .client.user.deleteMany({ where: { email: { in: emails } } });
      }
    } finally {
      await app.close();
    }
  });

  async function login(email: string): Promise<string> {
    const client = request(app.getHttpServer());
    await client.post('/auth/register').send({ email, password }).expect(201);
    const result = await client
      .post('/auth/login')
      .set('Origin', origin)
      .send({ email, password })
      .expect(200);
    const cookies: unknown = result.headers['set-cookie'];
    if (!Array.isArray(cookies) || typeof cookies[0] !== 'string') {
      throw new Error('Expected a session cookie');
    }
    return cookies[0].split(';')[0];
  }

  it('isolates catalogs, validates creation, and rejects ended sessions', async () => {
    const client = request(app.getHttpServer());
    const [first, second] = await Promise.all(emails.slice(0, 2).map(login));
    expect(first).not.toBe(second);

    await client.get('/spaces').expect(401);
    await client.post('/spaces').send({ name: '' }).expect(401);
    await client
      .get('/spaces')
      .set('Cookie', first)
      .expect('Cache-Control', 'no-store')
      .expect(200, []);
    await client.get('/spaces').set('Cookie', second).expect(200, []);
    await client
      .post('/spaces')
      .set('Cookie', first)
      .send({ name: '' })
      .expect(403);
    await client
      .post('/spaces')
      .set('Cookie', first)
      .set('Origin', 'http://localhost:4300')
      .expect(403);

    const create = (cookie: string, body: object) =>
      client
        .post('/spaces')
        .set('Cookie', cookie)
        .set('Origin', origin)
        .send(body);

    for (const body of [
      { name: ' ', color: 'teal' },
      { name: 'a'.repeat(81), color: 'teal' },
      { name: '✈️'.repeat(41), color: 'teal' },
      { name: 'a\0b', color: 'teal' },
      { name: 'Study', color: 'blue' },
      { name: 'Study', color: 'teal', ownerId: randomUUID() },
      { name: 'Study', color: 'teal', id: randomUUID() },
    ]) {
      await create(first, body).expect(400);
    }

    const firstSpace = await create(first, {
      name: '  Study  ',
      color: 'teal',
    }).expect(201);
    const firstSpaceId = (firstSpace.body as { id: unknown }).id;
    expect(typeof firstSpaceId).toBe('string');
    expect(firstSpace.body).toEqual({
      id: firstSpaceId,
      name: 'Study',
      color: 'teal',
    });
    const duplicate = await create(first, {
      name: 'Study',
      color: 'orange',
    }).expect(201);
    expect((duplicate.body as { id: unknown }).id).not.toBe(firstSpaceId);
    const secondSpace = await create(second, {
      name: 'Work',
      color: 'purple',
    }).expect(201);

    const list = await client.get('/spaces').set('Cookie', first).expect(200);
    expect(list.body).toHaveLength(2);
    expect(list.body).toEqual(
      expect.arrayContaining([firstSpace.body, duplicate.body]),
    );
    await client.get('/spaces').set('Cookie', first).expect(200, list.body);
    await client
      .get('/spaces')
      .set('Cookie', second)
      .expect(200, [secondSpace.body]);

    await client
      .post('/auth/logout')
      .set('Cookie', first)
      .set('Origin', origin)
      .expect(204);
    await client.get('/spaces').set('Cookie', first).expect(401);
    await create(first, { name: 'Study', color: 'teal' }).expect(401);
    await client
      .get('/spaces')
      .set('Cookie', second)
      .expect(200, [secondSpace.body]);

    const tokenHash = createHash('sha256')
      .update(second.slice(second.indexOf('=') + 1))
      .digest('hex');
    await app.get(PrismaService).client.session.update({
      where: { tokenHash },
      data: { expiresAt: new Date(0) },
    });
    await client.get('/spaces').set('Cookie', second).expect(401);
    await create(second, { name: 'Work', color: 'teal' }).expect(401);
  });

  it('keeps the complete email workflow within one mailbox', async () => {
    const client = request(app.getHttpServer());
    const [first, second] = await Promise.all(emails.slice(2).map(login));
    const withCookie = (cookie: string) => ({ Cookie: cookie, Origin: origin });
    const firstHeaders = withCookie(first);
    const secondHeaders = withCookie(second);
    const owner = await app
      .get(PrismaService)
      .client.user.findUniqueOrThrow({ where: { email: emails[2] } });
    await client.get('/emails').expect(401);
    await client
      .get('/emails')
      .set(firstHeaders)
      .expect('Cache-Control', 'no-store')
      .expect(200, []);
    await client.get('/emails').set(secondHeaders).expect(200, []);

    const privateSpace = await client
      .post('/spaces')
      .set(firstHeaders)
      .send({ name: 'Private A', color: 'teal' })
      .expect(201);
    const otherSpace = await client
      .post('/spaces')
      .set(secondHeaders)
      .send({ name: 'Private B', color: 'orange' })
      .expect(201);
    const { id: spaceId } = privateSpace.body as { id: string };
    const { id: otherSpaceId } = otherSpace.body as { id: string };
    const draft = {
      recipient: '',
      subject: '',
      body: '',
      spaceId: null,
      folder: 'drafts',
    };
    await client.post('/emails').set('Cookie', first).send(draft).expect(403);
    await client
      .post('/emails')
      .set(firstHeaders)
      .send({ ...draft, ownerId: owner.id })
      .expect(400);
    await client
      .post('/emails')
      .set(firstHeaders)
      .send({ ...draft, folder: 'sent' })
      .expect(400);
    await client
      .post('/emails')
      .set(firstHeaders)
      .send({ ...draft, spaceId: otherSpaceId })
      .expect(404);
    const saved = await client
      .post('/emails')
      .set(firstHeaders)
      .send(draft)
      .expect(201);
    const { id: draftId } = saved.body as { id: string };
    const draftPath = `/emails/${draftId}`;
    const sent = {
      recipient: emails[3],
      subject: 'Subject',
      body: 'First\n\nSecond',
      spaceId,
      folder: 'sent',
    };

    await client.get(draftPath).set(secondHeaders).expect(404);
    await client.get('/emails/unknown').set(secondHeaders).expect(404);
    await client
      .patch(`${draftPath}/draft`)
      .set(secondHeaders)
      .send(sent)
      .expect(404);
    await client
      .post(`${draftPath}/replies`)
      .set(secondHeaders)
      .send({ body: 'Reply' })
      .expect(404);
    await client.delete(draftPath).set(secondHeaders).expect(404);
    await client
      .patch(`${draftPath}/space`)
      .set(firstHeaders)
      .send({ spaceId: otherSpaceId })
      .expect(404);
    await client
      .patch(`${draftPath}/space`)
      .set(firstHeaders)
      .send({ spaceId: randomUUID() })
      .expect(404);
    await client.delete(draftPath).set(firstHeaders).expect(409);

    const sends = await Promise.all([
      client.patch(`${draftPath}/draft`).set(firstHeaders).send(sent),
      client.patch(`${draftPath}/draft`).set(firstHeaders).send(sent),
    ]);
    expect(sends.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(
      sends.find((response) => response.status === 200)?.body,
    ).toMatchObject({
      id: draftId,
      folder: 'sent',
      body: ['First', 'Second'],
      recipient: emails[3],
      sender: { email: emails[2] },
      space: { id: spaceId },
    });
    await client.get('/emails').set(secondHeaders).expect(200, []);

    const original = await app.get(PrismaService).client.email.create({
      data: {
        ownerId: owner.id,
        folder: 'inbox',
        spaceId,
        senderName: 'Test Sender',
        senderEmail: 'sender@example.test',
        senderInitials: 'TS',
        recipient: owner.email,
        subject: 'Original',
        preview: 'Inbox body',
        body: ['Inbox body'],
      },
    });
    const path = `/emails/${original.id}`;
    await client.patch(`${path}/read`).set(secondHeaders).expect(404);
    await client
      .patch(`${path}/read`)
      .set(firstHeaders)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ isRead: true });
      });
    const reply = await client
      .post(`${path}/replies`)
      .set(firstHeaders)
      .send({ body: 'Answer' })
      .expect(201);
    expect(reply.body).toMatchObject({
      inReplyToId: original.id,
      space: { id: spaceId },
      recipient: original.senderEmail,
      folder: 'sent',
    });
    await client
      .patch(`${path}/space`)
      .set(firstHeaders)
      .send({ spaceId: null })
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ space: null });
      });
    await client
      .patch(`${path}/folder`)
      .set(firstHeaders)
      .send({ folder: 'snoozed' })
      .expect(200);
    await client
      .patch(`${path}/folder`)
      .set(firstHeaders)
      .send({ folder: 'archive' })
      .expect(200);
    await client
      .patch(`${path}/trash`)
      .set(firstHeaders)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          folder: 'trash',
          previousFolder: 'archive',
        });
      });
    await client
      .patch(`${path}/restore`)
      .set(firstHeaders)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ folder: 'archive', previousFolder: null });
      });
    await client.patch(`${path}/trash`).set(firstHeaders).expect(200);
    await client.delete(path).set(firstHeaders).expect(204);
    await client.get(path).set(firstHeaders).expect(404);
    const { id: replyId } = reply.body as { id: string };
    await client
      .get(`/emails/${replyId}`)
      .set(firstHeaders)
      .expect(200, reply.body);
    await client.get('/emails').set(secondHeaders).expect(200, []);
  });
});
