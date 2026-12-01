const { Schema, model } = require('mongoose');
module.exports = model('AuditLog', new Schema({
  actor: { type: Schema.Types.ObjectId, ref: 'User', index: true }, action: { type: String, index: true }, entity: String, entityId: String, meta: Object, ip: String,
}, { timestamps: { createdAt: true, updatedAt: false } }));
