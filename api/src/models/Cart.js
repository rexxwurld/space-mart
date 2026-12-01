const { Schema, model } = require('mongoose');
module.exports = model('Cart', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  items: [{ _id: false, product: { type: Schema.Types.ObjectId, ref: 'Product' }, variantId: Schema.Types.ObjectId, qty: { type: Number, min: 1 } }],
}, { timestamps: true }));
