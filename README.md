<div align="center">

# Mail Client

**A full-stack webmail demo with scheduled delivery, attachments, and personal spaces.**

[Open the live demo](https://mail-client-demo.onrender.com/) · [Run locally](#run-locally) · [Deploy your own instance](#deployment)

</div>

## Try it in two minutes

Open the [demo sign-in page](https://mail-client-demo.onrender.com/login) and use either shared account. You can try the demo without registering.

| Account | Email | Password |
| --- | --- | --- |
| Test A | `testa@mail.com` | `123456789012345` |
| Test B | `testb@mail.com` | `123456789012345` |

To try delivery, sign in as Test A and send a message to Test B. Open a private window or a separate browser profile, sign in as Test B, and check its Inbox. You can reply from there.

These are public, shared mailboxes. Use sample messages and attachments.

Delivery takes place between accounts in this app. External SMTP delivery and password reset are currently unavailable. The free hosting instance may take a moment to wake up after inactivity.

## Features

| Area      | What you can do                                                                           |
| --------- | ----------------------------------------------------------------------------------------- |
| Mailbox   | Search the current folder, read and reply to messages, and move messages between folders. |
| Composer  | Save drafts, add links, attach files, and schedule delivery.                              |
| Spaces    | Group messages by project, school, or personal interest independently of folders.         |
| Accounts  | Create an account and sign in with a cookie-backed session.                               |
| Languages | Use English by default or switch to Ukrainian from the sign-in screen or mailbox.         |

## Architecture

```mermaid
flowchart LR
    Browser["Angular 21<br/>Signals · Reactive Forms · SCSS"]
    API["NestJS<br/>Accounts · Sessions · Mailboxes"]
    DB[("PostgreSQL")]
    Browser -->|"HTTP + session cookie"| API
    API -->|"Prisma"| DB
```

The production NestJS service serves the Angular build and exposes the API under `/api`. Render hosts the service and Neon hosts the demo database.

## Run locally

You need Node.js 20.19+ or 22.12+, npm, and a running PostgreSQL instance. Create an empty database, copy [server/.env.example](server/.env.example) to `server/.env`, and set `DATABASE_URL` to your PostgreSQL connection string.

Start the API from the repository root:

```sh
cd server
npm ci
npm run db:generate
npm run db:migrate
npm run start:dev
```

In a second terminal, start Angular from the repository root:

```sh
npm ci
npm start
```

Open [localhost:4200](http://localhost:4200). The API runs on port 3001, with a health check at [localhost:3001/health](http://localhost:3001/health).

### Checks

```sh
npm run build
npm test -- --watch=false
npm --prefix server run build
npm --prefix server test -- --runInBand
```

## Deployment

The [Render Blueprint](render.yaml) builds both apps and applies Prisma migrations before starting the service. Supply a PostgreSQL connection string as the private `DATABASE_URL` environment variable in Render.

[Deploy to Render](https://render.com/deploy?repo=https://github.com/DebHtm/mail-client)
