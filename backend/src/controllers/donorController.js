import Donor from '../models/Donor.js';
import {asyncHandler} from '../utils/asyncHandler.js';
export const myDonorProfile=asyncHandler(async(req,res)=>{const donor=await Donor.findOne({user:req.user._id}).populate('user','name email phone city');if(!donor)return res.status(404).json({success:false,message:'Donor profile not found'});res.json({success:true,donor});});
export const updateDonorProfile=asyncHandler(async(req,res)=>{
 const donor=await Donor.findOne({user:req.user._id});if(!donor)return res.status(404).json({success:false,message:'Donor profile not found'});
 const {bloodGroup,lastDonationDate,available,notes}=req.body;
 if(bloodGroup)donor.bloodGroup=bloodGroup;if(lastDonationDate!==undefined)donor.lastDonationDate=lastDonationDate||null;if(available!==undefined)donor.available=Boolean(available);if(notes!==undefined)donor.notes=notes;
 await donor.save();res.json({success:true,donor});
});
