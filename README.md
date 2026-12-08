# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301 – Advanced Web Development Frameworks (Open-Book Practical Examination, Set A)  
**Institute:** Chandubhai S. Patel Institute of Technology (CSPIT), CHARUSAT  
**Student:** Krish Patel  
**Roll Number:** 24IT068  
**Batch:** A  
**Repository:** `itue301-exam-24it068-A`

---

## 1. Project Overview & Tech Stack

**SwiftParcel** is a full-stack courier booking, tracking, and hub dispatch system built using the exact technology stack specified for the examination:

- **Frontend:** React 18 + Vite, React Router DOM v6, Context API, Fetch API, Custom CSS
- **Backend:** Node.js + Express.js
- **Database:** MongoDB Atlas + Mongoose ODM
- **Authentication & Security:** JWT (`1h` expiry) + `bcrypt` password hashing
- **Caching:** `node-cache` (60-second TTL with `X-Cache: HIT` / `MISS`)
- **Background Processing:** Custom Node.js `EventEmitter` (`ParcelEventEmitter`) + non-blocking listener

---

## 2. Project Structure

```text
itue301-exam-24it068-A/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── seed/
│   │   ├── createAgent.js
│   │   └── seedHubs.js
│   ├── utils/
│   │   ├── cache.js
│   │   └── parcelHelpers.js
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyParcelsPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   └── package.json
├── .gitignore
├── README.md
├── VIVA_GUIDE.md
├── 24IT068_SetA_Report.docx
└── 24IT068_SetA_Report.pdf
```

---

## 3. Setup, MongoDB Atlas & Execution

### Step 1: Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### Step 2: Configure Environment Files (Do NOT Commit `.env`)

Create `backend/.env` from `backend/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/swiftparcel?retryWrites=true&w=majority
JWT_SECRET=your_strong_jwt_secret
CORS_ORIGIN=http://localhost:5173
```

Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000
```

### Step 3: Seed MongoDB Atlas Hubs & Create Agent Account

Seed 4 regional hubs (3 operational + 1 non-operational maintenance hub):

```bash
cd backend
npm run seed
```

Create an agent account directly in MongoDB (because `POST /api/v1/auth/register` always enforces `role: "customer"`):

```bash
cd backend
node seed/createAgent.js agent@swiftparcel.in Agent@1234 "Dispatch Agent"
```

*(Alternatively, insert a document into the `customers` collection via MongoDB Compass / Atlas with `"role": "agent"` and a bcrypt-hashed password.)*

### Step 4: Start Backend & Frontend

```bash
# Terminal 1 — Backend
cd backend
npm start        # or: node server.js

