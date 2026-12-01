const mongoose = require('mongoose'), cfg = require('./config'), log = require('./utils/logger');
if (!cfg.jwtSecret || !cfg.mongoUri) { console.error('Set MONGO_URI and JWT_SECRET in .env'); process.exit(1); }
mongoose.connect(cfg.mongoUri).then(() => {
  require('./app').listen(cfg.port, () => log.info('Space Mart API started', { port: cfg.port }));
  require('./services/jobs').startJobs();
}).catch((e) => { log.error('startup failed', { err: e.message }); process.exit(1); });
