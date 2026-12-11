import { createApp } from './app.js';
import { env } from './utils/env.js';

const app = createApp();

app.listen(env.port, () => {
  if (env.nodeEnv === 'production') {
    console.log(`CoreShift API listening on port ${env.port}`);
  } else {
    console.log(`CoreShift API running on http://localhost:${env.port}`);
  }
});