# Terminal 2 — Frontend
cd frontend
npm run dev
```

---

## 4. REST API Endpoints

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Registers a new user (always forces `role: "customer"`), hashes password with `bcrypt`, returns 201 + JWT (`1h`) |
| `POST` | `/api/v1/auth/login` | Public | Verifies email & password via `bcrypt.compare`, returns 200 + JWT (`1h`) |
| `GET` | `/api/v1/hubs` | Public | Lists all hubs sorted by city/name; uses 60s `node-cache`, returns `X-Cache: MISS` or `HIT` |
| `PATCH` | `/api/v1/hubs/:id` | JWT + `agent`/`admin` | Updates hub details / `isOperational` flag and invalidates hub cache |
| `POST` | `/api/v1/parcels` | JWT | Validates hub operational status, computes charge server-side, generates `SP...` trackingId, emits `parcel-booked`, returns 201 |
| `GET` | `/api/v1/parcels/my` | JWT | Fetches logged-in customer's parcels sorted newest first, populates `originHubId` (`name`, `city`) |
| `PATCH` | `/api/v1/parcels/:id/cancel` | JWT (Owner) | Cancels a parcel **only** when `status === 'booked'` |
| `PATCH` | `/api/v1/parcels/:id/status` | JWT + `agent`/`admin` | Enforces sequential progression: `booked` → `in-transit` → `out-for-delivery` → `delivered` |

### Pricing Formula (Calculated on Render in UI & Enforced on Backend)
- **Standard:** $\text{round}(50 + 20 \times \text{weightKg})$
- **Express:** $\text{round}((50 + 20 \times \text{weightKg}) \times 1.5)$

---

## 5. Richardson Maturity Model (RMM) Level

SwiftParcel's REST API operates at **Richardson Maturity Model Level 2**:

1. **Level 1 (Resources):** Instead of a single monolithic RPC endpoint, the API exposes distinct resource-oriented URIs (`/api/v1/auth/...`, `/api/v1/hubs/:id`, `/api/v1/parcels/my`, `/api/v1/parcels/:id/cancel`, `/api/v1/parcels/:id/status`).
2. **Level 2 (HTTP Verbs & Status Codes):** Each operation uses semantically accurate HTTP methods (`GET` for safe reads, `POST` for creation, `PATCH` for partial state mutations) alongside precise HTTP status codes (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `500 Internal Server Error`).
3. **Why not Level 3:** Level 3 requires HATEOAS hypermedia links (`_links`) inside every response body so clients dynamically discover next actions. Since SwiftParcel routes and actions are deterministic for the React SPA, Level 2 provides clean REST semantics without unnecessary payload overhead.

---

## 6. Frontend Code-Splitting & Performance Evidence

`AgentPanel` is lazy-loaded in `frontend/src/App.jsx` using `React.lazy(() => import('./pages/AgentPanel'))` wrapped in `<Suspense>`.

### Measured Vite Production Build Comparison (`npm run build`)

| Build Variant | Main JS Bundle | Main JS (Gzip) | Separate `AgentPanel` Chunk | Modules | Build Time |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Before Lazy Loading** (eager import) | `187.53 kB` (`index-DMRteEnr.js`) | `59.92 kB` | None (bundled in main JS) | `40` | `832 ms` |
| **After Lazy Loading** (`React.lazy` + `Suspense`) | `184.65 kB` (`index-DdxUrfpG.js`) | `59.62 kB` | **`4.42 kB`** (`AgentPanel-DreGLHo2.js`, gzip `1.65 kB`) | `41` | `795 ms` |

### How to Test Lazy Loading in Chrome DevTools (Slow 3G)

1. Build and preview the production app (or run dev server):
   ```bash
   cd frontend
   npm run build
   npm run preview
   ```
2. Open Chrome DevTools (`F12`) → **Network** tab.
3. Set throttling dropdown from **No throttling** to **Slow 3G**.
4. Log in as an **agent** user (`agent@swiftparcel.in`) and verify that `AgentPanel-*.js` is **not** downloaded on `/` or `/my-parcels`.
5. Click **Agent Panel** in the navbar (`/agent`):
   - Observe the `"Loading Agent Dispatch Panel..."` `<Suspense>` fallback spinner while the chunk downloads over Slow 3G.
   - Observe `AgentPanel-*.js` appear as a new network request in the Network waterfall.

---

## 7. Caching & EventEmitter Evidence & Multi-Instance Scaling

### Observed Non-Blocking EventEmitter Verification

In `backend/controllers/parcelController.js`, `parcelEvents.emit('parcel-booked', ...)` fires without `await`. Measured locally via `verify_backend.js`:
- `parcelEvents.emit(...)` returned to the caller in **`1 ms`**.
- `[NOTIFY] start` logged immediately (`2026-12-08T08:27:46.868Z`).
- `[NOTIFY] done` completed asynchronously ~2 seconds later (`2026-12-08T08:27:48.882Z`) without delaying the HTTP `201` response.

### Scaling Analysis: 3 Backend Instances Behind a Load Balancer

If SwiftParcel scales horizontally to **3 Node.js backend instances** behind a load balancer:

1. **Why `node-cache` breaks:** `node-cache` stores data in each instance's local process RAM. When an agent calls `PATCH /api/v1/hubs/:id`, the load balancer routes that request to only **one** instance (say Instance 1), invalidating only Instance 1's cache. Instances 2 and 3 continue serving stale `X-Cache: HIT` hub availability for up to 60 seconds, potentially allowing bookings from a newly disabled hub.
   - **Solution — Shared Redis:** Replace `node-cache` with a centralized **Redis** cluster. All 3 instances read, write, and `DEL` the same shared cache key, guaranteeing immediate global cache invalidation.
2. **Why in-process `EventEmitter` breaks:** `EventEmitter` lives strictly inside one Node process's event loop. If Instance 1 emits `parcel-booked` and crashes or restarts during the 2-second SMS gateway call, the notification is permanently lost. It also offers no retry mechanism, persistence, or worker load balancing.
   - **Solution — Message Broker (RabbitMQ / Kafka / BullMQ on Redis):** Publish `parcel-booked` events to a durable message queue. Dedicated notification worker processes consume messages with acknowledgments, automatic retries, and dead-letter queues.

---

## 8. API Testing Sequence & Verification Checklist

1. **Register customer:** `POST /api/v1/auth/register` (pass `"role": "agent"` in body to verify server forces `"role": "customer"`, status `201`).
2. **Duplicate email check:** Repeat same registration email → verify `409 Conflict`.
3. **Login customer:** `POST /api/v1/auth/login` → capture Bearer JWT.
4. **Test hub caching:**
   - Call `GET /api/v1/hubs` (1st call) → `X-Cache: MISS`.
   - Call `GET /api/v1/hubs` (2nd call within 60s) → `X-Cache: HIT`.
5. **Book parcel (valid operational hub):** `POST /api/v1/parcels` with `"charge": 1` in body → verify server returns `201` and ignores client charge, computing actual fare + `SP...` trackingId, and `[NOTIFY] start` / `[NOTIFY] done` appear in console after response.
6. **Book parcel (invalid weight or non-operational hub):** `POST /api/v1/parcels` → verify `400 Bad Request`.
7. **Invalid ObjectId check:** `PATCH /api/v1/parcels/invalid-id/cancel` → verify `400 CastError`.
8. **Customer parcel list & cancellation:** `GET /api/v1/parcels/my` → `PATCH /api/v1/parcels/:id/cancel` → verify status becomes `cancelled`.
9. **Agent status progression & cache invalidation:** Login as agent → `PATCH /api/v1/parcels/:id/status` (`booked` → `in-transit` → `out-for-delivery` → `delivered`) and `PATCH /api/v1/hubs/:id` → verify next `GET /api/v1/hubs` returns `X-Cache: MISS`.

---

## 9. Required Submission Screenshots Checklist

- [ ] **1.** `MyParcelsPage` showing `ParcelCard` components, coloured status badges, `EXPRESS` tag, and status filter bar
- [ ] **2.** Postman `POST /api/v1/parcels` returning `201 Created` with server-calculated charge and `SP` trackingId
- [ ] **3.** Postman showing a `400` (`ValidationError` / `CastError`) or `409` (duplicate email) error response
- [ ] **4.** Vite production build terminal output showing the separate `AgentPanel-*.js` chunk
- [ ] **5.** Chrome DevTools **Network** tab under **Slow 3G** showing lazy-loaded `AgentPanel` chunk download
- [ ] **6.** Postman showing `GET /api/v1/hubs` response headers `X-Cache: MISS` and `X-Cache: HIT`
- [ ] **7.** Backend console logs showing `[POST] /api/v1/parcels 201 ... ms` logged before `[NOTIFY] done`
- [ ] **8.** MongoDB Compass / Atlas Data Explorer showing a saved `Parcel` document with `trackingId`, `customerId`, `originHubId`, and `timestamps`
