import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './src/models/User.js';
import Donor from './src/models/Donor.js';
import BloodRequest from './src/models/BloodRequest.js';

await mongoose.connect(process.env.MONGODB_URI);
const pw = await bcrypt.hash('Password123', 12);
async function user(data) {
  return (await User.findOne({ email: data.email })) || User.create({ ...data, password: pw });
}
const hospital = await user({ name: 'City General Hospital', email: 'hospital@lifelink.test', phone: '9000000001', city: 'Delhi', role: 'hospital', organization: 'City General Hospital' });
const donorUser = await user({ name: 'Demo Donor', email: 'donor@lifelink.test', phone: '9000000002', city: 'Delhi', role: 'donor' });
await user({ name: 'Admin', email: 'admin@lifelink.test', phone: '9000000003', city: 'Delhi', role: 'admin' });
if (!(await Donor.findOne({ user: donorUser._id }))) await Donor.create({ user: donorUser._id, bloodGroup: 'O+' });

await BloodRequest.deleteMany({ hospital: hospital._id });
const day = 86400000;
const rows = [['O+', 3, 'Delhi', 'critical', 1], ['A+', 2, 'Delhi', 'urgent', 2], ['B-', 1, 'Noida', 'routine', 5], ['O+', 2, 'Gurgaon', 'urgent', 3]];
for (const [bloodGroup, units, city, urgency, d] of rows) {
  await BloodRequest.create({ hospital: hospital._id, hospitalName: 'City General Hospital', bloodGroup, units, city, urgency, requiredBy: new Date(Date.now() + d * day), patientNote: 'Demo request' });
}
console.log('Seeded. Log in with donor@lifelink.test / hospital@lifelink.test / admin@lifelink.test  (password: Password123)');
await mongoose.disconnect();
