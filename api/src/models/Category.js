const { Schema, model } = require('mongoose');
module.exports = model('Category', new Schema({
  name: { type: String, required: true, unique: true },
  slug: { type: String, required: true, unique: true },
  parent: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
  commissionRate: { type: Number, min: 0, max: 1, default: null }, // null = platform default
}, { timestamps: true }));
