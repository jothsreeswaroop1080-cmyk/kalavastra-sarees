import 'dotenv/config';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDatabase();
    const app = createApp();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`KalaVastra API listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start KalaVastra API:', err.message);
    process.exit(1);
  }
}

startServer();
