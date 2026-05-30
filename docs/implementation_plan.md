# 🔍 InnHand — Implementation Plan & Progress Tracker

> Scanned **30+ source files** across all pages, components, utils, context, routes, and config.

---

## 🔴 P0 — Critical Fixes (In Progress)

### 1. 🚨 Firebase Credentials Leaked in README
**Status:** ⏸️ DEFERRED (User decision: under development, ignore for now)

**File:** [README.md](file:///c:/Users/nguye/Downloads/InnHand/README.md#L118-L125)

Real Firebase API keys are committed in the README. When going to production, remove these and rotate keys.

---

### 2. 🚨 Firestore Security Rules
**Status:** ✅ DONE — Rules file created, **⚠️ PENDING DEPLOYMENT**

**What was done:**
- Created [firestore.rules](file:///c:/Users/nguye/Downloads/InnHand/firestore.rules) with comprehensive security rules:
  - `/users/{userId}` — Users can only read/write their own profile; admins can manage all
  - `/boarding_houses/{houseId}` — Only the `ownerId` can read/write
  - `/rooms/{roomId}` — Access verified against parent boarding house ownership
  - `/bills/{billId}` — Access verified against parent boarding house ownership
  - Default deny for all other collections
- Created [firebase.json](file:///c:/Users/nguye/Downloads/InnHand/firebase.json) config

**⚠️ Manual step required — Deploy the rules:**
```bash
npm install -g firebase-tools    # If not installed
firebase login                   # Authenticate
firebase use nha-tro-ae3cb       # Select your project
firebase deploy --only firestore:rules
```

> [!IMPORTANT]
> The rules file is created but NOT deployed yet. Rules only take effect after running the deploy command above.

---

### 3. 🚨 `Object.assign(user, data)` Mutates Firebase Auth Object
**Status:** ✅ DONE

**File:** [AuthContext.jsx](file:///c:/Users/nguye/Downloads/InnHand/src/context/AuthContext.jsx#L59-L65)

**What was changed:**
```diff
- // Merge additional info like bank, qrCodeUrl if present
- Object.assign(user, data);
+ // Extract only safe custom fields from Firestore (never overwrite Firebase Auth internals)
+ var { uid: _uid, email: _email, role: _role, ...safeUserData } = data;
+ Object.assign(user, safeUserData);
```

**Why:** Previously, `Object.assign(user, data)` would blindly copy ALL Firestore fields (including `uid`, `email`, `createdAt`) onto the Firebase Auth user object, potentially overwriting critical internal properties like access tokens. Now we destructure out the dangerous fields (`uid`, `email`, `role`) and only merge safe custom data like `bankName`, `bankAccount`, `qrCodeUrl`, etc.

---

### 4. 🚨 Admin Dashboard Fetches ALL Users Without Server-Side Auth
**Status:** ✅ COVERED by Firestore Rules (#2 above)

The [firestore.rules](file:///c:/Users/nguye/Downloads/InnHand/firestore.rules) now enforces that only users with `role == "admin"` in Firestore can read the full `/users` collection. Non-admin users will get a permission denied error from Firestore, regardless of client-side code.

---

### 5. 🔴 `writeBatch` Has a 500 Document Limit
**Status:** ✅ DONE

**Files changed:**
- [NEW] [chunkedBatch.js](file:///c:/Users/nguye/Downloads/InnHand/src/utils/chunkedBatch.js) — Utility that auto-chunks operations into groups of 499
- [MODIFIED] [BillingCalculator.jsx](file:///c:/Users/nguye/Downloads/InnHand/src/pages/BillingCalculator.jsx) — `saveBulkData` now uses `createChunkedBatch()`
- [MODIFIED] [ManageBoardingHouse.jsx](file:///c:/Users/nguye/Downloads/InnHand/src/pages/ManageBoardingHouse.jsx) — `handleDeleteHouse` + `handleDeleteSingleRoom` now use `createChunkedBatch()`

**What was done:** Created a `createChunkedBatch()` utility with the same API as `writeBatch` (`.set()`, `.update()`, `.delete()`, `.commit()`) but automatically splits operations into chunks of 499 before committing. All three batch-heavy functions now use it.

---

## 📊 P0 Summary

| # | Issue | Status |
|---|-------|--------|
| 1 | Firebase credentials in README | ⏸️ Deferred (user decision) |
| 2 | Firestore Security Rules | ✅ Created, ⚠️ needs `firebase deploy` |
| 3 | `Object.assign` mutation bug | ✅ Fixed |
| 4 | Admin dashboard unprotected | ✅ Covered by rules |
| 5 | writeBatch 500 limit | ✅ Fixed (chunkedBatch utility) |

---

## 🟡 P1 — Important Fixes

| # | Issue | Status |
|---|-------|--------|
| 6 | Standardize `Date` vs `Timestamp` | ✅ Done — `new Date()` → `Timestamp.now()` in BillingCalculator |
| 7 | InvoiceManager bills server-side filter | ✅ Done — uses `where("houseId", "in", ...)` with 30-ID chunking |
| 8 | Room 13 naming logic | ✅ Done — skips 13, renumbers subsequent rooms properly |
| 9 | Use `CurrencyInput` in CreateBoardingHouse | ✅ Done — 4 raw inputs replaced with `<CurrencyInput>` |
| 10 | Add `ownerId` to bills | ✅ Done — added to both manual + bulk save payloads |
| 11 | Duplicate comment in App.jsx | ✅ Done |
| 12 | Memory leak `URL.createObjectURL` | ✅ Done — revokes previous URL before creating new |
| 13 | 404 catch-all route | ✅ Done — `<Route path="*">` redirects to home |
| 14 | Add bill payment status (Paid/Unpaid) | ❌ TODO (deferred by user) |
| 15 | Fix batch 500-doc limit | ✅ Already done in P0 #5 |

---

## 🟠 P2 — Architecture & Features

| # | Issue | Status |
|---|-------|--------|
| 16 | Refactor BillingCalculator (677 lines) | ✅ Done — 681 → ~340 lines, extracted ManualBillingForm + BillPreviewCard + ExcelBillingSection |
| 17 | Create `useHouses()` custom hook | ✅ Done — [useHouses.js](file:///c:/Users/nguye/Downloads/InnHand/src/hooks/useHouses.js) |
| 18 | Build tenant management UI | ✅ Done — Added to [RoomForm.jsx](file:///c:/Users/nguye/Downloads/InnHand/src/components/manage/RoomForm.jsx) |
| 19 | Add dashboard/overview page | ✅ Done — [Dashboard.jsx](file:///c:/Users/nguye/Downloads/InnHand/src/pages/Dashboard.jsx) at `/dashboard` |
| 20 | Replace `window.confirm()` with custom modal | ✅ Done — [ConfirmModal.jsx](file:///c:/Users/nguye/Downloads/InnHand/src/components/ui/ConfirmModal.jsx) + [useConfirm.js](file:///c:/Users/nguye/Downloads/InnHand/src/hooks/useConfirm.js) |
| 21 | Add invoice delete functionality | ✅ Done — Delete button + confirm modal in InvoiceManager |

---

## P3 -- Polish & UX

| # | Issue | Status |
|---|-------|--------|
| 22 | Fix mobile nav on public pages | Done -- Added hamburger menu + mobile dropdown in [Navigation.jsx](file:///c:/Users/nguye/Downloads/InnHand/src/components/layout/Navigation.jsx) |
| 23 | Add Error Boundary | Done -- [ErrorBoundary.jsx](file:///c:/Users/nguye/Downloads/InnHand/src/components/ui/ErrorBoundary.jsx) wrapping App |
| 24 | Update footer year to dynamic | Done -- `new Date().getFullYear()` in [LandingPage.jsx](file:///c:/Users/nguye/Downloads/InnHand/src/pages/LandingPage.jsx) |
| 25 | Add SEO meta tags | Done -- description, keywords, OG tags, theme-color in [index.html](file:///c:/Users/nguye/Downloads/InnHand/index.html) |
| 26 | Navigation profile link in sidebar | Done -- Already had "Cai dat" link in sidebar footer |

---

## P4 -- Future Features

| # | Issue | Status |
|---|-------|--------|
| 27 | Notification/reminder system | TODO |
| 28 | Data backup/export all | TODO |
| 29 | Skeleton loading states | Done -- [Skeleton.jsx](file:///c:/Users/nguye/Downloads/InnHand/src/components/ui/Skeleton.jsx) with Card, Table, StatCards, Form, Page variants. Integrated into Dashboard + InvoiceManager |
| 30 | Multi-language support | TODO |

---

## 📋 Full Action Plan (All Priorities)

| Priority | # | Item | Effort | Impact | Status |
|----------|---|------|--------|--------|--------|
| 🔴 P0 | 1 | Remove Firebase credentials from README + rotate keys | 15 min | Critical | ⏸️ Deferred |
| 🔴 P0 | 2 | Deploy Firestore Security Rules | 1-2 hr | Critical | ✅ Created, ⚠️ Deploy pending |
| 🔴 P0 | 3 | Fix `Object.assign(user, data)` mutation bug | 15 min | Critical | ✅ Done |
| 🔴 P0 | 4 | Admin dashboard unprotected | — | Critical | ✅ Covered by #2 |
| 🔴 P0 | 5 | `writeBatch` 500-doc limit | 1 hr | Critical | ✅ Done |
| 🟡 P1 | 6 | Standardize `Date` vs `Timestamp` usage | 30 min | Data integrity | ✅ Done |
| 🟡 P1 | 7 | InvoiceManager bills server-side filter | 1 hr | Security + Cost | ✅ Done |
| 🟡 P1 | 8 | Room 13 naming logic | 30 min | Logic | ✅ Done |
| 🟡 P1 | 9 | Use `CurrencyInput` consistently | 30 min | Consistency | ✅ Done |
| 🟡 P1 | 10 | Add `ownerId` to bills | 1 hr | Security | ✅ Done |
| 🟡 P1 | 11 | Duplicate comment in App.jsx | 5 min | Cleanup | ✅ Done |
| 🟡 P1 | 12 | Memory leak `URL.createObjectURL` | 15 min | Performance | ✅ Done |
| 🟡 P1 | 13 | Add 404 catch-all route | 15 min | UX | ✅ Done |
| 🟡 P1 | 14 | Add bill payment status (Paid/Unpaid) | 2-3 hr | Feature | ❌ TODO |
| 🟡 P1 | 15 | Fix batch 500-doc limit | 1 hr | Reliability | ✅ Done (P0 #5) |
| 🟠 P2 | 16 | Refactor BillingCalculator (677 lines) | 2-3 hr | Maintainability | ✅ Done |
| 🟠 P2 | 17 | Create `useHouses()` custom hook | 1 hr | DRY code | ✅ Done |
| 🟠 P2 | 18 | Build tenant management UI | 4-6 hr | Feature | ✅ Done |
| 🟠 P2 | 19 | Add dashboard/overview page | 3-4 hr | UX | ✅ Done |
| 🟠 P2 | 20 | Replace `window.confirm()` with custom modal | 2 hr | UX | ✅ Done |
| 🟠 P2 | 21 | Add invoice delete functionality | 1 hr | Feature | ✅ Done |
| P3 | 22 | Fix mobile nav on public pages | 1 hr | UX | Done |
| P3 | 23 | Add Error Boundary | 30 min | Reliability | Done |
| P3 | 24 | Update footer year to dynamic | 5 min | Polish | Done |
| P3 | 25 | Add SEO meta tags | 15 min | SEO | Done |
| P3 | 26 | Navigation profile link in sidebar | 15 min | UX | Done |
| P4 | 27 | Notification/reminder system | 6-8 hr | Feature | TODO |
| P4 | 28 | Data backup/export all | 3-4 hr | Feature | TODO |
| P4 | 29 | Skeleton loading states | 2 hr | UX | Done |
| P4 | 30 | Multi-language support | 8+ hr | Feature | TODO |
