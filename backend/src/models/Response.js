import mongoose from 'mongoose';
const responseSchema=new mongoose.Schema({
  request:{type:mongoose.Schema.Types.ObjectId,ref:'BloodRequest',required:true},
  donor:{type:mongoose.Schema.Types.ObjectId,ref:'Donor',required:true},
  status:{type:String,enum:['accepted','declined','withdrawn'],required:true},
  message:{type:String,maxLength:250,default:''}
},{timestamps:true});
responseSchema.index({request:1,donor:1},{unique:true});
export default mongoose.model('Response',responseSchema);
