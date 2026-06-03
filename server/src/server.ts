import 'dotenv/config';
import cron from 'node-cron';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { sendPendingApprovalReminders } from './services/leave-reminders.service.js';

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`Server listening on http://localhost:${env.PORT}`);
});

// Schedule the pending-approval reminder nudge. Lives here (the entrypoint) and
// not in app.ts so importing the app for tests never spawns a timer. The job's
// own work is best-effort and never throws, but guard the tick so a stray error
// can't crash the process.
cron.schedule(env.REMINDER_CRON, () => {
  void sendPendingApprovalReminders().catch((err) => {
    console.error('[cron] pending-approval reminder run failed:', err);
  });
});
