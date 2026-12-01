const { Schema, model } = require('mongoose');
module.exports = model('VendorApplication', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  businessName: { type: String, required: true },
  categories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
  description: String, location: String, contactPhone: String, whatsapp: String,
  socialLinks: [String],
  documents: [{ _id: false, url: String, type: { type: String, enum: ['id', 'business', 'other'], default: 'other' } }],
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'needs_info'], default: 'pending', index: true },
  reviewer: { type: Schema.Types.ObjectId, ref: 'User' }, reviewNotes: String, reviewedAt: Date,
}, { timestamps: true }));
