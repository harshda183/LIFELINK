import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { createPortal } from 'react-dom';
import { Search, MapPin, LocateFixed, SlidersHorizontal, Clock3, Phone, Globe, Star, HeartPulse, Navigation, X, Send, ShieldCheck, Route, Gauge, Timer, Camera, Map, Square, ExternalLink, Crosshair, Hospital, Droplets, ChevronRight, Radio, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { distanceKm, suggestPlaces, geocodeFirst, fetchNearby, placeholderPhoto, fallbackArt } from '../lib_places';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [28.6139, 77.2090];
const pin = L.divIcon({ className: 'centre-pin', html: '<span>+</span>', iconSize: [32, 38], iconAnchor: [16, 34] });
const youPin = L.divIcon({ className: 'you-pin', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] });
const destinationPin = L.divIcon({ className: 'destination-pin', html: '<span>♥</span>', iconSize: [34, 40], iconAnchor: [17, 36] });
function MapFocus({ point }) { const map = useMap(); useEffect(() => { if (point) map.setView(point, 13, { animate: true, duration: 0.4 }); }, [point, map]); return null; }
function FitPlaces({ places, center, disabled }) { const map = useMap(); useEffect(() => { if (disabled || !center) return; const pts = places.slice(0, 40).map(p => [p.lat, p.lon]); pts.push(center); if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40], maxZoom: 15, animate: false }); else map.setView(center, 13); }, [places, center, disabled, map]); return null; }
function RouteFit({ route }) { const map = useMap(); useEffect(() => { if (route?.length) map.fitBounds(route, { padding: [45, 45], animate: false }); }, [route, map]); return null; }
function googleMapsUrl(from, to) { const base = 'https://www.google.com/maps/dir/?api=1'; const dest = `${to.lat},${to.lon}`; return from ? `${base}&origin=${from[0]},${from[1]}&destination=${dest}&travelmode=driving&dir_action=navigate` : `${base}&destination=${dest}&travelmode=driving&dir_action=navigate`; }
function maneuverText(step) { const type = step.maneuver?.type || 'continue'; const modifier = step.maneuver?.modifier ? ` ${step.maneuver.modifier}` : ''; const road = step.name ? ` onto ${step.name}` : ''; const words = ({ depart: 'Start', arrive: 'You have arrived', turn: 'Turn', 'new name': 'Continue', merge: 'Merge', 'on ramp': 'Take the ramp', 'off ramp': 'Take the exit', fork: 'At the fork', 'end of road': 'At the end of the road', roundabout: 'Enter the roundabout', rotary: 'Enter the roundabout', continue: 'Continue', 'exit roundabout': 'Exit the roundabout' })[type] || 'Continue'; return `${words}${modifier}${road}`; }
function formatDuration(seconds) { const mins = Math.max(1, Math.round(seconds / 60)); return mins >= 60 ? `${Math.floor(mins / 60)} hr ${mins % 60} min` : `${mins} min`; }
function formatDistance(metres) { return metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres)} m`; }

export default function ExploreCenters() {
  const { user, token } = useAuth();
  const [position, setPosition] = useState(null);
  const [navPosition, setNavPosition] = useState(null);
  const [gpsSpeed, setGpsSpeed] = useState(null);
  const [places, setPlaces] = useState([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const suggestAbort = useRef(null);
  const loadToken = useRef(0);
  const [radius, setRadius] = useState('5000');
  const [kind, setKind] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [notice, setNotice] = useState('');
  const [navigation, setNavigation] = useState(null);
  const [routeCoords, setRouteCoords] = useState([]);
  const [routeSteps, setRouteSteps] = useState([]);
  const [routeLoading, setRouteLoading] = useState(false);
  const [liveError, setLiveError] = useState('');
  const watchId = useRef(null);

  const visiblePlaces = useMemo(() => places.filter(p => (kind === 'all' || p.kind === kind) && `${p.name} ${p.address} ${p.kind}`.toLowerCase().includes(filter.trim().toLowerCase())), [places, kind, filter]);
  const liveDistance = navigation && navPosition ? distanceKm(navPosition[0], navPosition[1], navigation.place.lat, navigation.place.lon) : null;

  useEffect(() => {
    if (!selected) return;
    const html = document.documentElement, prevBody = document.body.style.overflow, prevHtml = html.style.overflow;
    document.body.style.overflow = 'hidden'; html.style.overflow = 'hidden';
    const onKey = e => { if (e.key === 'Escape') setSelected(null); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prevBody; html.style.overflow = prevHtml; window.removeEventListener('keydown', onKey); };
  }, [selected]);

  useEffect(() => () => { if (watchId.current !== null) navigator.geolocation?.clearWatch(watchId.current); }, []);

  async function loadNearby(lat, lon, label = 'your location', searchRadius = radius) {
    const token = ++loadToken.current;
    setLoading(true); setError(''); setNotice('');
    setPosition([lat, lon]); setNavPosition([lat, lon]); setSelected(null); setFilter('');
    try {
      const found = await fetchNearby(lat, lon, searchRadius);
      if (token !== loadToken.current) return;
      setPlaces(found);
      setNotice(found.length ? `${found.length} facilities found near ${label}. Photos are illustrative placeholders.` : `No listed facilities within ${Number(searchRadius) / 1000} km of ${label}. Try a larger radius.`);
    } catch (e) { if (token === loadToken.current) setError(e.message || 'Could not load nearby places.'); }
    finally { if (token === loadToken.current) setLoading(false); }
  }

  // Type-ahead suggestions (debounced, previous request cancelled)
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setSuggestions([]); setSuggestLoading(false); return; }
    const t = setTimeout(async () => {
      suggestAbort.current?.abort();
      const ctrl = new AbortController(); suggestAbort.current = ctrl;
      setSuggestLoading(true);
      try { setSuggestions(await suggestPlaces(q, ctrl.signal)); }
      catch (e) { if (e.name !== 'AbortError') setSuggestions([]); }
      finally { if (suggestAbort.current === ctrl) setSuggestLoading(false); }
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  // Start with a populated map instead of an empty one
  useEffect(() => { loadNearby(DEFAULT_CENTER[0], DEFAULT_CENTER[1], 'New Delhi'); /* eslint-disable-next-line */ }, []);

  function detectLocation() {
    setError('');
    if (!navigator.geolocation) { setError('Your browser does not support location services.'); return; }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(p => loadNearby(p.coords.latitude, p.coords.longitude, 'your current location'), e => { setLoading(false); setError(e.code === 1 ? 'Location permission was denied. Allow location access in your browser settings or search for an area manually.' : 'Could not detect your location. Try searching for a city.'); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  }

  function pickSuggestion(sg) {
    setQuery(sg.title); setShowSuggest(false); setSuggestions([]);
    loadNearby(sg.lat, sg.lon, sg.title);
  }

  async function searchCity(e) {
    e?.preventDefault(); setShowSuggest(false);
    if (!query.trim()) { setError('Enter a city, area, hospital or neighbourhood to search.'); return; }
    if (suggestions.length) { pickSuggestion(suggestions[0]); return; }
    setLoading(true); setError('');
    try { const g = await geocodeFirst(query.trim()); await loadNearby(g.lat, g.lon, g.title); }
    catch (err) { setLoading(false); setError(err.message); }
  }

  async function openPlace(place) {
    setSelected(place); setReviews([]); setReviewLoading(true); setNotice('');
    try { const result = await api(`/reviews/${encodeURIComponent(place.id)}`); setReviews(result.reviews || []); }
    catch { setReviews([]); }
    finally { setReviewLoading(false); }
  }

  async function startNavigation(place) {
    if (!navigator.geolocation) { setLiveError('This browser does not support GPS.'); return; }
    if (!window.isSecureContext) { setLiveError('Live GPS requires HTTPS or localhost. Open LifeLink through localhost or its secure deployed URL.'); return; }
    setRouteLoading(true); setLiveError(''); setRouteCoords([]); setRouteSteps([]);
    try {
      const current = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }));
      const start = [current.coords.latitude, current.coords.longitude]; setNavPosition(start); setGpsSpeed(current.coords.speed);
      const url = `https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${place.lon},${place.lat}?overview=full&geometries=geojson&steps=true`;
      const response = await fetch(url); if (!response.ok) throw new Error('Could not calculate a driving route right now. Try Google Maps directions instead.');
      const data = await response.json(); const result = data.routes?.[0]; if (!result) throw new Error('No driving route was found for this destination.');
      const coords = result.geometry.coordinates.map(([lon, lat]) => [lat, lon]);
      setRouteCoords(coords); setRouteSteps((result.legs?.[0]?.steps || []).map((step, index) => ({ id: index, text: maneuverText(step), distance: step.distance, duration: step.duration, name: step.name })));
      setNavigation({ place, totalDistance: result.distance, totalDuration: result.duration, startedAt: Date.now() });
      setSelected(null);
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
      watchId.current = navigator.geolocation.watchPosition(p => { setNavPosition([p.coords.latitude, p.coords.longitude]); setGpsSpeed(p.coords.speed); setLiveError(''); }, e => setLiveError(e.code === 1 ? 'GPS permission was turned off. Navigation updates have stopped.' : 'GPS signal is temporarily unavailable. Keep the browser open and try moving to an open area.'), { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 });
    } catch (e) { setLiveError(e.code === 1 ? 'Location permission is required to start live navigation.' : e.message || 'Unable to start navigation.'); }
    finally { setRouteLoading(false); }
  }

  function stopNavigation() {
    if (watchId.current !== null) navigator.geolocation?.clearWatch(watchId.current);
    watchId.current = null; setNavigation(null); setRouteCoords([]); setRouteSteps([]); setGpsSpeed(null); setLiveError('');
  }

  async function submitReview(e) {
    e.preventDefault(); if (!selected) return;
    if (!token) { setNotice('Sign in to share feedback about this place.'); return; }
    if (comment.trim().length < 8) { setNotice('Please write at least 8 characters so your feedback is useful.'); return; }
    try { const result = await api('/reviews', { method: 'POST', token, body: { placeId: selected.id, placeName: selected.name, rating, comment: comment.trim() } }); setReviews(current => [result.review, ...current.filter(r => r.user?._id !== user?._id)]); setComment(''); setNotice('Thank you — your feedback has been submitted.'); }
    catch (e) { setNotice(e.message || 'Could not submit your feedback.'); }
  }

  const average = reviews.length ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : 'New';
  return <section className={`explore-page explore-v2`}>
    
    <div className="explore-heading"><div><span className="section-kicker">FIND CARE & GIVE BACK</span><h1>Care is closer than you think<span>.</span></h1><p>Discover real facilities, compare useful details, read community feedback and navigate to your destination with live GPS.</p></div><div className="explore-trust"><ShieldCheck size={17}/> Your precise location is used only after you grant permission.</div></div>
    <div className="explore-search-panel"><form className="explore-search" onSubmit={searchCity} autoComplete="off"><Search size={19}/><input value={query} onChange={e=>{setQuery(e.target.value);setShowSuggest(true)}} onFocus={()=>setShowSuggest(true)} onBlur={()=>setTimeout(()=>setShowSuggest(false),150)} placeholder="Search any city, area, landmark or hospital"/>{query&&<button type="button" className="search-clear" onClick={()=>{setQuery('');setSuggestions([])}} aria-label="Clear search"><X size={15}/></button>}<button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Searching…' : 'Search'}</button>{showSuggest&&query.trim().length>=2&&<ul className="suggest-list">{suggestLoading&&!suggestions.length&&<li className="suggest-note">Searching…</li>}{suggestions.map(sg=><li key={sg.id}><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>pickSuggestion(sg)}><MapPin size={15}/><span><b>{sg.title}</b><small>{sg.sub}</small></span></button></li>)}{!suggestLoading&&!suggestions.length&&<li className="suggest-note">No matches yet — press Search to try anyway</li>}</ul>}</form><div className="explore-controls"><div className="filter-label"><SlidersHorizontal size={15}/> Explore by</div><div className="filter-pills"><button type="button" className={kind==='all'?'active':''} onClick={()=>setKind('all')}>All places</button><button type="button" className={kind==='blood_bank'?'active':''} onClick={()=>setKind('blood_bank')}>Blood banks</button><button type="button" className={kind==='hospital'?'active':''} onClick={()=>setKind('hospital')}>Hospitals</button><button type="button" className={kind==='clinic'?'active':''} onClick={()=>setKind('clinic')}>Clinics</button></div><select value={radius} onChange={e=>{const next=e.target.value;setRadius(next);if(position)loadNearby(position[0],position[1],'selected area',next)}} aria-label="Search radius"><option value="3000">Within 3 km</option><option value="5000">Within 5 km</option><option value="10000">Within 10 km</option><option value="20000">Within 20 km</option></select><button type="button" className="btn btn-outline" onClick={detectLocation} disabled={loading}><LocateFixed size={16}/> Use my location</button></div></div>
    {error && <div className="explore-alert error-box">{error}</div>}{notice && <div className="explore-alert">{notice}</div>}
    {navigation && <section className="live-navigation-panel"><div className="live-navigation-head"><div><span className="live-gps-indicator"><i/> LIVE GPS NAVIGATION</span><h2>Driving to {navigation.place.name}</h2><p>Keep this tab open and allow location access while travelling.</p></div><button className="btn btn-outline" onClick={stopNavigation}><Square size={14}/> Stop navigation</button></div><div className="live-nav-stats"><div><Route/><b>{liveDistance !== null ? `${liveDistance.toFixed(1)} km` : formatDistance(navigation.totalDistance)}</b><small>Distance remaining*</small></div><div><Timer/><b>{formatDuration(navigation.totalDuration)}</b><small>Initial route estimate</small></div><div><Radio/><b>{gpsSpeed != null ? `${Math.round(gpsSpeed * 3.6)} km/h` : navPosition ? 'GPS active' : 'Waiting for GPS'}</b><small>{gpsSpeed != null ? 'Current GPS speed' : 'Live location updates'}</small></div></div>{liveError && <p className="gps-inline-error">{liveError}</p>}<div className="live-nav-actions"><div className="live-nav-action-buttons"><button className="btn btn-outline" onClick={() => startNavigation(navigation.place)} disabled={routeLoading}><Route size={14}/> Recalculate route</button><a className="btn btn-primary" href={googleMapsUrl(navPosition, navigation.place)} target="_blank" rel="noreferrer"><Navigation size={15}/> Open turn-by-turn in Google Maps <ExternalLink size={13}/></a></div><small>*Straight-line live distance to destination; the plotted route is the calculated driving route.</small></div><div className="route-steps"><b>Route instructions</b>{routeSteps.slice(0,7).map((step,i)=><div className="route-step" key={step.id}><span>{i+1}</span><div><b>{step.text}</b><small>{formatDistance(step.distance)} · {formatDuration(step.duration)}</small></div></div>)}</div></section>}
    <div className="explore-layout"><div className="explore-map-card"><div className="explore-map-top"><div><b>Live area map</b><small>{navigation ? 'Driving route and live GPS position' : position ? 'Map centred on your search area' : 'Search a city or use your location to begin'}</small></div><span><span className="map-live-dot"/>{navigation ? 'GPS ROUTE' : 'MAP VIEW'}</span></div><div className="explore-map"><MapContainer center={position || DEFAULT_CENTER} zoom={position ? 13 : 11} scrollWheelZoom preferCanvas zoomAnimation markerZoomAnimation={false} style={{height:'100%',width:'100%'}}><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} keepBuffer={4}/><FitPlaces places={visiblePlaces} center={position} disabled={!!navigation}/><RouteFit route={routeCoords}/>{position && <><Marker position={position} icon={youPin}><Popup>Your selected search location</Popup></Marker><Circle center={position} radius={Number(radius)} pathOptions={{color:'#bd3349',fillColor:'#f5a4ae',fillOpacity:.08}}/></>}{navPosition && navigation && <Marker position={navPosition} icon={youPin}><Popup>Your live GPS position</Popup></Marker>}{navigation && <Marker position={[navigation.place.lat,navigation.place.lon]} icon={destinationPin}><Popup><b>{navigation.place.name}</b><br/>Destination</Popup></Marker>}{routeCoords.length>1 && <Polyline positions={routeCoords} pathOptions={{color:'#bd3349',weight:6,opacity:.88}}/>}{visiblePlaces.map(place=><Marker key={place.id} position={[place.lat,place.lon]} icon={pin} eventHandlers={{click:()=>openPlace(place)}}><Popup><b>{place.name}</b><br/>{place.distance.toFixed(1)} km away</Popup></Marker>)}</MapContainer></div><div className="map-legend"><span><i className="legend-you"/> Your location</span><span><i className="legend-place"/> Listed facilities</span>{navigation && <span><i className="legend-route"/> Driving route</span>}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Map data © OpenStreetMap</a></div></div>
      <div className="explore-results"><div className="explore-results-head"><div><span className="section-kicker">NEAR YOU</span><h2>{visiblePlaces.length ? `${visiblePlaces.length} places to explore` : 'Explore nearby places'}</h2></div><input className="result-filter" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Filter results by name…"/></div>
        {visiblePlaces.length ? <div className="centre-grid">{visiblePlaces.map(place=><article className={`centre-card ${selected?.id===place.id?'selected':''}`} key={place.id}><div className="centre-photo"><img src={placeholderPhoto(place)} alt={`${place.kind.replace('_',' ')} illustration`} loading="lazy" decoding="async" onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src=fallbackArt(place.kind, place.kindIdx||0)}}/><span className="photo-credit"><Camera size={11}/> Sample photo</span><span className="centre-kind">{place.kind.replace('_',' ')}</span></div><div className="centre-card-body"><div className="centre-title-row"><h3>{place.name}</h3><span className="distance-tag"><MapPin size={12}/>{place.distance.toFixed(1)} km</span></div><p className="centre-address">{place.address}</p><div className="centre-meta">{place.hours ? <span><Clock3 size={13}/>{place.hours}</span> : <span><Clock3 size={13}/>Hours not listed</span>}{place.phone && <span><Phone size={13}/>{place.phone}</span>}</div><div className="centre-card-actions"><button className="btn btn-primary" onClick={()=>openPlace(place)}>View details <ChevronRight size={14}/></button><button className="btn btn-outline" onClick={()=>startNavigation(place)} disabled={routeLoading}><Navigation size={14}/> Drive there</button></div></div></article>)}</div> : <div className="explore-empty"><div><MapPin size={25}/></div><h3>No places to show yet</h3><p>Search for a city or neighbourhood, or allow location access to discover listed facilities.</p><button className="btn btn-primary" onClick={detectLocation}><LocateFixed size={15}/> Find places near me</button></div>}
      </div></div>
    {selected && createPortal(<div className="place-detail-backdrop" onClick={()=>setSelected(null)}><section className="place-detail" onClick={e=>e.stopPropagation()}><button className="place-close" onClick={()=>setSelected(null)} aria-label="Close details"><X/></button><img className="place-detail-image" src={placeholderPhoto(selected)} alt={`${selected.kind.replace('_',' ')} illustration`} onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src=fallbackArt(selected.kind, selected.kindIdx||0)}}/><small className="detail-photo-credit">Sample photo — illustrative only, not this exact facility.</small><div className="place-detail-content"><span className="section-kicker">FACILITY INFORMATION</span><h2>{selected.name}</h2><p className="centre-address">{selected.address}</p><div className="place-detail-facts"><span><MapPin size={15}/>{selected.distance.toFixed(1)} km from search point</span><span><Clock3 size={15}/>{selected.hours || 'Opening hours not listed'}</span>{selected.phone && <a href={`tel:${selected.phone}`}><Phone size={15}/>{selected.phone}</a>}{selected.website && <a href={selected.website} target="_blank" rel="noreferrer"><Globe size={15}/>Official website</a>}</div><div className="detail-action-row"><button className="btn btn-primary" onClick={()=>startNavigation(selected)} disabled={routeLoading}><Navigation size={15}/> {routeLoading?'Calculating route…':'Start live GPS drive'}</button><a className="btn btn-outline" href={googleMapsUrl(null,selected)} target="_blank" rel="noreferrer"><Compass size={15}/> Google Maps</a></div><div className="review-section"><div className="review-heading"><div><span className="section-kicker">COMMUNITY FEEDBACK</span><h3>Reviews & experiences</h3></div><div className="review-average"><Star size={16} fill="currentColor"/><b>{average}</b><small>{reviews.length} reviews</small></div></div>{reviewLoading ? <p className="review-empty">Loading feedback…</p> : reviews.length ? <div className="review-list">{reviews.map(r=><article className="review-item" key={r._id}><div className="review-avatar">{r.user?.name?.slice(0,1)?.toUpperCase() || 'U'}</div><div><b>{r.user?.name || 'LifeLink member'}</b><div className="review-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</div><p>{r.comment}</p><small>{new Date(r.createdAt).toLocaleDateString()}</small></div></article>)}</div> : <p className="review-empty">No reviews yet. If you have visited this place, be the first to share helpful feedback.</p>}
        <form className="review-form" onSubmit={submitReview}><label>Your rating</label><div className="rating-picker">{[1,2,3,4,5].map(n=><button type="button" key={n} className={n<=rating?'chosen':''} onClick={()=>setRating(n)} aria-label={`${n} stars`}>★</button>)}</div><label htmlFor="place-review">Share your experience</label><textarea id="place-review" rows="3" maxLength="600" value={comment} onChange={e=>setComment(e.target.value)} placeholder="Was the staff helpful? Was the place easy to find? Share practical details…"/><div className="review-submit-row"><small>{comment.length}/600 · Be respectful and avoid sharing private medical details.</small><button className="btn btn-primary" type="submit"><Send size={14}/> Submit review</button></div>{!token && <small className="review-login-note">You need to sign in before submitting a review.</small>}</form></div><p className="place-disclaimer"><ShieldCheck size={14}/> Listings and facility details come from OpenStreetMap and may be incomplete or outdated. Verify opening hours, services and donation availability directly before travelling.</p></div></section></div>,document.body)}
  </section>;
}
