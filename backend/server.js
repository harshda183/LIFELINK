import 'dotenv/config';
import http from 'http';import {Server} from 'socket.io';
import jwt from 'jsonwebtoken';import app from './app.js';
import connectDB from './src/config/db.js';
const server=http.createServer(app);
const io=new Server(server,{cors:{origin:process.env.NODE_ENV==='production'?(process.env.CLIENT_URL||'http://localhost:5173').split(','):true,methods:['GET','POST','PATCH']}});
io.use((socket,next)=>{try{const token=socket.handshake.auth?.token;if(!token)return next(new Error('Authentication required'));const p=jwt.verify(token,process.env.JWT_ACCESS_SECRET);socket.userId=p.sub;next();}catch{next(new Error('Invalid socket token'));}});
io.on('connection',socket=>{socket.join(`user:${socket.userId}`);socket.on('disconnect',()=>{});});app.set('io',io);
for(const k of ['MONGODB_URI','JWT_ACCESS_SECRET','JWT_REFRESH_SECRET'])if(!process.env[k]){console.error(`Missing ${k}. Copy backend/.env.example to backend/.env and fill it in.`);process.exit(1)}
const PORT=process.env.PORT||5000;connectDB().then(()=>server.listen(PORT,()=>console.log(`LifeLink API listening on ${PORT}`))).catch(err=>{console.error('Startup failed (is MongoDB running?):',err.message);process.exit(1)});
