import mongoose from 'mongoose';
const notificationSchema=new mongoose.Schema({
 user:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},
 request:{type:mongoose.Schema.Types.ObjectId,ref:'BloodRequest',required:true},
 type:{type:String,enum:['blood_request'],default:'blood_request'},
 title:{type:String,required:true},message:{type:String,required:true},
 readAt:{type:Date,default:null}, responseStatus:{type:String,enum:['pending','accepted','declined'],default:'pending'}
},{timestamps:true});
notificationSchema.index({user:1,createdAt:-1});
notificationSchema.index({user:1,request:1},{unique:true});
export default mongoose.model('Notification',notificationSchema);
