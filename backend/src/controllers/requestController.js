import BloodRequest from '../models/BloodRequest.js';
import Donor from '../models/Donor.js';
import Response from '../models/Response.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import {asyncHandler} from '../utils/asyncHandler.js';
const io=req=>req.app.get('io');
export const createRequest=asyncHandler(async(req,res)=>{
 const {bloodGroup,units,city,urgency='routine',requiredBy,patientNote=''}=req.body;
 if(!bloodGroup||!units||!city||!requiredBy)return res.status(400).json({success:false,message:'Blood group, units, city and required-by date are required'});
 if(new Date(requiredBy)<=new Date())return res.status(400).json({success:false,message:'Required-by date must be in the future'});
 const request=await BloodRequest.create({hospital:req.user._id,hospitalName:req.user.organization||req.user.name,bloodGroup,units,city,urgency,requiredBy,patientNote});
 const days=Number(process.env.DONATION_ELIGIBILITY_DAYS||90); // informational setting only
 // Alert matching is blood-group-only for the demo. Do not use city or the
 // availability toggle to hide community requests; donors may browse the public
 // board and respond. Eligibility and compatibility must be checked by a blood bank.
 const normalizedGroup=String(bloodGroup).trim().toUpperCase();
 const candidates=await Donor.find({bloodGroup:normalizedGroup}).populate('user','_id city');
 const matchingDonors=candidates.filter(d=>d.user);
 request.matchedDonors=matchingDonors.map(d=>d._id);await request.save();
 // Persist each notification independently with upsert (avoids duplicate-key insertMany
 // failures silently losing the alert inbox entries).
 const notificationResults=await Promise.all(matchingDonors.map(d=>Notification.findOneAndUpdate(
   {user:d.user._id,request:request._id},
   {$setOnInsert:{title:`${bloodGroup} blood needed · ${urgency} priority`,message:`${request.hospitalName} needs ${units} unit(s) in ${city}. Please respond if you are available.`,responseStatus:'pending',readAt:null}},
   {upsert:true,new:true,setDefaultsOnInsert:true}
 ).then(()=>true).catch(err=>{console.error('Notification save failed for donor',String(d.user._id),err.message);return false;})));
 const payload={requestId:request._id,bloodGroup,units,city,urgency,hospitalName:request.hospitalName,requiredBy:request.requiredBy};
 for(const d of matchingDonors){io(req).to(`user:${d.user._id}`).emit('blood:alert',payload);}
 res.status(201).json({success:true,request,matchedDonors:matchingDonors.length,notificationsSaved:notificationResults.filter(Boolean).length,eligibilityDays:days,matchingRule:'same blood group for alerts; all open requests visible on community board'});
});
export const listRequests=asyncHandler(async(req,res)=>{
 const q={status:{$in:['open','partially_fulfilled']}};if(req.query.bloodGroup)q.bloodGroup=req.query.bloodGroup;if(req.query.city)q.city=new RegExp(req.query.city,'i');
 if(req.user.role==='hospital')q.hospital=req.user._id;
 // Community board: show every active hospital request to registered donors.
 // Alert matching is separate from board visibility, so a donor can still browse
 // requests even if profile matching or a notification delivery failed.
 if(req.user.role==='donor'){const donor=await Donor.findOne({user:req.user._id});if(!donor)return res.status(403).json({success:false,message:'Donor profile not found. Please complete donor registration.'});}
 const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(30,Number(req.query.limit)||10);
 const [requests,total]=await Promise.all([BloodRequest.find(q).populate('hospital','name organization city').sort({createdAt:-1}).skip((page-1)*limit).limit(limit),BloodRequest.countDocuments(q)]);
 res.json({success:true,requests,pagination:{page,limit,total,pages:Math.ceil(total/limit)}});
});
export const myRequests=asyncHandler(async(req,res)=>{
 const requests=await BloodRequest.find({hospital:req.user._id}).sort({createdAt:-1}).limit(100);
 res.json({success:true,requests});
});
export const getRequest=asyncHandler(async(req,res)=>{const request=await BloodRequest.findById(req.params.id).populate('hospital','name organization city');if(!request)return res.status(404).json({success:false,message:'Request not found'});res.json({success:true,request});});
export const updateRequestStatus=asyncHandler(async(req,res)=>{const request=await BloodRequest.findById(req.params.id);if(!request)return res.status(404).json({success:false,message:'Request not found'});if(req.user.role!=='admin'&&String(request.hospital)!==String(req.user._id))return res.status(403).json({success:false,message:'Not your request'});if(!['cancelled','fulfilled','open'].includes(req.body.status))return res.status(400).json({success:false,message:'Invalid status'});request.status=req.body.status;await request.save();io(req).emit('request:updated',{requestId:request._id,status:request.status});res.json({success:true,request});});
export const respondToRequest=asyncHandler(async(req,res)=>{
 const donor=await Donor.findOne({user:req.user._id});if(!donor)return res.status(403).json({success:false,message:'Only registered donors can respond'});
 const request=await BloodRequest.findById(req.params.id);if(!request||!['open','partially_fulfilled'].includes(request.status))return res.status(404).json({success:false,message:'Active request not found'});
 // Community-board responses are open to registered donors. Matching is a discovery
 // aid only; a qualified blood bank must verify compatibility/eligibility.

 const {status,message=''}=req.body;if(!['accepted','declined'].includes(status))return res.status(400).json({success:false,message:'Response must be accepted or declined'});
 const response=await Response.findOneAndUpdate({request:request._id,donor:donor._id},{status,message},{new:true,upsert:true,runValidators:true});
 await Notification.findOneAndUpdate({user:req.user._id,request:request._id},{responseStatus:status,readAt:new Date()}).catch(()=>{});
 io(req).to(`user:${request.hospital}`).emit('response:new',{requestId:request._id,donorName:req.user.name,status,bloodGroup:donor.bloodGroup});
 res.status(201).json({success:true,response});
});
export const myResponses=asyncHandler(async(req,res)=>{const donor=await Donor.findOne({user:req.user._id});if(!donor)return res.json({success:true,responses:[]});const responses=await Response.find({donor}).populate('request').sort({createdAt:-1});res.json({success:true,responses});});
export const stats=asyncHandler(async(req,res)=>{
 const [byGroup,requestsByGroup,byStatus,totalDonors,totalRequests,openRequests]=await Promise.all([
  Donor.aggregate([{$group:{_id:'$bloodGroup',donors:{$sum:1},available:{$sum:{$cond:['$available',1,0]}}}},{$sort:{_id:1}}]),
  BloodRequest.aggregate([{$group:{_id:'$bloodGroup',requests:{$sum:1},unitsRequested:{$sum:'$units'},openRequests:{$sum:{$cond:[{$in:['$status',['open','partially_fulfilled']]},1,0]}}}},{$sort:{_id:1}}]),
  BloodRequest.aggregate([{$group:{_id:'$status',count:{$sum:1}}}]),Donor.countDocuments(),BloodRequest.countDocuments(),BloodRequest.countDocuments({status:{$in:['open','partially_fulfilled']}})
 ]);
 res.json({success:true,stats:{totalDonors,totalRequests,openRequests,byGroup,requestsByGroup,byStatus}});
});
export const matchedDonors=asyncHandler(async(req,res)=>{const request=await BloodRequest.findById(req.params.id);if(!request)return res.status(404).json({success:false,message:'Request not found'});if(req.user.role!=='admin'&&String(request.hospital)!==String(req.user._id))return res.status(403).json({success:false,message:'Not your request'});const donors=await Donor.find({_id:{$in:request.matchedDonors}}).populate('user','name phone city');res.json({success:true,donors});});
