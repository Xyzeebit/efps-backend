import dotenv from 'dotenv';
dotenv.config();

const getEnvVar = (key: string, fallback?: string): string => {
  const value = process.env[key] || fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

export const config = {
  port: parseInt(getEnvVar('PORT', '5000'), 10),
  jwtSecret: getEnvVar('JWT_SECRET', 'efps-default-secret-change-me'),
  corsOrigin: getEnvVar('CORS_ORIGIN', 'http://localhost:5173'),
  nodeEnv: getEnvVar('NODE_ENV', 'development'),
  isDev: (process.env.NODE_ENV || 'development') === 'development',
};
