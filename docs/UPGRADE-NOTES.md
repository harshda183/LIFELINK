# LifeLink update notes

This archive is based on `lifelink-capstone-blank-page-fix.zip`. Existing authentication, role-based routing, MongoDB models, request workflows, dashboards, GPS/map discovery and review flows have been retained.

## Place photographs

The nearby-centre page now optionally asks the backend for a Google Places photograph matched against the facility name and approximate map coordinates. The Google key is read only by the backend from `GOOGLE_PLACES_API_KEY`; it is never sent to the React browser bundle. If Google Places is not configured or no sufficiently close match/photo is available, the page falls back to an image attached to the OpenStreetMap listing or a Wikimedia Commons result. If none is available, the UI explicitly shows that a verified photo is unavailable instead of pretending a generic stock image belongs to that facility.

Google Places may incur charges and requires Places API (New) and billing. For a no-key setup, leave `GOOGLE_PLACES_API_KEY` blank; OpenStreetMap/Wikimedia fallback still works but cannot guarantee a photograph for every listed facility.

## GPS and navigation

The existing map uses browser geolocation only after the user taps the location control. Driving routes are calculated through the public OSRM demo service, while the app also offers a Google Maps turn-by-turn handoff. Browser GPS requires HTTPS on a deployed site (localhost is allowed). Continuous in-browser GPS updates depend on the browser remaining open and location permission staying enabled; this is not a replacement for a dedicated navigation app.

## Run

Follow the root `README.md`. Install frontend and backend dependencies separately with `npm install`. Configure the backend `.env` from `.env.example`, then start backend and frontend in separate terminals.

## Verification

Backend JavaScript syntax and package JSON files were checked when preparing this archive. A full Vite production build could not be run in this environment because dependency installation did not complete; run `npm install` and `npm run build` locally to confirm the frontend build on your machine.
