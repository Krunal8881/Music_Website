# Sound Stage

Sound Stage is an indie music collaboration platform for sharing demos and finding musicians to work with.

## Features

- JWT-backed registration, login, and logout with bcrypt password hashes and HttpOnly cookies.
- Editable musician profiles with skills, genres, location, and public demos.
- Artist-organized local profile photo and MP3/WAV uploads; replacing a profile photo removes the previous local file.
- A private “My demos” library for artists to listen to, edit, and delete their uploads, alongside public browser playback and genre filtering.
- Paginated collaborator and project discovery, project invitations, and membership management.
- Demo comments and authenticated one-to-one Socket.io messaging with persisted history.
- Administrator dashboard for account moderation and removal of demos, projects, and comments.

## Project structure

```text
client/                 React, Vite, Tailwind CSS, React Router, Axios
  src/
    components/         Shared interface components
    context/            Authentication state
    pages/              Route-level screens
    services/           API clients
    utils/              Shared frontend values
    App.jsx
    index.css
    main.jsx
server/                 Express REST API
  src/
    config/             Application configuration
    controllers/        Request handlers
    middleware/         Express middleware
    models/             Mongoose models
    routes/             REST endpoints
    scripts/            One-time data migrations
    socket/             Authenticated Socket.io events
    utils/              Shared server utilities
    app.js
    server.js
  uploads/
    artists/
      <artistId>/
        profile/         Profile photos
        songs/           Demo audio
plan.md                 Implementation plan
```

## Requirements

- Node.js 22 LTS or 24 LTS
- npm
- A MongoDB connection string
- Upload storage permissions for the server process

## Setup

1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a private `JWT_SECRET` of at least 32 characters. The server stores uploaded photos and songs locally under `server/uploads/artists/<artistId>/`. For example, generate a secret with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

2. Copy `client/.env.example` to `client/.env` if the API URL differs from its local default.

3. Install dependencies from the project root:

   ```bash
   npm install
   npm install --prefix client
   npm install --prefix server
   ```

4. To move existing artist media from `server/assets/artists` into `server/uploads/artists`, run this once from the project root. The command stops rather than overwriting any destination file:

   ```bash
   npm run uploads:migrate --prefix server
   ```

   Existing media URLs continue to work after migration. New uploads use `/uploads` URLs.

5. Add sample musicians, demos, comments, projects, an invite, and a conversation:

   ```bash
   npm run seed --prefix server
   ```

   The command is safe to rerun and does not clear the database. It refreshes the sample profiles and resets their passwords. Sign in with `maya@example.com` and password `SoundStage123!`. Sample demo audio is streamed from SoundHelix and requires an internet connection. Keep these sample accounts for local development; do not use them in production.

6. Start the client and API together:

   ```bash
   npm run dev
   ```

7. To enable the admin dashboard, register an account first, then promote it from the project root:

   ```bash
   npm run admin:promote --prefix server -- your-email@example.com
   ```

   Refresh the app or sign in again. The account will have an **Admin** link to `/admin`. The command only promotes existing accounts; never promote an account you do not control. If you seeded sample data, you can promote `maya@example.com`.

The Vite client runs at `http://localhost:5173`, and the API runs at `http://localhost:5000`. Check `http://localhost:5000/api/health` for the API health response.

## Access from another device on your local network

The development client and API bind to all network interfaces. To open the app from a phone or another computer on the same Wi-Fi:

1. On the development computer, run `ipconfig` and note its private IPv4 address (for example, `192.168.1.25`).
2. Add that address to `CLIENT_URL` in `server/.env`, alongside localhost:

   ```env
   CLIENT_URL=http://localhost:5173,http://192.168.1.25:5173
   ```

   Replace the example address with the computer's actual IPv4 address, then restart the app.
3. On the other device, visit `http://192.168.1.25:5173`. The client will connect to the API on the same computer automatically.
4. If Windows Firewall prompts you, allow Node.js on private networks only.

This is for trusted local development. Do not configure router port forwarding or expose the development servers to the public internet.

Authentication uses an HttpOnly JWT cookie. The API provides `POST /api/auth/register`, `POST /api/auth/login`, protected `POST /api/auth/logout`, and protected `GET /api/auth/me` endpoints.

Demo endpoints are `GET /api/demos` (with optional `genre`, `page`, and `limit` query parameters), protected `GET /api/demos/mine`, `GET /api/demos/:demoId`, protected `POST /api/demos`, `PATCH /api/demos/:demoId`, and `DELETE /api/demos/:demoId`. Upload requests use multipart field `audio`; only real MP3/WAV files up to 20 MB are accepted. New audio files are saved locally under `server/uploads/artists/<artistId>/songs/`.

Comments use paginated `GET /api/demos/:demoId/comments`, protected `POST /api/demos/:demoId/comments`, and author-only `DELETE /api/demos/:demoId/comments/:commentId`.

Musician endpoints include `GET /api/users/search` (filters: `q`, `role`, `genre`, `location`, `page`, and `limit`), `GET /api/users/:userId`, and protected `GET/PATCH /api/users/me`. The profile editor only accepts public profile fields; email and password cannot be changed through it.

Project endpoints include paginated `GET /api/projects`, protected `GET /api/projects/mine`, `GET /api/projects/:projectId`, protected `POST /api/projects`, owner-only `PATCH /api/projects/:projectId`, owner-only `POST /api/projects/:projectId/invites`, protected `GET /api/projects/invites?scope=received|sent`, and protected `PATCH /api/projects/invites/:inviteId`. Accepting an invite adds the recipient to the project members.

Private messaging uses protected `GET/POST /api/messages/conversations` and `GET /api/messages/conversations/:conversationId/messages`. Socket.io authenticates each connection from the HttpOnly JWT cookie, checks conversation membership before sending, persists each message, and delivers it to the two participants. Logging out disconnects that user's active sockets.

Admin endpoints under `/api/admin` require an authenticated administrator: `GET /users`, `PATCH /users/:userId/status`, `GET/DELETE /demos`, `GET/DELETE /projects`, and `GET/DELETE /comments`. Suspended accounts cannot sign in or use authenticated features, are hidden from public discovery, and have active messaging sockets disconnected. Administrators can suspend or reactivate regular accounts, but cannot suspend administrator accounts or themselves. Deleting a demo also deletes its comments and associated Cloudinary audio; deleting a project also deletes its invitations.

## Available root commands

- `npm run dev` — start client and server in development mode.
- `npm run build` — build the client for production.
- `npm start` — start the API server.
- `npm run admin:promote --prefix server -- email@example.com` — promote an existing account to administrator.


## user ID and Password:

Admin


ID: admin@test.com

Password: Admin@123

Users


ID: krunalpandya881@gmail.com

Password: 87654321

ID: alex@example.com

Password: 12345678

ID: krunalpandya@gmail.com

Password: 123456789

## Run Seeder Command:

```bash
npm run seed --prefix server
```

