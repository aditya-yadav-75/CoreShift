import { createApp } from './app.js';
import { env } from './utils/env.js';

const app = createApp();

app.listen(env.port, () => {
  console.log(`CoreShift API running on http://localhost:${env.port}`);
});
