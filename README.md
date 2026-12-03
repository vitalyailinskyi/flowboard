# Flowboard

![CI](https://github.com/vitalyailinskyi/flowboard/actions/workflows/ci.yml/badge.svg)

A full-stack kanban board with real-time collaboration, built as a TypeScript monorepo.

**Live demo:** https://flowboard-xcsy.onrender.com
(free hosting: the first visit after a quiet period takes about a minute to wake the server)

![Flowboard board view](docs/board.png)

## Highlights

- **Secure session design**: short-lived JWT access token (kept only in memory)
  plus a rotating, hashed refresh token in an `httpOnly` cookie, with
  reuse (theft) detection.
- **Role-based board access**: OWNER > ADMIN > MEMBER > VIEWER, checked by one
  middleware; outsiders get `404`, not `403`, so board ids can't be probed.
- **Ordering without renumbering**: lists and cards use fractional-index keys,
  so inserting between two items updates a single row.
- **Optimistic drag and drop**: cards and lists move instantly with one
  request per move; if it fails, the board is reloaded from the server.
- **Real-time collaboration**: changes made by one member appear instantly for
  everyone on the board, with a "who is here" indicator.
- **One validation schema, two apps**: Zod schemas live in a shared package and
  validate the same rules in the browser and on the server.
- **Typed end to end**: strict TypeScript across API, web and shared code.
- **Tested and deployed**: API integration tests against a real PostgreSQL,
  frontend unit tests, GitHub Actions CI on every pull request, and a single
  Docker image deployed to Render.
- **Modern stack**: Node.js, Express 5, PostgreSQL, Prisma 8, Vue 3, Pinia,
  Tailwind CSS 4, with light/dark theme.

## Tech stack

| Layer    | Technologies                                                                                     |
| -------- | ------------------------------------------------------------------------------------------------ |
| Frontend | Vue 3, TypeScript, Vite, Pinia, Vue Router, Tailwind CSS 4, vue-draggable-plus, Socket.IO client |
| Backend  | Node.js, Express 5, Socket.IO, TypeScript, Zod, argon2, jose (JWT)                               |
| Database | PostgreSQL 17 (Docker), Prisma 8 (release candidate)                                             |
| Tooling  | pnpm workspaces, ESLint (flat config), Prettier, Vitest, Supertest                               |
| Deploy   | Docker (multi-stage), GitHub Actions, Render, Neon (PostgreSQL)                                  |

## Project structure

```
flowboard/
├── apps/
│   ├── api/        # Express API: modules (auth, boards, invitations, lists, cards), realtime (Socket.IO), middleware, Prisma contract
│   └── web/        # Vue app: views, Pinia store, API client, router
├── packages/
│   └── shared/     # @app/shared: Zod schemas and types used by api and web
├── .github/workflows/    # CI: format, lint, type check, tests
├── Dockerfile            # production image: API + built web app
├── docker-compose.yaml   # PostgreSQL for development and tests
└── pnpm-workspace.yaml
```

The API follows a simple layering per module: **routes** (URLs and middleware)
→ **controller** (HTTP in/out) → **service** (business logic and database).

## Authentication design

| Token   | What it is                          | Lifetime | Where it lives                                                                     |
| ------- | ----------------------------------- | -------- | ---------------------------------------------------------------------------------- |
| Access  | Signed JWT (HS256), `sub` = user id | 15 min   | JS memory only; sent as `Authorization: Bearer`                                    |
| Refresh | Random 48 bytes, base64url          | 30 days  | `httpOnly` cookie scoped to `/api/auth`; only its SHA-256 hash is stored in the DB |

```mermaid
sequenceDiagram
    participant B as Browser (Vue)
    participant A as API (Express)
    participant D as PostgreSQL

    B->>A: POST /auth/login (email, password)
    A->>D: find user, verify argon2 hash
    A->>D: store SHA-256(refresh token)
    A-->>B: access token (body) + refresh token (httpOnly cookie)

    B->>A: GET /auth/me (Bearer access)
    A-->>B: 401 (access expired)
    B->>A: POST /auth/refresh (cookie sent automatically)
    A->>D: mark old refresh token as revoked, store the new one
    A-->>B: new access token + new refresh cookie
    B->>A: GET /auth/me (retry with new access)
    A-->>B: 200
```

### Security decisions

- **Passwords** are stored only as **argon2** hashes. Login returns the same
  error for an unknown email and a wrong password.
- **Refresh token rotation**: every refresh invalidates the used token and
  issues a new one.
- **Reuse detection**: presenting an already-used refresh token is treated as
  theft, and **all** of the user's refresh tokens are deleted.
- **No refresh token in JavaScript**: the `httpOnly` cookie cannot be read by
  injected scripts (XSS); `sameSite=lax` and `path=/api/auth` limit where it is sent.
- **Refresh tokens are hashed** in the database, so a database leak does not
  expose usable tokens.
- **Concurrent 401s are safe**: the web client serializes refresh calls with a
  mutex, otherwise parallel requests would reuse a rotated token and trigger
  the theft protection.
- **One origin, no CORS**: in development Vite proxies `/api` and `/socket.io`
  to the API; in production Express serves the web build itself.
- **Session restore**: on page load the app calls `/auth/refresh`, so a reload
  keeps the user signed in without storing the access token anywhere.

### API

All API routes are served under `/api` (for example `POST /api/auth/login`);
the tables below omit the prefix.

| Method | Path             | Auth   | Description                                |
| ------ | ---------------- | ------ | ------------------------------------------ |
| POST   | `/auth/register` | –      | Create an account, returns access + cookie |
| POST   | `/auth/login`    | –      | Sign in, returns access + cookie           |
| POST   | `/auth/refresh`  | cookie | Rotate refresh token, returns new access   |
| POST   | `/auth/logout`   | cookie | Delete the refresh token, clear the cookie |
| GET    | `/auth/me`       | Bearer | Current user                               |

Errors are returned as JSON: `{ "message": "...", "details": ... }`. Request
bodies are validated with Zod and rejected with `400` and per-field errors.

## Boards and members

Each board has members with a role. Roles form a hierarchy, and every board
route declares the minimum role it needs.

| Role   | Can                                                                 |
| ------ | ------------------------------------------------------------------- |
| VIEWER | See the board, its lists, cards and members, leave the board        |
| MEMBER | Everything VIEWER can, plus create, edit and delete lists and cards |
| ADMIN  | Rename the board, invite people, manage non-owner members           |
| OWNER  | Everything, including managing owners and deleting the board        |

### Design decisions

- **404 instead of 403 for outsiders**: a non-member cannot tell whether a
  board exists.
- **Atomic board creation**: the board and its OWNER membership are created in
  one transaction.
- **Invitation links** use a random 32-byte token; only its SHA-256 hash is
  stored. A link is reusable for 7 days and cannot grant the OWNER role.
- **A board always keeps an owner**: demoting or removing the last owner
  returns `409`. Member rows are locked (`SELECT ... FOR UPDATE`) inside a
  transaction, so two owners demoting each other at the same moment cannot
  both succeed.
- **One role hierarchy for both apps**: `hasRole()` and the Zod schemas live in
  `@app/shared`. The UI hides actions the user can't perform; the API still
  checks every request.

### API

All routes require `Authorization: Bearer <access token>`.

| Method | Path                          | Min role | Description                              |
| ------ | ----------------------------- | -------- | ---------------------------------------- |
| GET    | `/boards`                     | –        | Boards the user is a member of           |
| POST   | `/boards`                     | –        | Create a board, the caller becomes OWNER |
| GET    | `/boards/:id`                 | VIEWER   | Board with role, lists and cards         |
| PATCH  | `/boards/:id`                 | ADMIN    | Rename                                   |
| DELETE | `/boards/:id`                 | OWNER    | Delete with members and invitations      |
| GET    | `/boards/:id/members`         | VIEWER   | List members                             |
| PATCH  | `/boards/:id/members/:userId` | ADMIN    | Change a member's role                   |
| DELETE | `/boards/:id/members/:userId` | VIEWER   | Remove a member (ADMIN+) or leave (self) |
| POST   | `/boards/:id/invitations`     | ADMIN    | Create an invitation link                |
| POST   | `/invitations/:token/accept`  | –        | Join a board by invitation               |

## Lists and cards

A board has lists, a list has cards. Deleting a board removes its lists, and
deleting a list removes its cards (`ON DELETE CASCADE`).

### Design decisions

- **Fractional positions**: `position` is a string key from
  [fractional-indexing](https://github.com/rocicorp/fractional-indexing)
  (`a0`, `a1`, and `a0V` between them). A new item gets a key between its
  neighbours, so no other rows are updated.
- **Sorted in code, not in SQL**: the database collation (`en_US.utf8`) sorts
  `a0` before `B0` (case-insensitive), but the keys need plain character-code
  order. One shared `byPosition()` comparator sorts on both API and web.
- **One permission check for nested resources**: `requireBoardRole()` accepts a
  resolver that maps `/lists/:id` or `/cards/:id` to its board, so lists and
  cards reuse the board roles and still answer `404` to outsiders.
- **Partial updates**: `PATCH /cards/:id` accepts any subset of fields; an
  omitted field is left unchanged, `null` clears it.
- **Card on its own URL**: `/b/:id/c/:cardId` opens the card in a modal over
  the board, so a card link can be shared and survives a page reload.
- **Optimistic rename**: a list title changes instantly and rolls back if the
  request fails; deletions wait for the server.
- **Due dates** are stored as `timestamptz` (UTC) and shown in the user's
  local time.

### API

| Method | Path                | Min role | Description                           |
| ------ | ------------------- | -------- | ------------------------------------- |
| POST   | `/boards/:id/lists` | MEMBER   | Create a list at the end of the board |
| PATCH  | `/lists/:id`        | MEMBER   | Rename a list                         |
| DELETE | `/lists/:id`        | MEMBER   | Delete a list with its cards          |
| POST   | `/lists/:id/cards`  | MEMBER   | Create a card at the end of the list  |
| GET    | `/cards/:id`        | VIEWER   | Card with description                 |
| PATCH  | `/cards/:id`        | MEMBER   | Update title, description or due date |
| DELETE | `/cards/:id`        | MEMBER   | Delete a card                         |

## Drag and drop

Cards can be dragged within a list and between lists; lists are dragged by
their title. VIEWERs can see the board but cannot drag.

### Design decisions

- **The client picks the position**: only the browser knows the drop
  neighbours, so it sends `generateKeyBetween(above, below)`. A move updates a
  single row, and quick successive moves don't depend on each other.
- **The server still checks**: the target list must be on the same board
  (`404` otherwise), and the key is validated with the same library, so a
  malformed key can't break later inserts (`400`).
- **Optimistic, with a reload on failure**: the store moves the item at once.
  If the request fails, the board is fetched again instead of undoing the
  change by hand, so the screen always ends up matching the database.
- **The drag library doesn't own the data**: vue-draggable-plus (SortableJS)
  only reports "card X was dropped into list Y at index N"; one store action,
  `moveCard()`, does the rest.
- **Keyboard alternative**: dragging needs a mouse or a finger, so the card
  modal has a "Move" control (list and position selects) that calls the same
  store action.
- **Touch and scrolling**: on touch screens dragging starts after a 200 ms
  long press, so a swipe still scrolls the board. Scroll snapping is paused
  while dragging (`:has(.drag-ghost)`), otherwise it blocks auto-scroll.

### API

| Method | Path              | Min role | Description                                          |
| ------ | ----------------- | -------- | ---------------------------------------------------- |
| PATCH  | `/cards/:id/move` | MEMBER   | Move a card: `{ listId, position }`, same board only |
| PATCH  | `/lists/:id/move` | MEMBER   | Move a list: `{ position }`                          |

## Real-time collaboration

Every open board joins a Socket.IO room `board:<id>`. Changes still go through
the REST API; after a successful change the server broadcasts an event to the
room, and other members apply it to their local state.

### Design decisions

- **REST for writes, socket for notifications**: validation, permissions and
  the database stay in one place; the socket only tells others what happened.
- **Typed event contract**: event names and payloads are TypeScript interfaces
  in `@app/shared`, used by both the Socket.IO server and client.
- **Authenticated handshake**: the access token is checked once per connection,
  and joining a room requires board membership (invalid ids are rejected).
- **The author is skipped**: the client sends its socket id in `X-Socket-Id`,
  and the server broadcasts with `except(socketId)`, so an optimistic change is
  not applied twice.
- **Events are placed by position**: a received card or list is inserted by
  its fractional key, so every client ends up with the same order.
- **Recovery after reconnect**: events missed while offline are not replayed;
  after rejoining the room the client reloads the board. A rejected handshake
  (expired token) triggers a token refresh and a new connection.
- **Presence without extra state**: "who is here" is built from the sockets in
  the room (`fetchSockets()`), deduplicated by user, so several tabs count as
  one person. With the Redis adapter this also works across several servers.

### Events

| Direction       | Event                           | Payload                               |
| --------------- | ------------------------------- | ------------------------------------- |
| client → server | `board:join`                    | board id, acknowledged `true`/`false` |
| client → server | `board:leave`                   | board id                              |
| server → client | `card:created` / `card:updated` | card (and list id on create)          |
| server → client | `card:moved`                    | card id, list id, position            |
| server → client | `card:deleted`                  | card id                               |
| server → client | `list:created` / `list:updated` | list                                  |
| server → client | `list:moved`                    | list id, position                     |
| server → client | `list:deleted`                  | list id                               |
| server → client | `presence`                      | board id, users viewing it            |

## Testing

**API integration tests** (Vitest + Supertest) send real HTTP requests to the Express app
and check the responses and the database:

- **Auth**: registration, login, the httpOnly refresh cookie, token rotation, and reuse
  detection: replaying a rotated token revokes every session of the user.
- **Permissions**: a non-member gets 404 (the board's existence is not revealed), a VIEWER
  can read but gets 403 on writes, a MEMBER can create cards.
- **Card moves**: a card can't be moved to a list of another board, even by a user who has
  access to both; an invalid fractional position is rejected.

Design decisions:

- **A separate PostgreSQL** on port 5433 with its data in `tmpfs`: fast, and never touches
  the development database. A guard in the setup file refuses to run against any database
  whose name does not end in `_test`.
- **A clean database for every test**: `TRUNCATE ... RESTART IDENTITY CASCADE` in
  `beforeEach`, so tests are independent and ids are predictable.
- **`app` is separate from `listen`**: Supertest calls the Express app directly, with no
  port and no Socket.IO server.
- **Test data is built in the database**, not through the API, so each test checks one thing.

**Frontend unit tests** (Vitest) cover the logic without the UI: socket event handlers of the
board store, the optimistic card move with its rollback (the API layer is mocked), and due
date conversions between Postgres, `datetime-local` and UTC (with fake timers).

```bash
docker compose up -d db-test   # the test database
cd apps/api && pnpm test:db    # create its tables (again after every container restart)
cd ../.. && pnpm test          # run API and web tests
```

## Deployment

```mermaid
flowchart LR
    B[Browser] -- "HTTPS + WebSocket" --> R["Render: Docker container<br/>Express: /api, /socket.io, Vue build"]
    R -- "SQL over TLS" --> N[(Neon PostgreSQL)]
```

- **One service, one origin**: Express serves the API under `/api`, Socket.IO,
  and the built Vue app; any other path falls back to `index.html` for Vue
  Router, while unknown `/api` routes return a JSON `404`. Cookies and
  WebSockets work without CORS or cross-site cookie settings.
- **Multi-stage Dockerfile**: the build stage installs everything, builds the
  web app and uses `pnpm deploy --prod` to cut out the API with production
  dependencies only. The final image holds just that and the static files.
- **Continuous deployment**: Render rebuilds the image on every push to
  `main` and switches traffic only after `/api/health` answers.
- **Production migrations**: reviewed migration packages are committed to
  `apps/api/migrations` (`prisma migration plan`) and applied with
  `prisma db migrate`, all pending migrations in one transaction.
- **Configuration through environment variables only**: `DATABASE_URL`,
  `JWT_ACCESS_SECRET`, `WEB_ORIGIN` (used in invitation links) and `PORT` (set
  by the host). `NODE_ENV=production` marks the refresh cookie `Secure`.
- **Clean shutdown**: the server handles `SIGTERM`, so a redeploy stops the old
  container at once.

Run the production image locally:

```bash
docker build -t flowboard .
docker run --rm -p 4100:4000 \
  -e DATABASE_URL=postgresql://app:app@host.docker.internal:5432/trello \
  -e JWT_ACCESS_SECRET=<secret> -e WEB_ORIGIN=http://localhost:4100 flowboard
```

## Getting started

**Requirements:** Node.js 24+, pnpm, Docker.

```bash
# 1. Install dependencies
pnpm install

# 2. Start PostgreSQL
docker compose up -d

# 3. Configure the API
cp apps/api/.env.example apps/api/.env
```

Edit `apps/api/.env`:

```env
DATABASE_URL="postgresql://app:app@localhost:5432/trello?schema=public"
JWT_ACCESS_SECRET="<random 64-hex string>"
WEB_ORIGIN="http://localhost:5173"
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

```bash
# 4. Create the database tables (from apps/api)
cd apps/api
pnpm prisma contract emit
pnpm prisma db init
cd ../..

# 5. Run API and web together, then open http://localhost:5173
#    (Vite proxies /api and /socket.io to the API on port 4000)
pnpm dev
```

### Scripts

| Command             | Description                              |
| ------------------- | ---------------------------------------- |
| `pnpm dev`          | Run API and web in parallel              |
| `pnpm lint`         | Lint the whole workspace                 |
| `pnpm format`       | Format the whole workspace with Prettier |
| `pnpm test`         | Run API and web tests                    |
| `pnpm typecheck`    | Type-check API and web                   |
| `pnpm format:check` | Check formatting without changing files  |

After changing `apps/api/src/prisma/contract.prisma`, run from `apps/api`:
`pnpm prisma contract emit`, `pnpm prisma db update` (local database), then
`pnpm prisma migration plan --name <change>` and commit the new migration.

## Roadmap

- [x] Monorepo, tooling, shared validation package
- [x] Authentication with refresh token rotation
- [x] Boards, members and invitations
- [x] Lists and cards
- [x] Drag and drop
- [x] Real-time collaboration
- [x] Tests and CI
- [x] Deployment (Docker, Render, Neon)
- [ ] User profile with avatar upload
