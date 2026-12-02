# MarketStock

MarketStock is an Express inventory API backed by SQLite. The app uses the
routes, controllers, services, and repositories layers under `src/`.

## Requirements

- Node.js 22.13 or later (for built-in `node:sqlite` and env-file support)
- npm

## First run

1. Install packages:

   ```sh
   npm install
   ```

2. If `.env` does not exist, copy `.env.example` to `.env`. On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

   If `.env` already exists, add any missing settings from `.env.example`
   without overwriting existing values. `SESSION_SECRET` is a placeholder; if
   it is exposed, change it.

3. Create the local database and demo records:

   ```sh
   npm run seed
   ```

   Seeding is safe to repeat and does not overwrite existing demo users or
   products. Demo login credentials:

   - Owner: phone `670000000`, password `demo-owner`
   - Staff: phone `670000001`, password `demo-staff`

   Passwords are stored as scrypt hashes.

4. Start the server and open <http://localhost:3000>:

   ```sh
   npm run dev
   ```

The database defaults to `data/marketstock.db`. Set `DB_FILE` in `.env` to
change its location. The seed command and server use the same setting.

## API requests

Open `requests/products .http` with the VS Code REST Client extension. Send the
login request, copy `accessToken` from its response into `@token`, then send the
protected product requests. Owner login is required for product creation and
updates; product listing is public.

## Checks

```sh
npm test
npm run lint
npm run format
```
