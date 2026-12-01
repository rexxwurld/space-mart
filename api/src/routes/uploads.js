const router = require('express').Router(), { z } = require('zod');
const { authenticate } = require('../middleware/auth'); const { wrap } = require('../utils/helpers'); const { signUpload } = require('../services/cloudinary');
router.use(authenticate);
// Returns a signed payload; the client POSTs the file + these params straight to Cloudinary, then saves the returned secure_url.
router.post('/sign', wrap(async (req, res) => {
  const { purpose } = z.object({ purpose: z.enum(['product', 'shop', 'document']) }).parse(req.body);
  if (purpose !== 'document' && req.user.role === 'buyer') return res.status(403).json({ error: 'Not allowed' });
  res.json(signUpload(purpose, req.user.id));
}));
module.exports = router;
