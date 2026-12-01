const router = require('express').Router(); const cfg = require('../config'); const log = require('../utils/logger');
const { verifySignature } = require('../services/paymentProcessor'); const { processor } = require('../services/payments');
// Mounted with express.raw so the signature is checked against the exact bytes Paystack sent.
router.post('/paystack', async (req, res) => {
  if (!verifySignature(req.body, req.headers['x-paystack-signature'], cfg.paystackSecret)) return res.sendStatus(401);
  try {
    const ev = JSON.parse(req.body.toString());
    if (ev.event === 'charge.success') {
      const r = await processor.processCharge({ eventId: `${ev.event}:${ev.data.id}`, reference: ev.data.reference, amount: ev.data.amount, raw: ev });
      if (['amount_mismatch', 'paid_after_cancel', 'unknown_reference'].includes(r.result)) log.error('payment needs attention', { reference: ev.data.reference, result: r.result });
    }
    res.sendStatus(200);
  } catch (e) { log.error('webhook failed', { err: e.message }); res.sendStatus(500); } // 500 makes Paystack retry
});
module.exports = router;
