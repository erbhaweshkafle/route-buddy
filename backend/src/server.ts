import mongoose from 'mongoose';
import { createClient } from 'redis';
import pg from 'pg';
import app from './app.js';
import { config } from './config/index.js';

async function startServer(): Promise<void> {
  // Connect to MongoDB
  try {
    await mongoose.connect(config.mongoUri);
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error);
  }

  // Connect to PostgreSQL
  try {
    const pgClient = new pg.Client({ connectionString: config.postgresUri });
    await pgClient.connect();
    console.log('Connected to PostgreSQL');
    await pgClient.end();
  } catch (error) {
    console.error('Failed to connect to PostgreSQL:', error);
  }

  // Connect to Redis
  try {
    const redisClient = createClient({ url: config.redisUrl });
    await redisClient.connect();
    console.log('Connected to Redis');
    await redisClient.disconnect();
  } catch (error) {
    console.error('Failed to connect to Redis:', error);
  }

  // Start Express server
  app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
