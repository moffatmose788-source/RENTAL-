# Phase 3 — Property Listing, Search, Maps & Media

## What's included

**Backend (`server/`)**
- `property.service.js` — draft creation, update/delete with ownership checks, submit-for-approval, admin moderate/feature, view/click counters, and `searchProperties()` with Firestore's real constraints handled explicitly (single range filter, matching orderBy, 10-item `array-contains-any` cap — see comments in the file)
- Cross-owner **exact-hash duplicate image detection** on submit (`findCrossOwnerImageMatches`) — auto-files a `reports` entry and flags the listing for extra admin review rather than blocking submission outright
- `location.service.js` + `/api/locations` — serves the county → town → estate tree (5-min in-memory cache; it's small, admin-curated reference data)
- `seedLocations.js` — one-time script to seed sample Nairobi/Mombasa/Kiambu/Nakuru data; swap for the real "Manage counties" admin screen later
- Full `/api/properties` route surface: public search/detail/view/click, owner CRUD + submit, admin moderation queue + approve/reject + feature
- `firestore.indexes.json` — the composite indexes each filter combination needs
- `firestore.rules` — published listings are publicly readable, drafts/pending/rejected only to their owner or admin; **all writes go through the API** (rules `allow write: if false`) so status transitions and dedup checks can't be bypassed client-side

**Frontend (`apps/web/`)**
- `PropertyUploadWizard` — 6-step flow (basics → location+map pin → pricing → amenities → media → review), autosaves as a draft after each step
- `LocationSelect` + `LocationMapPicker` — cascading county/town/estate dropdowns plus a draggable Google Maps pin (or "use my current location") to set `location.geo`
- `MediaUploader` — drag-and-drop images/videos straight to Firebase Storage with per-file progress, client-side SHA-256 dedup against the *same listing's* own images, cover-photo indicator
- `SearchFilters` + `SearchResultsPage` — county/town, category, price range, amenity chips, verified-only, sort, debounced re-search, cursor-based "Load more"
- `MapView` — search results as markers, hover/click synced both ways with the results grid
- `PropertyDetailPage` — gallery, amenities, read-only map pin, WhatsApp/Call/in-app-message contact buttons (view/click tracked against the listing)
- `OwnerListingsPage` — owner's dashboard: status per listing, views/contacts, submit/edit/delete
- `ListingModerationQueue` — admin approve/reject, surfaces the duplicate-image flag

## Design decisions worth knowing about

**Owner phone is denormalized onto the property document.** This is a direct-contact marketplace by design — the Call/WhatsApp buttons need a number without an extra lookup. Trade-off: if an owner changes their phone in their profile, already-published listings keep the old number until re-saved. Fine for now; worth a "sync phone across active listings" admin action later if it becomes a support issue.

**Duplicate detection is exact-hash only in this phase** (SHA-256 client-side at upload, byte-identical match server-side at submission). It catches a photo copy-pasted across listings but not a cropped/recompressed copy. Perceptual hashing (pHash/dHash) for near-duplicate detection is flagged as a Phase 4 upgrade in the architecture doc — it needs image decoding (e.g. `sharp`) server-side, which is heavier than the current SHA-256-over-raw-bytes approach.

**Editing a published listing resets it to `draft`.** Keeps moderation meaningful — an owner can't slip in different photos/price after approval without another look. Admins can still edit live listings directly.

**Firestore's query constraints shaped the search API directly** — only one price-range filter is allowed per query, and it forces the sort order to match; amenity filtering is capped at 10 values per Firestore's `array-contains-any` limit. `searchProperties()` documents each constraint inline rather than hiding it behind an abstraction, since these are Firestore facts you'll hit again when extending filters.

## One-time setup additions (on top of Phase 2)

1. Enable **Maps JavaScript API** and **Places API** in Google Cloud Console, generate a key, restrict it to your domain(s), and set `VITE_GOOGLE_MAPS_API_KEY` in `apps/web/.env`.
2. `cd server && node src/scripts/seedLocations.js` to seed sample location data (or build the real admin screen first).
3. Deploy the updated rules/indexes: `firebase deploy --only firestore:rules,firestore:indexes`.
4. Frontend deps to add: `firebase`, `react-router-dom` (if not already installed from Phase 2).

## Manual test checklist

- [ ] Create a draft, move through all 6 wizard steps, confirm autosave persists between steps (refresh mid-wizard, data survives)
- [ ] Drop the same image twice into the uploader → second copy is skipped with "Duplicate image skipped"
- [ ] Submit for review without photos → blocked with a clear message
- [ ] Submit a listing reusing another owner's exact photo → flagged, appears with the warning in the moderation queue, and a `reports` doc is created
- [ ] Admin approves → listing becomes `published`, appears in public search; admin rejects → owner sees the reason and can resubmit (status returns to `draft` on their next edit)
- [ ] Search filters narrow results correctly in combination (county + category + price range + amenities + verified-only)
- [ ] Map markers and result cards stay in sync on hover/click both directions
- [ ] Property detail page increments `views` on load and `clicks` on any contact button
- [ ] A tenant cannot see another user's `draft`/`pending_approval`/`rejected` listing by guessing its ID (test directly against Firestore, not just the API)
- [ ] Deleting a listing removes it from the owner's dashboard and (if it was published) from search

## Next: Phase 4

Booking/viewing requests, live chat (the "Message owner" button already links to `/messages/new`), reviews & ratings, M-Pesa payments for featured/premium listings, and the full admin dashboard (analytics, county/town/estate management, user + listing moderation in one place).
