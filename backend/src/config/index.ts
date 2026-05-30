export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/route-buddy',
  postgresUri: process.env.POSTGRES_URI || 'postgresql://localhost:5432/route-buddy',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  geocodeProvider: process.env.GEOCODE_PROVIDER || 'nominatim',
  nominatimBaseUrl: process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org/search',
};
