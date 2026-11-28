import mongoose from 'mongoose';
const bloodInventorySchema=new mongoose.Schema({
 hospital:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},
 bloodGroup:{type:String,enum:['A+','A-','B+','B-','AB+','AB-','O+','O-'],required:true},
 unitsAvailable:{type:Number,required:true,min:0,max:10000,default:0},
},{timestamps:true});
bloodInventorySchema.index({hospital:1,bloodGroup:1},{unique:true});
export default mongoose.model('BloodInventory',bloodInventorySchema);
