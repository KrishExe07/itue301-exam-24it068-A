# SwiftParcel — ITUE301 Practical Viva Preparation Guide

**Student:** Krish Patel | **Roll No:** 24IT068 | **Batch:** A | **Subject:** ITUE301 (AWDF)

This guide explains every core concept implemented in **SwiftParcel** in simple, exam-ready language with direct references to project files.

---

## 1. React Components & Props
- **Concept:** Components are reusable UI building blocks (functions returning JSX). **Props** (properties) are read-only inputs passed from a parent component to a child component.
- **In SwiftParcel:** `MyParcelsPage` passes `trackingId`, `destinationCity`, `weightKg`, `serviceType`, `status`, `charge`, and `onCancel` as props into `<ParcelCard />` ([ParcelCard.jsx](frontend/src/components/ParcelCard.jsx)). `ParcelCard` uses conditional rendering to show the `EXPRESS` badge only when `serviceType === 'express'` and the `Cancel` button only when `status === 'booked'`.

## 2. `useState` and `useEffect`
- **Concept:**
  - `useState` lets a component hold and update local reactive state (triggering re-renders when changed).
  - `useEffect` runs side effects (such as API calls) after render, controlled by a dependency array.
- **In SwiftParcel:** `MyParcelsPage.jsx` uses `useState` for `parcels`, `loading`, `error`, and `statusFilter`, and uses `useEffect` to fetch `GET /api/v1/parcels/my` when the page mounts. Meanwhile, `BookParcelPage.jsx` intentionally calculates the live fare **directly during render** rather than storing derived values in extra `useState`/`useEffect`.

## 3. Context API (`AuthContext`)
- **Concept:** Context API shares global data (like the logged-in user and JWT) across the entire component tree without prop-drilling through every intermediate component.
- **In SwiftParcel:** `AuthContext.jsx` stores `customer`, `token`, and `role`, and provides `login()` and `logout()` functions via `<AuthProvider>` and the custom `useAuth()` hook used by `NavBar`, `ProtectedRoute`, `LoginPage`, `BookParcelPage`, `MyParcelsPage`, and `AgentPanel`.

## 4. React Router (`BrowserRouter`, `Routes`, `Route`, `Link`)
- **Concept:** React Router enables Single-Page Application (SPA) navigation by updating the browser URL and swapping views in memory **without a full page reload**.
- **In SwiftParcel:** `App.jsx` maps `/`, `/book`, `/my-parcels`, and `/agent`. `NavBar.jsx` uses `<Link to="...">` instead of `<a href="...">` so state and JavaScript bundles stay loaded across page transitions.

## 5. Protected Routes (`ProtectedRoute`)
- **Concept:** A wrapper component that checks authentication and role permissions before rendering a private page.
- **In SwiftParcel:** `ProtectedRoute.jsx` checks `token` from `useAuth()` — unauthenticated visitors are redirected to `/` (`<Navigate to="/" replace />`). For `/agent`, `requiredRole="agent"` redirects non-agent users to `/my-parcels`.

## 6. `React.lazy` and `Suspense`
- **Concept:** Code splitting delays downloading less-frequently-used route code until the user actually visits that route, shrinking the initial JavaScript bundle.
- **In SwiftParcel:** `App.jsx` defines `const AgentPanel = lazy(() => import('./pages/AgentPanel'))` and wraps it in `<Suspense fallback={<AgentLoadingFallback />}>`. Customers never download `AgentPanel-*.js` (`4.42 kB`) unless an agent opens `/agent`.

## 7. REST APIs
- **Concept:** Representational State Transfer (REST) exposes resources over standard HTTP methods (`GET`, `POST`, `PATCH`, `DELETE`) with stateless requests and meaningful HTTP status codes.
- **In SwiftParcel:** All 8 endpoints live under `/api/v1/...`, returning JSON with status codes `200` (OK), `201` (Created), `400` (Validation/CastError), `401` (Unauthorized), `403` (Forbidden), `404` (Not Found), and `409` (Duplicate Key).

