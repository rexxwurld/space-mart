// Saved delivery addresses (max 10 per buyer, one default).
const router = require('express').Router(), { z } = require('zod');
const Address = require('../models/Address'); const { authenticate } = require('../middleware/auth'); const { wrap, normalizePhone } = require('../utils/helpers'); const { httpError } = require('../utils/errors');
router.use(authenticate);
const body = z.object({ label: z.string().max(30).optional(), street: z.string().min(3), area: z.string().min(2), lga: z.string().optional(), state: z.string().min(2), landmark: z.string().optional(), phone: z.string(), isDefault: z.boolean().optional() });
const clean = (b) => { const phone = normalizePhone(b.phone); if (!phone) throw httpError(400, 'Invalid phone number'); return { ...b, phone }; };
const setDefault = async (user, id) => { await Address.updateMany({ user, _id: { $ne: id } }, { isDefault: false }); await Address.updateOne({ _id: id }, { isDefault: true }); };
router.get('/', wrap(async (req, res) => res.json(await Address.find({ user: req.user.id }).sort('-isDefault -createdAt'))));
router.post('/', wrap(async (req, res) => {
  const b = clean(body.parse(req.body)), count = await Address.countDocuments({ user: req.user.id });
  if (count >= 10) throw httpError(400, 'You can save up to 10 addresses');
  const a = await Address.create({ ...b, user: req.user.id, isDefault: false });
  if (b.isDefault || count === 0) await setDefault(req.user.id, a._id);
  res.status(201).json(await Address.findById(a._id));
}));
router.put('/:id', wrap(async (req, res) => {
  const b = clean(body.parse(req.body)), a = await Address.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, { ...b, isDefault: undefined }, { new: true });
  if (!a) throw httpError(404, 'Not found'); if (b.isDefault) await setDefault(req.user.id, a._id); res.json(await Address.findById(a._id));
}));
router.post('/:id/default', wrap(async (req, res) => {
  const a = await Address.findOne({ _id: req.params.id, user: req.user.id }); if (!a) throw httpError(404, 'Not found'); await setDefault(req.user.id, a._id); res.json(await Address.findById(a._id));
}));
router.delete('/:id', wrap(async (req, res) => {
  const a = await Address.findOneAndDelete({ _id: req.params.id, user: req.user.id }); if (!a) throw httpError(404, 'Not found');
  if (a.isDefault) { const next = await Address.findOne({ user: req.user.id }).sort('-createdAt'); if (next) await setDefault(req.user.id, next._id); } // promote the newest remaining one
  res.json({ ok: true });
}));
module.exports = router;
