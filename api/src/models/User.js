const { Schema, model } = require('mongoose');
const ROLES = ['buyer', 'vendor', 'admin_moderator', 'admin_operations', 'super_admin'];
const s = new Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true },
  email: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ROLES, default: 'buyer', index: true },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  refreshTokens: [{ _id: false, hash: String, expiresAt: Date }], // sha256 of the opaque token
  passwordReset: { hash: String, expiresAt: Date },
}, { timestamps: true });
s.set('toJSON', { transform: (_d, r) => { delete r.passwordHash; delete r.refreshTokens; delete r.passwordReset; delete r.__v; return r; } });
module.exports = model('User', s); module.exports.ROLES = ROLES;
