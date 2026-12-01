const { createProcessor } = require('./paymentProcessor'); const store = require('./paymentStore'); const { onOrderPaid } = require('./orderLifecycle');
module.exports = { processor: createProcessor(store, { onPaid: onOrderPaid }), ...require('./paystack') };
