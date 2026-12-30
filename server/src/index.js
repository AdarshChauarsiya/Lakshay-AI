import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { aiEnabled } from './services/ai.js';
import { seedSampleData } from './seed.js';

const { inMemory } = await connectDB();
if (inMemory || process.env.SEED_SAMPLES === 'true') await seedSampleData();

const server = createApp().listen(env.port, () => {
  console.log(`🎯 लक्ष्यAI API running on http://localhost:${env.port}`);
  console.log(aiEnabled() ? `🤖 AI engine: Groq (${env.groqModel})` : '🧮 AI engine: rule-based fallback (set GROQ_API_KEY to enable Groq)');
});

const shutdown = async () => {
  server.close();
  await disconnectDB();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
