// Usage: npm run seed          (idempotent: adds what is missing)
//        npm run seed:fresh    (wipes all collections first; refuses to run in production)
const mongoose = require('mongoose'), bcrypt = require('bcryptjs'); const cfg = require('../src/config');
const User = require('../src/models/User'), Category = require('../src/models/Category'), Shop = require('../src/models/Shop'), Product = require('../src/models/Product'), VendorApplication = require('../src/models/VendorApplication');
const DeliveryZone = require('../src/models/DeliveryZone'), Setting = require('../src/models/Setting'), Payment = require('../src/models/Payment'), Notification = require('../src/models/Notification'), AuditLog = require('../src/models/AuditLog'), Cart = require('../src/models/Cart');
const { Order, SubOrder } = require('../src/models/Order'); const { normalizePhone, slugify } = require('../src/utils/helpers'); const { buildOrderPlan } = require('../src/services/pricing');
const IMG = 'https://res.cloudinary.com/demo/image/upload/sample.jpg';
const CATS = ['Jewelry', 'Gadgets & Technology', 'Cosmetics & Beauty', 'Fashion', 'Food', 'Daily Essentials'];
const USERS = [ // [name, phone, role]
  ['Super Admin', process.env.SEED_ADMIN_PHONE || '08000000000', 'super_admin'], ['Mary Moderator', '08000000001', 'admin_moderator'], ['Ola Operations', '08000000002', 'admin_operations'],
  ['Bola Buyer', '08000000003', 'buyer'], ['Ada Gems', '08000000011', 'vendor'], ['Tunde Tech', '08000000012', 'vendor'], ['Ngozi Campus', '08000000013', 'vendor']];
const SHOPS = [ // vendor phone, shop name, location, products [title, category, kobo, stock, variants?]
  ['08000000011', 'Glow & Gems', 'Port Harcourt, Rivers', [
    ['Gold-plated Chain Necklace', 'Jewelry', 850000, 15], ['Pearl Drop Earrings', 'Jewelry', 450000, 25],
    ['Shea Butter Body Cream', 'Cosmetics & Beauty', 350000, 0, [['200ml', 350000, 20], ['500ml', 700000, 10]]], ['Lip Gloss Set (3)', 'Cosmetics & Beauty', 280000, 40]]],
  ['08000000012', 'TechHub PH', 'Port Harcourt, Rivers', [
    ['Wireless Earbuds', 'Gadgets & Technology', 1800000, 12], ['Power Bank', 'Gadgets & Technology', 1250000, 0, [['10,000mAh', 1250000, 15], ['20,000mAh', 2100000, 8]]],
    ['Phone Stand', 'Daily Essentials', 150000, 60], ['Extension Socket 4-way', 'Daily Essentials', 450000, 30]]],
  ['08000000013', 'Campus Eats & Styles', 'Choba, Rivers', [
    ['Chin Chin (large pack)', 'Food', 200000, 50], ['Peppered Gizzard Box', 'Food', 350000, 20], ['Ankara Tote Bag', 'Fashion', 650000, 18],
    ['Campus Hoodie', 'Fashion', 1500000, 0, [['M', 1500000, 10], ['L', 1500000, 10], ['XL', 1600000, 5]]], ['A4 Notebook Set (5)', 'Daily Essentials', 250000, 70]]]];
const ZONES = [{ name: 'Rivers (state-wide)', states: ['Rivers'], areas: [], feeKobo: 150000 }, { name: 'Campus: Choba / Aluu', states: ['Rivers'], areas: ['Choba', 'Aluu'], feeKobo: 100000 },
  { name: 'Lagos', states: ['Lagos'], areas: [], feeKobo: 250000 }, { name: 'Calabar', states: ['Cross River'], areas: [], feeKobo: 200000 }];

