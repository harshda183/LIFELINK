import express from 'express';import cors from 'cors';import helmet from 'helmet';import morgan from 'morgan';import cookieParser from 'cookie-parser';
import authRoutes from './src/routes/authRoutes.js';import donorRoutes from './src/routes/donorRoutes.js';import requestRoutes from './src/routes/requestRoutes.js';import inventoryRoutes from './src/routes/inventoryRoutes.js';import reviewRoutes from './src/routes/reviewRoutes.js';import notificationRoutes from './src/routes/notificationRoutes.js';import {notFound,errorHandler} from './src/middleware/errorHandler.js';
const app=express();app.use(helmet());app.use(cors({origin:process.env.NODE_ENV==='production'?(process.env.CLIENT_URL||'http://localhost:5173').split(','):true,credentials:true}));app.use(express.json({limit:'1mb'}));app.use(cookieParser());if(process.env.NODE_ENV!=='production')app.use(morgan('dev'));
app.get('/api/health',(req,res)=>res.json({success:true,message:'LifeLink API is running',time:new Date().toISOString()}));
// Resolve a real Google Places photograph for the exact nearby facility (API key stays on the server).
app.get('/api/places/photo',async(req,res)=>{
  try {
    const {name,lat,lon}=req.query;
    if(!name || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) return res.status(400).json({message:'A facility name and valid coordinates are required.'});
    const key=process.env.GOOGLE_PLACES_API_KEY;
    if(!key) return res.status(503).json({message:'Google Places photo service is not configured.'});
    const search=await fetch('https://places.googleapis.com/v1/places:searchText',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':key,'X-Goog-FieldMask':'places.id,places.displayName,places.formattedAddress,places.photos'},body:JSON.stringify({textQuery:String(name),languageCode:'en',locationBias:{circle:{center:{latitude:Number(lat),longitude:Number(lon)},radius:1500}}})});
    if(!search.ok) return res.status(502).json({message:'Google Places search is temporarily unavailable.'});
    const data=await search.json(); const candidates=data.places||[];
    const clean=v=>String(v||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>2);
    const wanted=clean(name);
    const place=candidates.map(p=>({...p,score:wanted.length?wanted.filter(w=>clean(p.displayName?.text).includes(w)).length/wanted.length:0})).sort((a,b)=>b.score-a.score)[0];
    if(!place || place.score<0.5 || !place.photos?.length) return res.json({imageUrl:null});
    const photo=place.photos[0];
    const photoResponse=await fetch(`https://places.googleapis.com/v1/${photo.name}/media?maxWidthPx=1200&skipHttpRedirect=true`,{headers:{'X-Goog-Api-Key':key}});
    if(!photoResponse.ok) return res.json({imageUrl:null});
    const photoData=await photoResponse.json();
    res.set('Cache-Control','public, max-age=86400');
    return res.json({imageUrl:photoData.photoUri||null,photoSource:'Google Places',photoCredit:(photo.authorAttributions||[]).map(a=>a.displayName).filter(Boolean).join(', ')||'Google Maps contributor',photoLink:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}&query_place_id=${encodeURIComponent(place.id)}`});
  } catch { return res.status(500).json({message:'Could not retrieve a facility photograph.'}); }
});app.use('/api/auth',authRoutes);app.use('/api/donors',donorRoutes);app.use('/api/requests',requestRoutes);app.use('/api/inventory',inventoryRoutes);app.use('/api/reviews',reviewRoutes);app.use('/api/notifications',notificationRoutes);app.use(notFound);app.use(errorHandler);export default app;
