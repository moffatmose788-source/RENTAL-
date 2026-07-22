# DirectRent Kenya — Phase 1: System Architecture & Data Design

Stack: **React + Vite (frontend) · Node.js + Express (backend API) · Firebase (Auth + Firestore + Storage) · M-Pesa Daraja (payments)**

---

## 1. High-Level Architecture

```mermaid
flowchart LR
    subgraph Client["Client Apps"]
        WEB["React + Vite Web App\n(Tenant / Owner / Admin UIs)"]
        MOBILE["Flutter App (Phase 5)"]
    end

    subgraph API["Node.js / Express API"]
        AUTH["Auth Middleware\n(Firebase ID token verify)"]
        PROP["Property Service"]
        BOOK["Booking Service"]
        CHAT["Chat Service"]
        PAY["Payments Service\n(M-Pesa Daraja)"]
        NOTIF["Notification Service\n(SMS / Email / WhatsApp / Push)"]
        FRAUD["Anti-Fraud Service\n(image hash, dup detection)"]
        ADMIN["Admin Service"]
    end

    subgraph Firebase["Firebase"]
        FAUTH["Firebase Auth"]
        FS["Firestore"]
        FST["Cloud Storage\n(images/video/docs)"]
        FCM["Cloud Messaging"]
    end

    subgraph External["External Services"]
        MPESA["M-Pesa Daraja API"]
        SMS["Africa's Talking / Twilio (SMS)"]
        WA["WhatsApp Business API"]
        MAIL["SendGrid / Nodemailer"]
        MAPS["Google Maps API"]
    end

    WEB -->|Firebase SDK: login, realtime chat/listings| FAUTH
    WEB -->|Firebase SDK: realtime reads| FS
    WEB -->|REST, Bearer ID token| API
    MOBILE -->|REST| API

    AUTH --> FAUTH
    PROP --> FS
    PROP --> FST
    BOOK --> FS
    CHAT --> FS
    ADMIN --> FS
    FRAUD --> FS

    PAY --> MPESA
    NOTIF --> SMS
    NOTIF --> WA
    NOTIF --> MAIL
    NOTIF --> FCM
    WEB --> MAPS
```

**Why this split:** Firebase Auth + Firestore handle identity and real-time data (chat, live listing updates, notifications) directly from the client for speed. The Express API is the trust boundary for anything that must be server-validated or hits a secret: M-Pesa STK push/callbacks, owner verification approval, anti-fraud scans, admin actions, and SMS/WhatsApp dispatch. The client never talks to M-Pesa, Africa's Talking, or WhatsApp directly.

---

## 2. Auth & Roles

- Firebase Auth for identity (email/password + phone OTP for tenants and owners).
- **Custom claims** on the Firebase user token carry the role: `super_admin | property_owner | tenant | property_manager`, plus `verified: boolean`. Set server-side only (Express, via Firebase Admin SDK) — never trust a client-supplied role.
- Express middleware verifies the Firebase ID token on every request (`Authorization: Bearer <idToken>`), reads `role`/`verified` from the decoded token, and enforces route-level permission checks.
- Firestore Security Rules mirror the same role checks for the direct client reads/writes (see §5), so the two layers agree even if a request skips the API.

---

## 3. Firestore Data Model (Phase 1 collections)

