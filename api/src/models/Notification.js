const { Schema, model } = require('mongoose');
module.exports = model('Notification', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: String, title: String, body: String, whatsappLink: String, readAt: Date,
}, { timestamps: { createdAt: true, updatedAt: false } }));
