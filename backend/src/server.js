import 'dotenv/config';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { User } from './models/User.js';
import { Category } from './models/Category.js';
import { seedDatabase } from './seeds/seed.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDatabase();

    if (process.env.AUTO_SEED_IF_EMPTY === 'true') {
      const [userCount, categoryCount] = await Promise.all([
        User.countDocuments(),
        Category.countDocuments(),
      ]);
      if (userCount === 0 && categoryCount === 0) {
        console.log('Empty database detected with AUTO_SEED_IF_EMPTY=true. Running initial demo seed...');
        await seedDatabase({ alreadyConnected: true });
      }
    }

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
