import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Donor from '../models/Donor.js';
import {signAccess,signRefresh} from '../utils/tokens.js';
import {asyncHandler} from '../utils/asyncHandler.js';
const publicUser=u=>({id:u._id,name:u.name,email:u.email,phone:u.phone,city:u.city,role:u.role,organization:u.organization||''});
export const register=asyncHandler(async(req,res)=>{
  const {name,email,password,phone,city,role='donor',organization,bloodGroup,lastDonationDate}=req.body;
  if(!name||!email||!password||!phone||!city) return res.status(400).json({success:false,message:'Name, email, password, phone and city are required'});
  if(!['donor','hospital'].includes(role)) return res.status(400).json({success:false,message:'Choose donor or hospital registration'});
  if(password.length<8) return res.status(400).json({success:false,message:'Password must contain at least 8 characters'});
  if(role==='donor'&&!bloodGroup) return res.status(400).json({success:false,message:'Blood group is required for donors'});
  const user=await User.create({name,email,password:await bcrypt.hash(password,12),phone,city,role,organization});
  if(role==='donor') await Donor.create({user:user._id,bloodGroup,lastDonationDate:lastDonationDate||null});
  const accessToken=signAccess(user),refreshToken=signRefresh(user);
  user.refreshTokenHash=await bcrypt.hash(refreshToken,10); await user.save();
  res.status(201).json({success:true,user:publicUser(user),accessToken,refreshToken});
});
export const login=asyncHandler(async(req,res)=>{
  const {email,password}=req.body;
  const user=await User.findOne({email}).select('+password');
  if(!user||!user.isActive||!(await bcrypt.compare(password||'',user.password))) return res.status(401).json({success:false,message:'Invalid email or password'});
  const accessToken=signAccess(user),refreshToken=signRefresh(user);
  user.refreshTokenHash=await bcrypt.hash(refreshToken,10); await user.save();
  res.json({success:true,user:publicUser(user),accessToken,refreshToken});
});
export const refresh=asyncHandler(async(req,res)=>{
  const {refreshToken}=req.body;if(!refreshToken) return res.status(401).json({success:false,message:'Refresh token required'});
  let payload;try{payload=jwt.verify(refreshToken,process.env.JWT_REFRESH_SECRET)}catch{return res.status(401).json({success:false,message:'Invalid refresh token'});}
  const user=await User.findById(payload.sub).select('+refreshTokenHash');
  if(!user?.refreshTokenHash||!(await bcrypt.compare(refreshToken,user.refreshTokenHash))) return res.status(401).json({success:false,message:'Refresh token revoked'});
  const nextRefresh=signRefresh(user);user.refreshTokenHash=await bcrypt.hash(nextRefresh,10);await user.save();
  res.json({success:true,accessToken:signAccess(user),refreshToken:nextRefresh,user:publicUser(user)});
});
export const logout=asyncHandler(async(req,res)=>{const u=await User.findById(req.user._id).select('+refreshTokenHash');u.refreshTokenHash=undefined;await u.save();res.json({success:true,message:'Logged out'});});
export const me=asyncHandler(async(req,res)=>{res.json({success:true,user:publicUser(req.user)});});
