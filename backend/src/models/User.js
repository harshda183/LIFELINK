import mongoose from 'mongoose';
const userSchema=new mongoose.Schema({
  name:{type:String,required:true,trim:true,minLength:2,maxLength:70},
  email:{type:String,required:true,unique:true,lowercase:true,trim:true},
  password:{type:String,required:true,select:false,minLength:8},
  phone:{type:String,trim:true,required:true},
  city:{type:String,required:true,trim:true,index:true},
  role:{type:String,enum:['donor','hospital','admin'],default:'donor',required:true},
  organization:{type:String,trim:true},
  refreshTokenHash:{type:String,select:false},
  isActive:{type:Boolean,default:true}
},{timestamps:true});
userSchema.index({city:1,role:1});
export default mongoose.model('User',userSchema);
