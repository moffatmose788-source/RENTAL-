# DirectRent Kenya — Phase 2 — Setup

Firebase project already wired in: **rental-everywhere**
(config values below came straight from your Project settings page.)

## Folder layout (this is what was broken before — files are now in the
folders their own `import` statements expect)

```
directrent-kenya-phase2/
  server/                 Express API
    src/
      index.js
      firebase-admin.js
      routes/
      controllers/
      services/
      middleware/
      utils/
    firebase/firestore.rules
    secrets/               <- put serviceAccountKey.json here (gitignored)
    .env
  apps/web/                React (Vite) frontend
    src/
      main.jsx, App.jsx
      lib/ (firebase.js, apiClient.js)
      context/AuthContext.jsx
      components/ (auth/, profile/, admin/, ProtectedRoute.jsx)
    .env
```

## 1. Get a service account key (backend only — do this once)

Firebase Console → gear icon → **Project settings** → **Service accounts** tab
→ **Generate new private key**. Save the downloaded file as:

```
server/secrets/serviceAccountKey.json
```

## 2. Enable Auth + Firestore (if not already)

Firebase Console → **Authentication** → Sign-in method → enable **Email/Password**
and **Phone**.
Firebase Console → **Firestore Database** → create database (production mode).

## 3. Fill in one value in server/.env

Everything else is already filled in for you. Only this line needs your info:

```
BOOTSTRAP_SUPER_ADMIN_EMAIL=you@example.com
```

Set it to the email you'll sign up with — that account becomes the first admin.

## 4. Run it — open two terminals in VS Code

**Terminal 1 — backend**
```bash
cd server
npm install
npm run dev
```
Should print: `DirectRent API listening on :4000`

**Terminal 2 — frontend**
```bash
cd apps/web
npm install
npm run dev
```
Opens on `http://localhost:5173`

## 5. Deploy Firestore rules (needs Firebase CLI)

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules --project rental-everywhere
```
(If it asks to init, point it at `server/firebase/firestore.rules`.)

## 6. Make yourself super admin

1. Go to `http://localhost:5173/signup`, sign up with the email you put in
   `BOOTSTRAP_SUPER_ADMIN_EMAIL`.
2. Open the browser console on that page and run:
   ```js
   await (await import('firebase/auth')).getAuth().currentUser.getIdToken()
   ```
   Copy the printed token.
3. In a terminal:
   ```bash
   curl -X POST http://localhost:4000/api/auth/bootstrap-super-admin \
     -H "Authorization: Bearer PASTE_TOKEN_HERE"
   ```
4. Refresh the web app / log out and back in — you're now `super_admin` and
   `/admin/verifications` is unlocked.

## Notes

- The Firebase **web config** (apiKey, authDomain, etc.) is public-by-design
  client config, already filled into `apps/web/.env`.
- The **service account key** is the actual secret — never commit it
  (already in `server/.gitignore`).
- Full feature walkthrough and manual test checklist: see `PHASE2-README.md`.
