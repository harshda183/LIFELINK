import mongoose from 'mongoose';
const bloodRequestSchema=new mongoose.Schema({
  hospital:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},
  hospitalName:{type:String,required:true,trim:true},
  bloodGroup:{type:String,enum:['A+','A-','B+','B-','AB+','AB-','O+','O-'],required:true,index:true},
  units:{type:Number,required:true,min:1,max:20},
  city:{type:String,required:true,trim:true,index:true},
  urgency:{type:String,enum:['routine','urgent','critical'],default:'routine'},
  requiredBy:{type:Date,required:true},
  patientNote:{type:String,maxLength:500,default:''},
  status:{type:String,enum:['open','partially_fulfilled','fulfilled','cancelled','expired'],default:'open',index:true},
  matchedDonors:[{type:mongoose.Schema.Types.ObjectId,ref:'Donor'}]
},{timestamps:true});
bloodRequestSchema.index({bloodGroup:1,city:1,status:1,createdAt:-1});
export default mongoose.model('BloodRequest',bloodRequestSchema);
