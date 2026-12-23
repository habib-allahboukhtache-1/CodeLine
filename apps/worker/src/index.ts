import * as dotenv from 'dotenv';
dotenv.config({ path: '../../.env' });
dotenv.config(); // also pick up a .env in the current working directory (no override)
import { startPoller } from './poller';
import { logger } from './logger';

const once = process.argv.includes('--once') || process.env.WORKER_ONCE === 'true';

// Ensure the process doesn't exit immediately
process.on('SIGINT', () => {
  logger.info('Shutting down worker...');
  process.exit(0);
});

startPoller({ once })
  .then(() => {
    if (once) process.exit(0);
  })
  .catch((err) => {
    logger.error('Fatal poller error', { error: String(err) });
    process.exit(1);
  });
