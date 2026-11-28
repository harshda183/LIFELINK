// Fast helpers for place search, nearby lookup and placeholder photos.
const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter'
];

export function distanceKm(a, b, c, d) {
  const rad = n => n * Math.PI / 180;
  const x = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

// ---- Autocomplete (Photon is built for type-ahead and is much quicker than Nominatim) ----
export async function suggestPlaces(q, signal) {
  const res = await fetch(`https://photon.komoot.io/api/?limit=6&lang=en&q=${encodeURIComponent(q)}`, { signal });
  if (!res.ok) throw new Error('suggest failed');
  const data = await res.json();
  return (data.features || []).map((f, i) => {
    const p = f.properties || {};
    const title = p.name || p.street || p.city || 'Place';
    const sub = [p.district || p.suburb, p.city !== title ? p.city : '', p.state, p.country].filter(Boolean).join(', ');
    return { id: `${p.osm_id || i}-${i}`, title, sub, lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] };
  });
}

export async function geocodeFirst(q) {
  try {
    const s = await suggestPlaces(q);
    if (s.length) return s[0];
  } catch { /* fall through to Nominatim */ }
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`);
  if (!res.ok) throw new Error('Location search is temporarily unavailable.');
  const r = await res.json();
  if (!r.length) throw new Error('We could not find that place. Try a nearby city or area name.');
  return { title: r[0].display_name.split(',')[0], sub: r[0].display_name.split(',').slice(1, 3).join(','), lat: Number(r[0].lat), lon: Number(r[0].lon) };
}

// ---- Nearby facilities: one light query, mirrors raced in parallel, cached ----
const cache = new Map();
export async function fetchNearby(lat, lon, radius) {
  const key = `${lat.toFixed(3)},${lon.toFixed(3)},${radius}`;
  if (cache.has(key)) return cache.get(key);
  try {
    const hit = sessionStorage.getItem('ll_near2_' + key);
    if (hit) { const v = JSON.parse(hit); cache.set(key, v); return v; }
  } catch { /* ignore */ }
  const q = `[out:json][timeout:12];(nwr(around:${radius},${lat},${lon})[amenity~"^(hospital|clinic|blood_bank)$"];nwr(around:${radius},${lat},${lon})[healthcare~"^(hospital|clinic|blood_donation)$"];);out center tags 80;`;
  const controllers = OVERPASS.map(() => new AbortController());
  const data = await Promise.any(OVERPASS.map(async (url, i) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: 'data=' + encodeURIComponent(q), signal: controllers[i].signal });
    if (!r.ok) throw new Error('busy');
    const j = await r.json();
    controllers.forEach((c, k) => { if (k !== i) c.abort(); });
    return j;
  })).catch(() => { throw new Error('The nearby places service is busy. Please try again in a moment.'); });

  const places = (data.elements || []).map(item => {
    const t = item.tags || {};
    const la = item.lat ?? item.center?.lat, lo = item.lon ?? item.center?.lon;
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return null;
    const v = `${t.amenity || ''} ${t.healthcare || ''} ${t.name || ''}`.toLowerCase();
    const kind = v.includes('blood') ? 'blood_bank' : v.includes('hospital') ? 'hospital' : 'clinic';
    const name = t.name || t['name:en'] || (kind === 'blood_bank' ? 'Blood donation facility' : kind === 'hospital' ? 'Hospital' : 'Healthcare centre');
    const address = [t['addr:housenumber'], t['addr:street'], t['addr:suburb'], t['addr:city'] || t['addr:town']].filter(Boolean).join(', ') || 'Address not listed — use the map pin for directions';
    const direct = t.image && /^https?:\/\//i.test(t.image) ? t.image : '';
    return { id: `${item.type}-${item.id}`, name, kind, lat: la, lon: lo, address, phone: t.phone || t['contact:phone'] || '', website: t.website || t['contact:website'] || '', hours: t.opening_hours || '', distance: distanceKm(lat, lon, la, lo), osmImage: direct, named: !!t.name };
  }).filter(Boolean).sort((a, b) => (b.named - a.named) * 0 + a.distance - b.distance);
  const counters = {};
  places.forEach(pl => { counters[pl.kind] = (counters[pl.kind] || 0); pl.kindIdx = counters[pl.kind]++; });
  cache.set(key, places);
  try { sessionStorage.setItem('ll_near2_' + key, JSON.stringify(places)); } catch { /* quota */ }
  return places;
}

// ---- Placeholder photos (illustrative, not the real facility) ----
const U = id => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=70`;
const PHOTOS = {
  hospital: ['photo-1519494026892-80bbd2d6fd0d','photo-1586773860418-d37222d8fce3','photo-1538108149393-fbbd81895907','photo-1587351021759-3e566b6af7cc','photo-1516549655169-df83a0774514','photo-1579684385127-1ef15d508118','photo-1551076805-e1869033e561','photo-1504813184591-01572f98c85f','photo-1512678080530-7760d81faba6','photo-1530026186672-2cd00ffc50fe','photo-1631248055158-edec7a3c072b'].map(U),
  clinic: ['photo-1576091160399-112ba8d25d1d','photo-1631217868264-e5b90bb7e133','photo-1666214280557-f1b5022eb634','photo-1629909613654-28e377c37b09','photo-1612349317150-e413f6a5b16d','photo-1584515933487-779824d29309','photo-1622253692010-333f2da6031d','photo-1581594693702-fbdc51b2763b','photo-1559757148-5c350d0d3c56','photo-1588776814546-1ffcf47267a5'].map(U),
  blood_bank: ['photo-1615461066841-6116e61058f4','photo-1579154204601-01588f351e67','photo-1536856136534-bb679c52a9aa','photo-1615461065929-4f8ffed6ca40','photo-1615461066159-fea0960485d5','photo-1583324113626-70df0f4deaab','photo-1618498082410-b4aa22193b38'].map(U)
};
const COLORS = { hospital: ['#a81732', '#e55b75'], clinic: ['#7a2b5a', '#d97aa6'], blood_bank: ['#8c1230', '#f08a9b'] };
export function fallbackArt(kind, n = 0) {
  const [a0, b0] = COLORS[kind] || COLORS.hospital;
  const hues = [[a0, b0], ['#b3203f', '#f27a8e'], ['#6e2a5e', '#e08ab0'], ['#9a1b35', '#f4a0a8'], ['#7d2340', '#ee8fa3']];
  const [a, b] = hues[n % hues.length];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 900 520'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='900' height='520' fill='url(#g)'/><circle cx='740' cy='90' r='170' fill='#fff' opacity='.08'/><circle cx='120' cy='460' r='140' fill='#fff' opacity='.08'/><rect x='410' y='190' width='80' height='140' rx='14' fill='#fff' opacity='.92'/><rect x='380' y='220' width='140' height='80' rx='14' fill='#fff' opacity='.92'/><rect x='432' y='205' width='36' height='110' rx='6' fill='${a}'/><rect x='397' y='240' width='106' height='36' rx='6' fill='${a}'/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
export function placeholderPhoto(place) {
  if (place.osmImage) return place.osmImage;
  const list = PHOTOS[place.kind] || PHOTOS.hospital;
  let i = place.kindIdx;
  if (!Number.isInteger(i)) { i = 0; for (const ch of String(place.id)) i = (i * 31 + ch.charCodeAt(0)) >>> 0; }
  return list[i % list.length];
}
