const cfg = require('../config'); const Setting = require('../models/Setting'); const DeliveryZone = require('../models/DeliveryZone');
const { pickZone } = require('./delivery');
exports.globalCommission = async () => { const s = await Setting.findOne({ key: 'commission' }); return s && typeof s.value?.rate === 'number' ? s.value.rate : cfg.defaultCommission; };
exports.setGlobalCommission = (rate) => Setting.findOneAndUpdate({ key: 'commission' }, { value: { rate } }, { upsert: true, new: true });
exports.deliveryFor = async (address) => {
  const z = pickZone(await DeliveryZone.find({ active: true }).lean(), address);
  return z ? { zone: z.name, fee: z.feeKobo } : { zone: null, fee: cfg.deliveryFee };
};
