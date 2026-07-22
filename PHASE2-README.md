# Phase 2 — Authentication & User Management

## What's included

**Backend (`server/`)**
- Firebase Admin SDK init (`firebase-admin.js`)
- `verifyFirebaseToken` — verifies the client's Firebase ID token on every protected request; also checks for revocation, so a suspended user is locked out immediately, not just on next login
- `requireRole([...])` / `requireVerified` — role & verification gates
- `POST /api/auth/register` — creates the Firestore `users/{uid}` doc and sets the **custom claims** (`role`, `verified`, `suspended`) that the rest of the system trusts
- `GET /api/auth/session` — returns profile + effective claims, used to bootstrap the frontend on load
- `POST /api/auth/bootstrap-super-admin` — one-time route that only ever grants `super_admin` to the email in `BOOTSTRAP_SUPER_ADMIN_EMAIL`
- `GET/PATCH /api/users/me` — self-service profile
- `POST /api/users/me/verification` — owner submits ID/business/ownership docs for review
- `GET /api/users/verifications`, `POST /api/users/:uid/verification/review`, `POST /api/users/:uid/suspend` — admin moderation

**Frontend (`apps/web/`)**
- `AuthContext` — wraps Firebase Auth state, exposes `signup / login / logout / forgotPassword / resendVerificationEmail`, and keeps the backend profile + claims in sync
- `SignupForm` — role picker (tenant vs property owner), creates the Firebase Auth user, then calls `/auth/register`
- `LoginForm`, `ForgotPasswordForm` — standard email/password flows via the Firebase client SDK directly (no backend round-trip needed for these)
- `VerifyEmailBanner` — nags until `emailVerified` is true
- `PhoneVerification` — links a phone number to the signed-in account via Firebase phone auth (invisible reCAPTCHA + OTP), then syncs the verified number into Firestore
- `ProfileEditForm` — name + notification channel preferences
- `OwnerVerificationForm` — uploads ID/business/ownership docs to Firebase Storage, submits URLs for admin review
- `VerificationQueue` — admin-only screen to approve/reject pending owner verifications
- `ProtectedRoute` — route guard by role

## Why claims, not just Firestore fields, carry the role

A user's `role` and `verified` status live in **Firebase custom claims**, set only by the Express API via the Admin SDK. The client's Firebase ID token carries them automatically, so:
- Firestore Security Rules can check `request.auth.token.role` without an extra read
- The Express API can trust `req.user.role` straight off the verified token
- A user editing their own Firestore document can never grant themselves `verified: true` or `role: super_admin` — those fields are excluded from the self-update whitelist on both the server (`user.service.js`) and in `firestore.rules`

**Important:** after `/auth/register` or any admin verification/suspension action, the affected client must call `user.getIdToken(true)` to force a fresh token — claims don't update on already-issued tokens. `AuthContext` does this automatically after signup; it's also why `PhoneVerification` and `OwnerVerificationForm` call `refreshSession()` after their respective actions.

## One-time setup

1. Create the Firebase project, enable **Authentication** (Email/Password + Phone providers) and **Firestore**.
2. Download a service account key → `server/secrets/serviceAccountKey.json` (gitignore this).
3. Copy `.env.example` → `.env` in both `server/` and `apps/web/`, fill in Firebase config.
4. `cd server && npm install && npm run dev`
5. `cd apps/web && npm create vite@latest . -- --template react` (if not scaffolded yet), install `firebase`, `react-router-dom`, then `npm run dev`.
6. Sign up through the app once using the email set in `BOOTSTRAP_SUPER_ADMIN_EMAIL`, then call `POST /api/auth/bootstrap-super-admin` (e.g. via curl or Postman) with that user's ID token to grant yourself `super_admin`. Refresh the token client-side afterward.
7. Deploy `firebase/firestore.rules` with `firebase deploy --only firestore:rules`.

## Manual test checklist

- [ ] Sign up as tenant → profile created, role claim = `tenant`
- [ ] Sign up as property owner → role claim = `property_owner`
- [ ] Login with wrong password → generic error, no account-existence leak
- [ ] Forgot password → reset email arrives, same UI response whether or not the email exists
- [ ] Verify email banner disappears after clicking the emailed link + reload
- [ ] Link + verify a phone number → OTP flow completes, `phone` updated in Firestore
- [ ] Owner submits verification docs → status becomes `pending`, appears in admin queue
- [ ] Admin approves → owner's `verified` claim flips true after token refresh, badge-eligible
- [ ] Admin rejects with reason → owner sees rejection reason, can resubmit
- [ ] Admin suspends a user → that user's next API call is rejected even with an existing valid-looking token (revocation check)
- [ ] A tenant cannot self-edit `role` or `verified` on their own Firestore doc (test directly against Firestore, not just through the API)

## Next: Phase 3

Property CRUD + upload wizard, search/filter, and the map view — building on `properties/{id}` from the Phase 1 schema and gated by `requireVerified` on publish.
