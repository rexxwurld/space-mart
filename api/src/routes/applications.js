// Any logged-in buyer can apply for a shop. Admin review lives in admin.js.
const router = require('express').Router(), { z } = require('zod');
const VendorApplication = require('../models/VendorApplication'), Category = require('../models/Category');
const { authenticate } = require('../middleware/auth'); const { wrap, normalizePhone } = require('../utils/helpers'); const { httpError } = require('../utils/errors'); const { isOurUrl } = require('../services/cloudinary');
router.use(authenticate);
const url = z.string().url().refine(isOurUrl, 'Upload files through Space Mart');
const body = z.object({ businessName: z.string().min(2).max(100), categories: z.array(z.string()).min(1).max(6), description: z.string().max(1000).optional(),
  location: z.string().min(2), contactPhone: z.string().optional(), whatsapp: z.string().optional(), socialLinks: z.array(z.string().url()).max(5).optional(),
  documents: z.array(z.object({ url, type: z.enum(['id', 'business', 'other']) })).max(5).optional() });
async function clean(b) {
  if ((await Category.countDocuments({ _id: { $in: b.categories } })) !== b.categories.length) throw httpError(400, 'Unknown category');
  for (const k of ['contactPhone', 'whatsapp']) if (b[k] && !normalizePhone(b[k])) throw httpError(400, `Invalid ${k}`);
  return { ...b, ...(b.contactPhone && { contactPhone: normalizePhone(b.contactPhone) }), ...(b.whatsapp && { whatsapp: normalizePhone(b.whatsapp) }) };
}
router.post('/', wrap(async (req, res) => {
  if (req.user.role !== 'buyer') throw httpError(409, 'Only buyer accounts can apply');
  if (await VendorApplication.findOne({ user: req.user.id, status: { $in: ['pending', 'needs_info'] } })) throw httpError(409, 'You already have an application in review');
  res.status(201).json(await VendorApplication.create({ ...(await clean(body.parse(req.body))), user: req.user.id }));
}));
router.get('/mine', wrap(async (req, res) => res.json(await VendorApplication.find({ user: req.user.id }).sort('-createdAt'))));
// After "needs_info" the applicant updates and resubmits.
router.put('/:id', wrap(async (req, res) => {
  const a = await VendorApplication.findOne({ _id: req.params.id, user: req.user.id });
  if (!a) throw httpError(404, 'Not found'); if (a.status !== 'needs_info') throw httpError(409, 'Only applications that need more info can be edited');
  Object.assign(a, await clean(body.parse(req.body)), { status: 'pending' }); res.json(await a.save());
}));
module.exports = router;
