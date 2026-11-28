# LifeLink — Blood Donation Management System

**Capstone project idea 34 · MERN Stack · Socket.IO**

LifeLink connects hospitals with registered blood donors. Hospitals publish blood requests; the backend matches donors by exact blood group, city, availability and the configured last-donation eligibility interval. Matching donors receive real-time Socket.IO alerts and can accept or decline.

> **Important:** This is an academic coordination demo, not a medical decision system. Exact blood-group matching is a simplified project rule, not a transfusion-compatibility algorithm. Hospitals and qualified blood-bank professionals must verify compatibility, donor eligibility, testing, consent and all clinical requirements under local regulations before any donation or transfusion. The default 90-day interval is configurable and must not be treated as medical advice.

## Capstone requirement coverage

| Requirement | Implementation |
|---|---|
| MVC backend | `backend/src/models`, `controllers`, `routes`, `middleware`, `config` |
| Environment variables | `backend/.env.example`, `frontend/.env.example`; real `.env` files are ignored |
| Registration/login | bcrypt password hashing; JWT access and rotating refresh tokens |
| Protected and RBAC routes | `protect` and `allowRoles` middleware |
| Mongoose validation & relationships | User, Donor, BloodRequest, Response references and enum/range validation |
| Aggregation & indexes | Admin blood-group and request-status aggregation; compound/search indexes |
| Central error handling | `errorHandler.js`, `notFound` with HTTP status codes |
| REST API / Postman | `docs/LifeLink.postman_collection.json` |
| React frontend | React Router, controlled forms, Context API and role-protected pages |
| Advanced feature | Socket.IO donor alerts and hospital response events |

## Tech stack

- **Backend:** Node.js, Express, MongoDB, Mongoose, dotenv, bcryptjs, jsonwebtoken, Socket.IO, Helmet, CORS, express-rate-limit
- **Frontend:** React, Vite, React Router, Fetch API, Context API, Socket.IO Client, Lucide icons, Leaflet / React-Leaflet 4

## Project structure

```text
lifelink-capstone/
├── backend/
│   ├── src/
│   │   ├── config/       # MongoDB connection
│   │   ├── controllers/  # Auth, donor and request logic
│   │   ├── middleware/   # JWT/RBAC, rate limit, errors
│   │   ├── models/       # User, Donor, BloodRequest, Response
│   │   ├── routes/       # REST endpoints
│   │   └── utils/
│   ├── app.js
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── src/components/
│   ├── src/context/
│   ├── src/pages/
│   └── src/services/
├── docs/
│   ├── LifeLink.postman_collection.json
│   └── ER-DIAGRAM.md
└── README.md
```

## Run locally

### 1. Prerequisites

Install Node.js 18+ and MongoDB (local Community Server or MongoDB Atlas). Open two terminals in the project root.

### 2. Backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and set your MongoDB URI and long random JWT secrets. Do not commit `.env`.

```bash
npm run dev
```

API health check: `http://localhost:5000/api/health`

### 3. Frontend

```bash
cd frontend
npm install
```

The map uses `react-leaflet@4.2.1`, which is compatible with this project’s React 18 setup. If you previously installed React-Leaflet 5, run `npm uninstall react-leaflet @react-leaflet/core` followed by `npm install react-leaflet@4.2.1 leaflet@1.9.4`.

Copy `.env.example` to `.env` if you need a non-default API URL, then:

```bash
npm run dev
```

Open `http://localhost:5173`.

## Environment variables

### Backend

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `NODE_ENV` | development / production |
| `CLIENT_URL` | Allowed frontend origin |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` | Access-token signing secret |
| `JWT_REFRESH_SECRET` | Refresh-token signing secret |
| `ACCESS_TOKEN_TTL` | Access token lifetime (default 15m) |
| `REFRESH_TOKEN_TTL` | Refresh token lifetime (default 7d) |
| `DONATION_ELIGIBILITY_DAYS` | Demo matching interval (default 90; verify actual rules with professionals) |

### Frontend

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend API base URL |
| `VITE_SOCKET_URL` | Socket.IO server URL |
| `GOOGLE_PLACES_API_KEY` | Optional backend-only Google Places API key for real facility photos |

## Roles and main workflows

- **Donor:** register with blood group and city; update last donation date and availability; receive live matching alerts; accept/decline requests.
- **Hospital:** register with organisation name; create requests with blood group, units, city, urgency and required-by date; view matched donors and update request status.
- **Admin:** inspect blood-group donor counts and request-status statistics.

For local admin testing, register a normal account first, then promote its `role` to `admin` directly in your local MongoDB database. Never expose public admin self-registration.

## Expanded frontend pages

The expanded build adds public About and Help & Safety pages, nearby healthcare discovery with city search and opt-in GPS, donor response / hospital request history, hospital blood inventory management, and member reviews for listed facilities. The map uses Leaflet with OpenStreetMap tiles and queries nearby facilities through the public Overpass API only after the user explicitly selects location detection. It does not store or publish the user's precise coordinates or donor home locations.

Hospital inventory is stored per hospital in the `BloodInventory` collection. The stock counts are manually maintained demo records, not a live blood-bank feed.

## Nearby facility discovery and reviews

**Google Places photo setup (optional):** In Google Cloud Console, enable the Places API (New) and billing for your project, create an API key, and add `GOOGLE_PLACES_API_KEY=your_key` to the backend `.env` file (or backend hosting environment variables). Keep this key on the backend only; do not add it to a `VITE_` variable or commit it. Restrict the key to the Places API and monitor usage/billing. Without this key, LifeLink still uses place-linked OpenStreetMap/Wikimedia images and clearly labels missing verified photos.

The `/explore` public page and `/centres` signed-in page search OpenStreetMap facility data by city/area or browser location. Members can view category images, available contact/opening-hour data, approximate distance and directions, and submit a rating/review after signing in. Facility photos are retrieved from Google Places when `GOOGLE_PLACES_API_KEY` is configured and a sufficiently close facility-name match with a photo is available. Otherwise, the app uses photographs explicitly attached to the OpenStreetMap listing or a Wikimedia Commons match. If no verified place-specific photo exists, it clearly shows that no verified photo is available rather than displaying an unrelated image. OpenStreetMap listings and member reviews may be incomplete or outdated; contact the facility before travelling.

## Additional API endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/requests/mine` | Hospital | View own request history |
| GET | `/api/inventory` | Hospital | Read own blood inventory |
| GET | `/api/reviews/:placeId` | Public | Read latest facility reviews |
| POST | `/api/reviews` | Authenticated | Create or update own facility review |
| PUT | `/api/inventory` | Hospital | Save all eight blood-group stock counts |

