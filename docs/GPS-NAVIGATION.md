# LifeLink live GPS navigation

## What the feature does

- Searches nearby hospitals, clinics and blood donation facilities from OpenStreetMap / Overpass.
- Uses the browser Geolocation API only after the user presses **Use my location** or **Start live GPS drive** and grants permission.
- Requests a driving route from the public OSRM demo routing service.
- Draws the route on the Leaflet map, displays route steps and updates the user's map marker using `watchPosition` while the page remains open.
- Offers a Google Maps directions link for turn-by-turn voice guidance in the Google Maps app or website.
- Stops GPS watching when the user presses **Stop navigation** or leaves the page.

## Secure context and permissions

Browser GPS works on `localhost` during development and on an HTTPS deployment. It generally will not work on an ordinary non-secure HTTP website. The user must allow location access. The page must remain open for in-page live position updates; this web app does not provide background navigation after the browser is closed.

## Facility photographs

LifeLink displays a facility photograph only when the OpenStreetMap listing provides an `image` / `wikimedia_commons` tag or Wikimedia Commons returns a place-name-matched image. The UI intentionally shows a “No verified photo available” placeholder when no facility-specific image can be verified. It does not pass off generic stock imagery as a photograph of that facility. Image source and attribution are displayed where available.

## Public service limitations

This academic project currently uses public OpenStreetMap, Nominatim, Overpass, Wikimedia Commons and OSRM endpoints. Public endpoints can rate-limit, become temporarily unavailable, have incomplete records, or change their usage policies. They are not a guaranteed production navigation service. For a production launch, use a hosted routing/geocoding provider with an appropriate API key and usage plan, add server-side caching and request throttling, and review each provider's attribution and terms.

## Safety

Facility records and opening hours may be outdated. Users should call the facility before travelling to confirm that it exists, is open and provides the required service. LifeLink is a coordination platform, not an emergency dispatch service or a source of medical clearance. Call local emergency services or a licensed healthcare provider for urgent needs.
