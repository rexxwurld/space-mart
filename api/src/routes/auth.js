const router = require('express').Router(), crypto = require('crypto');
const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken'), { z } = require('zod');
const User = require('../models/User'), cfg = require('../config');
const { authenticate } = require('../middleware/auth'); const { notify } = require('../services/notify');
const { wrap, normalizePhone } = require('../utils/helpers'); const { httpError } = require('../utils/errors');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const access = (u) => jwt.sign({ sub: u.id, role: u.role }, cfg.jwtSecret, { expiresIn: cfg.jwtExpires });
// Refresh tokens are opaque random strings; only their hash is stored. Max 5 live sessions per user.
async function issue(user) {
  const refresh = crypto.randomBytes(48).toString('hex');
  const live = (user.refreshTokens || []).filter((t) => t.expiresAt > new Date()).slice(-4);
  user.refreshTokens = [...live, { hash: sha(refresh), expiresAt: new Date(Date.now() + cfg.refreshDays * 86400000) }];
  await user.save();
  return { token: access(user), refreshToken: refresh, user };
}
const phoneOf = (raw) => { const p = normalizePhone(raw); if (!p) throw httpError(400, 'Invalid Nigerian phone number'); return p; };
const pw = z.string().min(8).max(100);

router.post('/register', wrap(async (req, res) => {
  const b = z.object({ name: z.string().min(2).max(80), phone: z.string(), email: z.string().email().optional(), password: pw }).parse(req.body);
  const user = await User.create({ name: b.name, phone: phoneOf(b.phone), email: b.email, passwordHash: await bcrypt.hash(b.password, 12), role: 'buyer' });
  res.status(201).json(await issue(user));
}));
router.post('/login', wrap(async (req, res) => {
  const b = z.object({ identifier: z.string(), password: z.string() }).parse(req.body);
  const q = b.identifier.includes('@') ? { email: b.identifier.toLowerCase() } : { phone: normalizePhone(b.identifier) };
  const user = q.phone === null ? null : await User.findOne(q);
  if (!user || !(await bcrypt.compare(b.password, user.passwordHash)) || user.status !== 'active') return res.status(401).json({ error: 'Wrong login details' });
  res.json(await issue(user));
}));
router.post('/refresh', wrap(async (req, res) => {
  const { refreshToken } = z.object({ refreshToken: z.string().min(20) }).parse(req.body), h = sha(refreshToken);
  const user = await User.findOne({ 'refreshTokens.hash': h });
  const t = user && user.refreshTokens.find((x) => x.hash === h);
  if (!user || user.status !== 'active' || t.expiresAt < new Date()) return res.status(401).json({ error: 'Session expired, please log in' });
  user.refreshTokens = user.refreshTokens.filter((x) => x.hash !== h); // rotation: old token dies
  res.json(await issue(user));
}));
router.post('/logout', wrap(async (req, res) => {
  const { refreshToken } = z.object({ refreshToken: z.string() }).parse(req.body);
  await User.updateOne({ 'refreshTokens.hash': sha(refreshToken) }, { $pull: { refreshTokens: { hash: sha(refreshToken) } } });
  res.json({ ok: true });
}));
router.get('/me', authenticate, (req, res) => res.json(req.user));
// Always answers the same way so it cannot be used to discover which accounts exist.
router.post('/forgot-password', wrap(async (req, res) => {
  const { identifier } = z.object({ identifier: z.string() }).parse(req.body);
  const q = identifier.includes('@') ? { email: identifier.toLowerCase() } : { phone: normalizePhone(identifier) };
  const user = q.phone === null ? null : await User.findOne(q);
  let devToken;
  if (user && user.status === 'active') {
    const token = crypto.randomBytes(4).toString('hex'); // short code sent by email / WhatsApp; 1 hour
    user.passwordReset = { hash: sha(token), expiresAt: new Date(Date.now() + 3600000) }; await user.save();
    await notify(user.id, 'password_reset', { token }); if (!cfg.isProd) devToken = token;
  }
  res.json({ ok: true, ...(devToken && { devToken }) });
}));
router.post('/reset-password', wrap(async (req, res) => {
  const b = z.object({ token: z.string().min(6), password: pw }).parse(req.body);
  const user = await User.findOne({ 'passwordReset.hash': sha(b.token), 'passwordReset.expiresAt': { $gt: new Date() } });
  if (!user) return res.status(400).json({ error: 'Invalid or expired code' });
  user.passwordHash = await bcrypt.hash(b.password, 12); user.passwordReset = undefined; user.refreshTokens = []; // log out everywhere
  await user.save(); res.json({ ok: true });
}));
// Logged-in password change: needs the current password, signs out every other device, and returns a fresh session for this one.
router.post('/change-password', authenticate, wrap(async (req, res) => {
  const b = z.object({ currentPassword: z.string().min(1), newPassword: pw }).parse(req.body);
  const user = await User.findById(req.user.id);
  if (!(await bcrypt.compare(b.currentPassword, user.passwordHash))) return res.status(400).json({ error: 'Current password is wrong' });
  if (b.currentPassword === b.newPassword) return res.status(400).json({ error: 'Choose a password different from the current one' });
  user.passwordHash = await bcrypt.hash(b.newPassword, 12); user.passwordReset = undefined; user.refreshTokens = [];
  res.json(await issue(user)); // saves the user
}));
module.exports = router;
