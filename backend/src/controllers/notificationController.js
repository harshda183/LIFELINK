import Notification from '../models/Notification.js';
import Donor from '../models/Donor.js';
import BloodRequest from '../models/BloodRequest.js';
import {asyncHandler} from '../utils/asyncHandler.js';
// Alerts are normally created when a hospital posts a request. A donor who registered (or
// whose alert failed) AFTER the request was posted would see an empty page, so we backfill
// alerts for every open, same-blood-group request that does not have one yet.
async function backfillAlerts(userId){
 const donor=await Donor.findOne({user:userId});if(!donor)return;
 const open=await BloodRequest.find({bloodGroup:donor.bloodGroup,status:{$in:['open','partially_fulfilled']},requiredBy:{$gt:new Date()}}).sort({createdAt:-1}).limit(50);
 await Promise.all(open.map(r=>Notification.findOneAndUpdate({user:userId,request:r._id},{$setOnInsert:{title:`${r.bloodGroup} blood needed · ${r.urgency} priority`,message:`${r.hospitalName} needs ${r.units} unit(s) in ${r.city}. Please respond if you are available.`,responseStatus:'pending',readAt:null}},{upsert:true,new:true,setDefaultsOnInsert:true}).catch(()=>null)));
}
export const myNotifications=asyncHandler(async(req,res)=>{
 await backfillAlerts(req.user._id).catch(e=>console.error('Alert backfill failed',e.message));
 const notifications=(await Notification.find({user:req.user._id}).populate({path:'request',select:'bloodGroup units city urgency requiredBy hospitalName status patientNote'}).sort({createdAt:-1}).limit(100)).filter(n=>n.request);
 res.json({success:true,notifications,unread:notifications.filter(n=>!n.readAt).length});
});
export const markNotificationRead=asyncHandler(async(req,res)=>{
 const notification=await Notification.findOneAndUpdate({_id:req.params.id,user:req.user._id,readAt:null},{readAt:new Date()},{new:true});
 if(!notification)return res.status(404).json({success:false,message:'Notification not found or already read'});
 res.json({success:true,notification});
});
