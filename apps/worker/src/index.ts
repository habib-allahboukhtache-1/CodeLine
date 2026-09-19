import { worker } from './queue-consumer';

console.log('Judge Worker started and waiting for jobs on "submissions" queue...');

// Ensure the process doesn't exit immediately
process.on('SIGINT', async () => {
  console.log('Shutting down worker...');
  await worker.close();
  process.exit(0);
});