## API summary

All protected endpoints require `Authorization: Bearer <accessToken>`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/register` | Public | Register donor/hospital |
| POST | `/api/auth/login` | Public | Login |
| POST | `/api/auth/refresh` | Refresh token | Rotate tokens |
| POST | `/api/auth/logout` | Authenticated | Revoke refresh token |
| GET | `/api/auth/me` | Authenticated | Current user |
| GET | `/api/donors/me` | Donor | Read donor profile |
| PATCH | `/api/donors/me` | Donor | Update donor profile |
| GET | `/api/requests` | Authenticated | List active requests; supports `bloodGroup`, `city`, `page`, `limit` |
| POST | `/api/requests` | Hospital | Create request and alert matched donors |
| GET | `/api/requests/:id` | Authenticated | Request details |
| POST | `/api/requests/:id/respond` | Donor | Accept/decline matched request |
| GET | `/api/requests/responses/mine` | Donor | Own response history |
| GET | `/api/requests/:id/matches` | Hospital/Admin | Matched donor list |
| PATCH | `/api/requests/:id/status` | Hospital owner/Admin | Update request status |
| GET | `/api/requests/stats` | Admin | Aggregated dashboard statistics |

## Real-time events

The Socket.IO handshake uses the access token in `auth.token`. Connected clients join a private `user:<id>` room. Donors receive `blood:alert` when a matching request is created; hospitals receive `response:new` when a matched donor responds. Clients should reconnect/login when the short-lived access token expires.

## Postman

Import `docs/LifeLink.postman_collection.json` into Postman. Set collection variables `baseUrl`, `accessToken`, `refreshToken`, and `requestId`. Run Register/Login first, copy returned tokens into variables, then test role-specific routes. The collection includes the core API workflows; use separate donor, hospital and admin test accounts.

## Database design

See [docs/ER-DIAGRAM.md](docs/ER-DIAGRAM.md). Main collections: `User`, `Donor`, `BloodRequest`, `Response`, and `PlaceReview`.

## Deployment notes

Deploy the backend and frontend separately. Configure production `MONGODB_URI`, strong secrets, `CLIENT_URL`, `VITE_API_URL`, and `VITE_SOCKET_URL`; allow WebSocket connections at the backend host. Use HTTPS, secure secret storage, rate limits, backups and a production review of privacy and medical workflows before real-world use.

## Demo checklist

1. Create donor account (e.g. O+) and a hospital account.
2. Log in as hospital and create an O+ request with a future required-by date.
3. The donor Community Board shows all active requests. Blood-group-matched donors also receive saved/live alerts.
4. Donor accepts or declines from either the community request card or the alerts inbox; inspect the response event / Postman response.
5. Promote a local test account to admin and inspect `/admin` aggregation dashboard.
6. Capture your own browser and Postman screenshots and add them under `docs/screenshots/` before submission.

## Academic note

This repository is a complete starter implementation for the listed capstone scope. Run it locally, test each workflow, add your own screenshots, verify the code against your course rubric, and be prepared to explain the authentication, matching query, aggregation pipeline, indexes, and Socket.IO flow during viva.


## Hospital-to-donor alert and response flow
- Hospitals create requests with blood group, units, city, urgency, and deadline.
- Donors with the same blood group receive a live Socket.IO alert and a saved notification in their inbox; city and availability do not block alert delivery in this demo.
- Donors can accept or decline from the **Blood request alerts** inbox.
- Responses are recorded in donor response history and sent live to the hospital account.
- Donors can revisit saved alerts; notifications are retained and show their response status.

## Donor alerts matching update

The donor request alert workflow now uses a permissive demo matching rule: donors with the **same blood group** receive alerts. City, last donation date, and the availability toggle no longer prevent alerts. The community board lists all active requests independently of alert matching. Notifications are saved per donor/request with upsert to avoid silent duplicate-key insert failures. Donors can view persisted alerts in **Blood request alerts** and accept or decline.

**Test after updating:** restart backend and frontend, then create a *new* hospital request (older requests are not automatically rematched). Use any registered donor account; test matching blood groups for the saved alert inbox, or browse any request on the community board. Open the donor's Blood request alerts page and press Refresh. Actual donation eligibility and compatibility must be confirmed by qualified blood-bank staff.

Hospital request creation returns `matchedDonors` and `notificationsSaved` counts to help diagnose matching/delivery.

## Community request visibility fix (donor demo)
- The donor Community Board now lists **all open/partially fulfilled requests**, regardless of whether that donor was matched when the hospital created the request.
- Registered donors can submit Accept/Decline responses from the Community Board; the old matched-donor restriction no longer blocks responses.
- Saved and live alerts are still sent to donors whose blood group matches the request, independent of city and the donor availability toggle.
- This is a demo discovery workflow only. A licensed blood bank/clinician must verify eligibility and compatibility before donation.
