// One-off run of the background jobs (for a cron / Render cron job): npm run jobs
const mongoose = require('mongoose'), cfg = require('../src/config');
(async () => { await mongoose.connect(cfg.mongoUri); console.log(await require('../src/services/jobs').runAll()); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
