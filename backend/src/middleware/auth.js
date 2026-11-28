import jwt from 'jsonwebtoken';
import User from '../models/User.js';
export async function protect(req,res,next){
  try{
    const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
    if(!token) return res.status(401).json({success:false,message:'Authentication required'});
    const payload=jwt.verify(token,process.env.JWT_ACCESS_SECRET);
    const user=await User.findById(payload.sub);
    if(!user||!user.isActive) return res.status(401).json({success:false,message:'Account unavailable'});
    req.user=user; next();
  }catch(e){ return res.status(401).json({success:false,message:'Invalid or expired access token'}); }
}
export const allowRoles=(...roles)=>(req,res,next)=>roles.includes(req.user.role)?next():res.status(403).json({success:false,message:'You do not have permission for this action'});