## 8. Express Middleware
- **Concept:** Functions with signature `(req, res, next)` that inspect, transform, log, or guard requests before reaching the final controller.
- **In SwiftParcel:**
  - `requestLogger.js` (global): uses `res.on('finish')` to log `[METHOD] [PATH] [STATUS] [TIME ms]`.
  - `authGuard.js` (route-level): verifies the Bearer JWT.
  - `authorize(...roles)` (route-level): enforces RBAC (`agent`/`admin`).
  - `validateParcel.js` (route-level): validates booking body before DB queries.
  - `errorHandler.js` (registered last): maps Mongoose errors (`ValidationError`, `CastError`, `11000`) cleanly.

## 9. JWT and `bcrypt`
- **Concept:**
  - `bcrypt` performs slow, salted, one-way password hashing so plaintext passwords are never stored in MongoDB.
  - **JWT (JSON Web Token)** is a digitally signed token (`Header.Payload.Signature`) proving identity across stateless HTTP requests.
- **In SwiftParcel:** `authController.js` hashes passwords with `bcrypt.hash(password, 10)` and signs JWTs containing `{ id, role }` with `{ expiresIn: '1h' }`. `Customer.js` sets `password: { select: false }` so hashes are never returned in queries.

## 10. Mongoose Schemas
- **Concept:** Schemas enforce document structure, types, defaults, validators, and relationships in MongoDB via Mongoose.
- **In SwiftParcel:** Three schemas exist: `Customer`, `Hub` (with 6-digit regex pincode validation), and `Parcel` (linking `customerId` and `originHubId` via `ObjectId` references, weight `0.1–30`, status enum, and `{ timestamps: true }`).

## 11. MongoDB Indexes
- **Concept:** Indexes are B-tree data structures that allow MongoDB to locate and sort matching documents quickly without scanning the entire collection (`COLLSCAN`).
- **In SwiftParcel:** `Parcel.js` defines the compound index `parcelSchema.index({ customerId: 1, createdAt: -1 })`, which directly accelerates `GET /api/v1/parcels/my` (`Parcel.find({ customerId }).sort({ createdAt: -1 })`).

## 12. `node-cache`
- **Concept:** An in-memory key-value store inside Node.js that caches slow database query results for a configurable Time-To-Live (TTL).
- **In SwiftParcel:** `hubController.js` caches `GET /api/v1/hubs` for **60 seconds** (`stdTTL: 60`), returning `X-Cache: MISS` on DB queries and `X-Cache: HIT` on cached reads, and calls `hubCache.del(HUBS_CACHE_KEY)` whenever `PATCH /api/v1/hubs/:id` updates a hub.

## 13. `EventEmitter`
- **Concept:** Node.js's built-in publish-subscribe pattern allowing decoupled modules to emit named events and react asynchronously.
- **In SwiftParcel:** `events/parcelEvents.js` exports a custom `ParcelEventEmitter` class. `parcelController.js` emits `'parcel-booked'` with `{ trackingId, destinationCity, customerEmail }`, handled separately in `listeners/notificationListener.js`.

## 14. Asynchronous Processing
- **Concept:** Offloading slow I/O (like sending SMS/emails) outside the HTTP request-response cycle so the user receives instant feedback.
- **In SwiftParcel:** Booking returns HTTP `201` immediately while `notificationListener.js` simulates a 2-second SMS delay in the background (`[NOTIFY] start` → 2s → `[NOTIFY] done`), wrapped in `try/catch` so listener errors never crash the server.

## 15. Richardson Maturity Model (RMM)
- **Concept:** A 4-level scale (Levels 0–3) measuring RESTfulness: Level 0 (single URI/POST), Level 1 (multiple resource URIs), Level 2 (HTTP verbs + status codes), Level 3 (HATEOAS hypermedia links).
- **In SwiftParcel:** SwiftParcel is **Level 2**, using resource-specific endpoints (`/api/v1/parcels`, `/api/v1/hubs/:id`), proper HTTP methods (`GET`, `POST`, `PATCH`), and accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`).
