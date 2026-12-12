import * as dotenv from 'dotenv';
dotenv.config({ path: '../../.env' });
import { startPoller } from './poller';
import { logger } from './logger';

// Ensure the process doesn't exit immediately
process.on('SIGINT', () => {
  logger.info('Shutting down worker...');
  process.exit(0);
});

startPoller().catch(err => {
  logger.error('Fatal poller error', { error: String(err) });
  process.exit(1);
});
