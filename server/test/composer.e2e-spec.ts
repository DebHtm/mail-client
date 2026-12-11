import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { strFromU8, unzipSync } from 'fflate';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/config/configure-app';
import { PrismaService } from '../src/database/prisma.service';

const databaseUrl = process.env.SPACES_TEST_DATABASE_URL;
const describeWithDatabase = databaseUrl ? describe : describe.skip;

interface ComposerMail {
  id: string;
  folder: string;
  scheduledAt: string | null;
  scheduleFailed: boolean;
  attachments: { id: string; name: string; size: number }[];
}

describeWithDatabase('Composer tools (e2e)', () => {
  const origin = 'http://localhost:4200';
  const password = 'a composer test passphrase';
  const domain = `${randomUUID()}.example.test`;
  const sender = `sender@${domain}`;
  const recipient = `recipient@${domain}`;
  const departed = `departed@${domain}`;
  const secondSender = `second-sender@${domain}`;
  const retrySender = `retry-sender@${domain}`;
  const retryRecipient = `retry-recipient@${domain}`;
  const links = [{ start: 5, end: 10, url: 'https://example.test/guide' }];
  const message = {
    recipient,
    subject: 'Read this later',
    body: 'Read guide',
    spaceId: null,
    links,
  };
  let app: INestApplication<App>;

  async function start() {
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
  }

  function client() {
    return request(app.getHttpServer());
  }

  function prisma() {
    return app.get(PrismaService).client;
  }

  async function login(email: string) {
    await client().post('/auth/register').send({ email, password }).expect(201);
    const login = await client()
      .post('/auth/login')
      .set('Origin', origin)
      .send({ email, password })
      .expect(200);
    const setCookie = login.headers['set-cookie'];
    const cookie = Array.isArray(setCookie) ? setCookie[0] : setCookie;
    if (!cookie) throw new Error('Login did not return a session cookie');
    return { Cookie: cookie.split(';')[0], Origin: origin };
  }

  async function afterDelivery<T>(
    read: () => Promise<T | undefined>,
  ): Promise<T> {
    for (let attempt = 0; attempt < 40; attempt++) {
      const value = await read();
      if (value !== undefined) return value;
      await delay(150);
    }
    throw new Error('Scheduled delivery did not finish in time');
  }

  beforeAll(start);
  afterAll(async () => {
    if (!app) return;
    try {
      await prisma().user.deleteMany({
        where: {
          email: {
            in: [
              sender,
              recipient,
              departed,
              secondSender,
              retrySender,
              retryRecipient,
            ],
          },
        },
      });
    } finally {
      await app.close();
    }
  });

  it('keeps links and files in a draft and delivers once after restarting the server', async () => {
    const [first, second] = await Promise.all([
      login(sender),
      login(recipient),
    ]);
    const created = await client()
      .post('/emails')
      .set(first)
      .field('message', JSON.stringify({ ...message, folder: 'drafts' }))
      .attach('files', Buffer.from('report'), 'отчёт.txt')
      .attach('files', Buffer.from('discard'), 'discard.txt')
      .expect(201);
    const draft = created.body as ComposerMail;
    const [report] = draft.attachments;
    expect(draft.attachments.map(({ name }) => name)).toEqual([
      'отчёт.txt',
      'discard.txt',
    ]);
    await client().get(`/emails/${draft.id}`).set(first).expect(200, draft);
    await client()
      .get(`/emails/${draft.id}/attachments/${report.id}`)
      .set(second)
      .expect(404);
    await client().get(`/emails/${draft.id}/attachments`).expect(401);
    await client()
      .get(`/emails/${draft.id}/attachments`)
      .set(second)
      .expect(404);
    const archive = await client()
      .get(`/emails/${draft.id}/attachments`)
      .set(first)
      .responseType('blob')
      .expect('Content-Type', 'application/zip')
      .expect('Content-Disposition', 'attachment; filename="attachments.zip"')
      .expect(200);
    const files = unzipSync(archive.body as Buffer);
    expect(Object.keys(files)).toEqual(['отчёт.txt', 'discard.txt']);
    expect(Object.values(files).map((file) => strFromU8(file))).toEqual([
      'report',
      'discard',
    ]);
    const due = new Date(Date.now() + 60_000).toISOString();
    await client()
      .patch(`/emails/${draft.id}/draft`)
      .set(first)
      .field(
        'message',
        JSON.stringify({
          ...message,
          folder: 'sent',
          scheduledAt: due,
          attachmentIds: [report.id],
        }),
      )
      .attach('files', Buffer.from('notes'), 'notes.txt')
      .expect(200)
      .expect((response) => {
        expect(response.body).toMatchObject({
          id: draft.id,
          folder: 'sent',
          scheduledAt: due,
          attachments: [{ name: 'отчёт.txt' }, { name: 'notes.txt' }],
          links,
        });
      });
    await client().get('/emails').set(second).expect(200, []);
    const earlier = new Date(Date.now() + 1_500).toISOString();
    await client()
      .patch(`/emails/${draft.id}/schedule`)
      .set(first)
      .send({ scheduledAt: earlier })
      .expect(200);
    await app.close();
    await delay(Math.max(0, Date.parse(earlier) - Date.now() + 50));
    await start();

    await afterDelivery(async () => {
      const result = await client()
        .get(`/emails/${draft.id}`)
        .set(first)
        .expect(200);
      return (result.body as ComposerMail).scheduledAt === null
        ? true
        : undefined;
    });
    const inbox = await client().get('/emails').set(second).expect(200);
    expect(inbox.body).toMatchObject([
      {
        folder: 'inbox',
        isRead: false,
        scheduledAt: null,
        links,
        attachments: [{ name: 'отчёт.txt' }, { name: 'notes.txt' }],
      },
    ]);
    const [delivered] = inbox.body as ComposerMail[];
    const downloaded = await client()
      .get(`/emails/${delivered.id}/attachments/${delivered.attachments[0].id}`)
      .set(second)
      .expect('Content-Type', 'application/octet-stream')
      .expect('Content-Disposition', /^attachment;/)
      .expect(200);
    expect(downloaded.body).toEqual(Buffer.from('report'));
  }, 15_000);

  it('retries a rolled-back scheduled delivery without changing its planned time', async () => {
    const [first, second] = await Promise.all([
      login(retrySender),
      login(retryRecipient),
    ]);
    const profile = await client().get('/auth/me').set(second).expect(200);
    const { id: ownerId } = profile.body as { id: string };
    const scheduledAt = new Date(Date.now() + 60_000).toISOString();
    const scheduled = await client()
      .post('/emails')
      .set(first)
      .send({
        ...message,
        recipient: retryRecipient,
        folder: 'sent',
        scheduledAt,
      })
      .expect(201);
    const { id } = scheduled.body as ComposerMail;
    const constraint = `reject_scheduled_${randomUUID().replace(/-/g, '')}`;
    await prisma().$executeRawUnsafe(
      `ALTER TABLE emails ADD CONSTRAINT ${constraint}
       CHECK (owner_id <> '${ownerId}' OR folder <> 'inbox') NOT VALID`,
    );
    try {
      await prisma().email.update({
        where: { id },
        data: { nextAttemptAt: new Date(0) },
      });
      await afterDelivery(async () => {
        const { nextAttemptAt } = await prisma().email.findUniqueOrThrow({
          where: { id },
        });
        return nextAttemptAt && nextAttemptAt.getTime() > Date.now()
          ? true
          : undefined;
      });
      await client().get('/emails').set(second).expect(200, []);
      await client()
        .get(`/emails/${id}`)
        .set(first)
        .expect(200)
        .expect((result) => {
          expect(result.body).toMatchObject({
            folder: 'sent',
            scheduledAt,
            scheduleFailed: false,
          });
        });
    } finally {
      await prisma().$executeRawUnsafe(
        `ALTER TABLE emails DROP CONSTRAINT ${constraint}`,
      );
    }

    await prisma().email.update({
      where: { id },
      data: { nextAttemptAt: new Date(0) },
    });
    const delivered = await afterDelivery(async () => {
      const inbox = await client().get('/emails').set(second).expect(200);
      const mails = inbox.body as ComposerMail[];
      return mails.length ? mails : undefined;
    });
    expect(delivered).toMatchObject([
      { folder: 'inbox', scheduledAt: null, links },
    ]);
  }, 15_000);

  it('validates composer inputs and returns cancelled or undeliverable mail to drafts', async () => {
    const [headers] = await Promise.all([login(secondSender), login(departed)]);
    await client()
      .post('/emails')
      .set(headers)
      .send({
        ...message,
        folder: 'sent',
        links: [{ start: 0, end: 4, url: 'javascript:alert(1)' }],
      })
      .expect(400);
    await client()
      .post('/emails')
      .set(headers)
      .send({
        ...message,
        folder: 'sent',
        scheduledAt: new Date(0).toISOString(),
      })
      .expect(400);
    const upload = client()
      .post('/emails')
      .set(headers)
      .field('message', JSON.stringify({ ...message, folder: 'drafts' }));
    for (let index = 0; index < 3; index++) {
      upload.attach('files', Buffer.alloc(9_000_000), `big-${index}.bin`);
    }
    await upload.expect(400);

    const scheduledAt = new Date(Date.now() + 60_000).toISOString();
    const scheduled = await client()
      .post('/emails')
      .set(headers)
      .send({ ...message, recipient: departed, folder: 'sent', scheduledAt })
      .expect(201);
    const { id } = scheduled.body as ComposerMail;
    await client()
      .delete(`/emails/${id}/schedule`)
      .set(headers)
      .expect(200)
      .expect((response) => {
        expect(response.body).toMatchObject({
          id,
          folder: 'drafts',
          scheduledAt: null,
          links,
        });
      });

    const failing = await client()
      .patch(`/emails/${id}/draft`)
      .set(headers)
      .send({ ...message, recipient: departed, folder: 'sent', scheduledAt })
      .expect(200);
    expect(failing.body).toMatchObject({
      id,
      scheduledAt,
      scheduleFailed: false,
    });
    await prisma().user.delete({ where: { email: departed } });
    await prisma().email.update({
      where: { id },
      data: { nextAttemptAt: new Date(0) },
    });
    await afterDelivery(async () => {
      const result = await client()
        .get(`/emails/${id}`)
        .set(headers)
        .expect(200);
      return (result.body as ComposerMail).scheduleFailed
        ? (result.body as ComposerMail)
        : undefined;
    });
    await client()
      .get(`/emails/${id}`)
      .set(headers)
      .expect(200)
      .expect((response) => {
        expect(response.body).toMatchObject({
          id,
          folder: 'sent',
          scheduledAt,
          scheduleFailed: true,
        });
      });
    await client()
      .delete(`/emails/${id}/schedule`)
      .set(headers)
      .expect(200)
      .expect((response) => {
        expect(response.body).toMatchObject({
          id,
          folder: 'drafts',
          scheduledAt: null,
          scheduleFailed: false,
        });
      });
  }, 15_000);
});