Firestore is NoSQL/document-based — schema below is **collections + document shape**, not tables. Deliberately denormalized where reads are hot (e.g. property documents embed `ownerName`/`ownerVerified` so listing cards don't need a join read).

```mermaid
erDiagram
    USERS ||--o{ PROPERTIES : owns
    USERS ||--o{ BOOKINGS : requests
    USERS ||--o{ REVIEWS : writes
    USERS ||--o{ REPORTS : files
    USERS ||--o{ TRANSACTIONS : pays
    PROPERTIES ||--o{ BOOKINGS : "booked for"
    PROPERTIES ||--o{ REVIEWS : "reviewed on"
    PROPERTIES ||--o{ REPORTS : "reported on"
    PROPERTIES }o--|| LOCATIONS : "located in"
    USERS ||--o{ CHATS : participates
    CHATS ||--o{ MESSAGES : contains
    USERS ||--o{ SUBSCRIPTIONS : holds
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ AUDIT_LOGS : "acted in (admin)"
```

### `users/{uid}`
```
uid, role: "super_admin"|"property_owner"|"tenant"|"property_manager"
fullName, email, phone, photoURL
verified: bool, verifiedAt, verificationStatus: "unverified"|"pending"|"verified"|"rejected"
verificationDocs: { idDocUrl, passportUrl, businessCertUrl, ownershipDocUrl, utilityBillUrl }
suspended: bool, suspendedReason
createdAt, updatedAt
notificationPrefs: { email, sms, whatsapp, push }
fcmTokens: [string]
```

### `properties/{propertyId}`
```
ownerId, ownerName, ownerVerified          // denormalized for card display
title, description, category: enum(apartment|bedsitter|single_room|1br|2br|3br|
                                    maisonette|townhouse|villa|mansion|airbnb|
                                    commercial_office|warehouse|shop|land|
                                    mortgage|house_for_sale)
location: { county, town, estate, street, geo: { lat, lng } }
pricing: { rent, deposit, serviceCharge, negotiable: bool }
amenities: [string]                        // water, electricity, parking, wifi, ...
media: { images: [url], videos: [url], tour360Url, floorPlanUrls: [url], leaseDocUrls: [url] }
availability: "available"|"occupied"|"reserved"|"coming_soon"
status: "draft"|"pending_approval"|"published"|"rejected"|"expired"
featured: bool, featuredUntil
premium: bool
views: number, clicks: number
imageHashes: [string]                      // perceptual hashes, for dup detection
rejectionReason
createdAt, updatedAt, expiresAt
```
Subcollection `properties/{id}/viewLogs/{logId}` — append-only, used for analytics + fraud (rapid duplicate posting).

### `bookings/{bookingId}`
```
propertyId, ownerId, tenantId
date, time, status: "pending"|"accepted"|"rejected"|"rescheduled"|"completed"
rescheduleHistory: [{ date, time, by }]
reminderSentAt
createdAt
```

### `chats/{chatId}`  (chatId = sorted `${ownerId}_${tenantId}_${propertyId}`)
```
participants: [uid, uid], propertyId
lastMessage, lastMessageAt
```
Subcollection `chats/{chatId}/messages/{messageId}`
```
senderId, text, imageUrl, docUrl, readBy: [uid], createdAt
```
Typing/online status kept in Firestore doc `presence/{uid}` (or Realtime Database if latency matters more than Firestore's), not in the chat doc, to avoid write amplification.

### `reviews/{reviewId}`
```
propertyId, tenantId, ownerId
ratings: { water, security, internet, noise, cleanliness }  // 1-5 each
comment, ownerReply
createdAt
```

### `reports/{reportId}`
```
targetType: "property"|"user"
targetId, reportedBy, reason, status: "open"|"reviewed"|"actioned"|"dismissed"
createdAt
```

### `transactions/{transactionId}`
```
userId, type: "featured_listing"|"premium_subscription"|"deposit"
amount, method: "mpesa"|"card"|"bank"
mpesaCheckoutRequestId, mpesaReceiptNumber, status: "pending"|"success"|"failed"
createdAt
```

### `subscriptions/{subscriptionId}`
```
ownerId, plan: "free"|"featured"|"premium", startedAt, expiresAt, autoRenew
```

### `locations/counties/{countyId}` → subcollection `towns/{townId}` → subcollection `estates/{estateId}`
Admin-managed reference data used to populate cascading dropdowns in search/upload forms.

### `notifications/{notificationId}`
```
userId, type, title, body, read: bool, createdAt
```

### `auditLogs/{logId}`
```
adminId, action, targetType, targetId, metadata, createdAt
```

---

## 4. Anti-Fraud (Phase 1 groundwork)

- **Duplicate image detection:** compute a perceptual hash (pHash) for every uploaded image server-side on upload; store in `properties.imageHashes`; on new-listing submit, compare against existing hashes within a Hamming-distance threshold before publishing.
- **Duplicate phone/property detection:** normalize phone numbers to E.164 and index; flag if the same phone or near-identical `title+location` combination appears across multiple `ownerId`s.
- **Rate limiting:** `express-rate-limit` per-IP and per-uid on listing creation, messaging, and OTP endpoints.
- **OTP verification:** Firebase Auth phone provider for phone verification; email verification via Firebase Auth email link.
- All of the above write to `reports`/`auditLogs` for admin review rather than auto-deleting — auto-suspend only on repeated, high-confidence signals.

---

## 5. Firestore Security Rules — approach

```
match /properties/{propertyId} {
  allow read: if resource.data.status == 'published' || isOwner() || isAdmin();
  allow create: if isSignedIn() && request.resource.data.ownerId == request.auth.uid;
  allow update, delete: if isOwner() || isAdmin();
}
match /users/{uid} {
  allow read: if request.auth.uid == uid || isAdmin();
  allow update: if request.auth.uid == uid
                && !('role' in request.resource.data.diff(resource.data).affectedKeys())
                && !('verified' in request.resource.data.diff(resource.data).affectedKeys());
}
```
Role/verification fields are only ever writable by the Express API (using the Admin SDK, which bypasses rules) — clients can never self-promote.

---

## 6. Backend API Surface (Express)

```
/api/auth/*            session bootstrap, custom-claim assignment, OTP hooks
/api/users/*           profile CRUD, owner verification submission/review
/api/properties/*      CRUD, search, approve/reject, feature
/api/bookings/*        create, accept/reject/reschedule
/api/chat/*            chat creation (message send/read stays client<->Firestore direct)
/api/payments/mpesa/*  stk-push, callback (webhook), status
/api/reviews/*         create, owner reply
/api/reports/*         file, admin resolve
/api/admin/*           dashboards, users, locations, subscriptions, audit logs
/api/notifications/*   SMS/WhatsApp/email dispatch (server-triggered)
```

Cross-cutting middleware: `verifyFirebaseToken`, `requireRole([...])`, `rateLimiter`, `errorHandler`, `requestLogger` (pino/winston), `validate` (zod/celebrate schemas per route).

---

## 7. Project Folder Structure

```
directrent-kenya/
├── apps/
│   ├── web/                          # React + Vite
│   │   ├── src/
│   │   │   ├── app/                  # routes, layout shells (tenant / owner / admin)
│   │   │   ├── features/
│   │   │   │   ├── auth/
│   │   │   │   ├── properties/       # listing, upload wizard, search, filters
│   │   │   │   ├── bookings/
│   │   │   │   ├── chat/
│   │   │   │   ├── payments/
│   │   │   │   ├── reviews/
│   │   │   │   └── admin/
│   │   │   ├── components/           # shared UI (Button, Card, Modal, MapView...)
│   │   │   ├── lib/                  # firebase.ts, apiClient.ts, mpesa helpers
│   │   │   ├── hooks/
│   │   │   ├── store/                # zustand slices
│   │   │   ├── styles/               # tailwind.config, design tokens
│   │   │   └── main.tsx
│   │   └── vite.config.ts
│   │
│   └── mobile/                       # Flutter app (Phase 5)
│
├── server/                           # Node.js + Express API
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/                 # propertyService, bookingService, mpesaService...
│   │   ├── middleware/
│   │   ├── models/                   # Firestore converters/schemas
│   │   ├── jobs/                     # cron: expiry sweeps, reminders
│   │   ├── utils/
│   │   └── index.ts
│   ├── firebase-admin.ts
│   └── package.json
│
├── firebase/
│   ├── firestore.rules
│   ├── storage.rules
│   └── firestore.indexes.json
│
├── packages/
│   └── shared-types/                 # TS types shared by web/server/mobile
│
├── docker-compose.yml
├── .github/workflows/ci-cd.yml
└── README.md
```

---

## 8. What's next (Phase 2+)

Phase 2: property upload wizard + search/filter UI + map view.
Phase 3: booking flow, chat, reviews.
Phase 4: M-Pesa payments, subscriptions, admin dashboard, anti-fraud jobs.
Phase 5: Flutter mobile app.

This document + the UI mockup are Phase 1. Let me know when you want to move into Phase 2 (scaffolding the actual Vite project and Express server).
