import BloodInventory from '../models/BloodInventory.js';
import {asyncHandler} from '../utils/asyncHandler.js';
const groups=['A+','A-','B+','B-','AB+','AB-','O+','O-'];
export const getInventory=asyncHandler(async(req,res)=>{
 const inventory=await BloodInventory.find({hospital:req.user._id}).sort({bloodGroup:1});
 const updatedAt=inventory.reduce((latest,row)=>!latest||row.updatedAt>latest?row.updatedAt:latest,null);
 res.json({success:true,inventory,updatedAt});
});
export const saveInventory=asyncHandler(async(req,res)=>{
 const rows=req.body.inventory;
 if(!Array.isArray(rows)||rows.length!==8)return res.status(400).json({success:false,message:'Submit all eight blood groups.'});
 const seen=new Set();
 for(const row of rows){if(!groups.includes(row.bloodGroup)||seen.has(row.bloodGroup)||!Number.isInteger(Number(row.unitsAvailable))||Number(row.unitsAvailable)<0||Number(row.unitsAvailable)>10000)return res.status(400).json({success:false,message:'Each blood group must have one whole-number stock value between 0 and 10000.'});seen.add(row.bloodGroup)}
 const operations=rows.map(row=>({updateOne:{filter:{hospital:req.user._id,bloodGroup:row.bloodGroup},update:{$set:{unitsAvailable:Number(row.unitsAvailable)}},upsert:true}}));
 await BloodInventory.bulkWrite(operations);
 const inventory=await BloodInventory.find({hospital:req.user._id}).sort({bloodGroup:1});
 res.json({success:true,inventory,updatedAt:new Date()});
});
