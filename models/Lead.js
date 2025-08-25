const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const LeadSchema = new mongoose.Schema({
  first_name: String,
  last_name: String,
  email: { type: String, unique: true },
  phone: String,
  company: String,
  city: String,
  state: String,
  source: { type: String, enum: ["website", "facebook_ads", "google_ads", "referral", "events", "other"] },
  status: { type: String, enum: ["new", "contacted", "qualified", "lost", "won"], default: "new" },
  score: { type: Number, default: 0 },
  lead_value: Number,
  last_activity_at: Date,
  is_qualified: { type: Boolean, default: false },
}, { timestamps: true });

const Lead = mongoose.model('Lead',LeadSchema);
module.exports = Lead;