const router = require('express').Router();
const Wishlist = require('../models/Wishlist'), Product = require('../models/Product'); const { authenticate } = require('../middleware/auth'); const { wrap } = require('../utils/helpers'); const { httpError } = require('../utils/errors');
router.use(authenticate);
const view = async (user) => { // only products that are still public are shown
  const w = await Wishlist.findOne({ user }).populate({ path: 'products', match: { status: 'active' }, select: 'title slug price images rating shop', populate: { path: 'shop', select: 'name slug status' } });
  return { items: (w ? w.products : []).filter((p) => p.shop && p.shop.status === 'active') };
};
router.get('/', wrap(async (req, res) => res.json(await view(req.user.id))));
router.put('/:productId', wrap(async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId, status: 'active' }))) throw httpError(404, 'Product unavailable');
  const w = await Wishlist.findOne({ user: req.user.id }); if (w && w.products.length >= 200 && !w.products.some((p) => String(p) === req.params.productId)) throw httpError(400, 'Wishlist is full');
  await Wishlist.updateOne({ user: req.user.id }, { $addToSet: { products: req.params.productId } }, { upsert: true }); res.json(await view(req.user.id));
}));
router.delete('/:productId', wrap(async (req, res) => { await Wishlist.updateOne({ user: req.user.id }, { $pull: { products: req.params.productId } }); res.json(await view(req.user.id)); }));
module.exports = router;
