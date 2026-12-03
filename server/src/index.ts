import { createApp } from './app';
import { env } from './config/env';
import { checkDatabaseConnection } from './config/supabase';

const app = createApp();

app.listen(env.PORT, async () => {
  console.log(`WorkSync API server listening on http://localhost:${env.PORT}`);
  const dbStatus = await checkDatabaseConnection();
  console.log(
    `[Database] configured=${dbStatus.configured} connected=${dbStatus.connected} — ${dbStatus.message}`
  );
});