(async () => {
  if (process.argv.includes('--fresh')) {
    if (cfg.isProd) { console.error('Refusing to wipe in production'); process.exit(1); }
    await mongoose.connect(cfg.mongoUri); await Promise.all([User, Category, Shop, Product, VendorApplication, DeliveryZone, Setting, Payment, Notification, AuditLog, Cart, Order, SubOrder].map((m) => m.deleteMany({})));
  } else await mongoose.connect(cfg.mongoUri);
  const hash = await bcrypt.hash(process.env.SEED_PASSWORD || 'ChangeMe123!', 12);
  const cat = {}; for (const name of CATS) cat[name] = await Category.findOneAndUpdate({ slug: slugify(name) }, { $setOnInsert: { name, slug: slugify(name) } }, { upsert: true, new: true });
  await Setting.updateOne({ key: 'commission' }, { $setOnInsert: { value: { rate: cfg.defaultCommission } } }, { upsert: true });
  for (const z of ZONES) await DeliveryZone.updateOne({ name: z.name }, { $setOnInsert: z }, { upsert: true });
  const u = {}; for (const [name, raw, role] of USERS) { const phone = normalizePhone(raw); u[phone] = await User.findOneAndUpdate({ phone }, { $setOnInsert: { name, phone, role, passwordHash: hash } }, { upsert: true, new: true }); }
  for (const [raw, name, location, products] of SHOPS) {
    const vendor = u[normalizePhone(raw)], cats = [...new Set(products.map((p) => cat[p[1]]._id))];
    const app = await VendorApplication.findOneAndUpdate({ user: vendor._id }, { $setOnInsert: { user: vendor._id, businessName: name, categories: cats, location, status: 'approved', reviewedAt: new Date() } }, { upsert: true, new: true });
    const shop = await Shop.findOneAndUpdate({ vendor: vendor._id }, { $setOnInsert: { vendor: vendor._id, application: app._id, name, slug: slugify(name), location, categories: cats, description: `${name}: seeded demo shop.`, policies: { returns: '48 hours for unused items', delivery: '1-3 days' } } }, { upsert: true, new: true });
    for (const [title, c, price, stock, variants] of products)
      await Product.updateOne({ slug: `${slugify(title)}-seed` }, { $setOnInsert: { shop: shop._id, category: cat[c]._id, title, slug: `${slugify(title)}-seed`, description: `${title} from ${name}.`, images: [IMG], price, stock, status: 'active',
        variants: (variants || []).map(([label, vp, vs]) => ({ label, price: vp, stock: vs })) } }, { upsert: true });
  }
  // Sample orders (built with the same pricing code as checkout). Stock is not reserved for seeded orders.
  const buyer = u[normalizePhone('08000000003')], rate = cfg.defaultCommission;
  const SAMPLES = [ // order number, [[product title, qty]], [status per shop in order of first appearance]
    ['SMSEED0001', [['Gold-plated Chain Necklace', 1], ['Wireless Earbuds', 1]], ['vendor_confirmed', 'paid']],
    ['SMSEED0002', [['Chin Chin (large pack)', 3], ['Ankara Tote Bag', 1]], ['completed']],
    ['SMSEED0003', [['Power Bank', 1]], ['delivered']]];
  for (const [num, lines, statuses] of SAMPLES) {
    if (await Order.exists({ orderNumber: num })) continue;
    const items = []; for (const [t, qty] of lines) { const p = await Product.findOne({ slug: `${slugify(t)}-seed` }).populate('category').populate('shop'); items.push({ product: p, variantId: p.variants[0] ? p.variants[0]._id : null, qty }); }
    const plan = buildOrderPlan(items, { globalRate: rate, feePerShop: cfg.deliveryFee });
    const order = await Order.create({ buyer: buyer._id, orderNumber: num, address: { street: '12 University Rd', area: 'Choba', state: 'Rivers', landmark: 'Near the main gate', phone: buyer.phone }, deliveryZone: 'Campus: Choba / Aluu',
      itemsTotal: plan.itemsTotal, deliveryFee: plan.deliveryFee, total: plan.total, paymentRef: num, paid: true, paidAt: new Date(), status: 'paid' });
    await Payment.create({ order: order._id, reference: num, amount: plan.total, status: 'success' });
    for (const [i, s] of plan.subs.entries()) { const st = statuses[i] || 'paid';
      await SubOrder.create({ order: order._id, ...s, status: st, history: [{ status: 'pending_payment' }, { status: 'paid' }, ...(st === 'paid' ? [] : [{ status: st }])],
        ...(st === 'delivered' ? { deliveredAt: new Date(), autoConfirmAt: new Date(Date.now() + cfg.autoConfirmDays * 86400000) } : {}) }); }
  }
  console.log('Seeded. Password for every account:', process.env.SEED_PASSWORD || 'ChangeMe123!');
  console.table(USERS.map(([name, phone, role]) => ({ role, name, login: phone })));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
