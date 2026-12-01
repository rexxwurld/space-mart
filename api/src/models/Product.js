const { Schema, model } = require('mongoose');
const s = new Schema({
  shop: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  title: { type: String, required: true }, slug: { type: String, required: true, unique: true },
  description: String, images: [String], sku: String,
  price: { type: Number, required: true, min: 0, validate: Number.isInteger }, // kobo
  compareAtPrice: { type: Number, min: 0, validate: Number.isInteger },
  stock: { type: Number, default: 0, min: 0 }, // used when the product has no variants
  variants: [{ label: { type: String, required: true }, sku: String, price: { type: Number, min: 0, validate: Number.isInteger }, stock: { type: Number, default: 0, min: 0 } }],
  status: { type: String, enum: ['draft', 'pending_review', 'active', 'rejected', 'out_of_stock'], default: 'pending_review', index: true },
  rejectionReason: String,
  rating: { avg: { type: Number, default: 0 }, count: { type: Number, default: 0 } }, // kept in sync by services/reviews.js
}, { timestamps: true });
s.index({ title: 'text', description: 'text' }, { weights: { title: 5, description: 1 } });
s.index({ status: 1, category: 1, createdAt: -1 }); s.index({ shop: 1, status: 1 }); s.index({ 'rating.avg': -1, 'rating.count': -1 });
module.exports = model('Product', s);
