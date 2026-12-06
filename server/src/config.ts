/** All configuration comes from environment variables. */
export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://shiny:shiny@localhost:5432/shiny',
  sessionSecret: process.env.SESSION_SECRET ?? '',
  sessionDays: 30,
};

export function assertProductionConfig(): void {
  if (config.isProd && config.sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET must be set (32+ chars) in production');
  }
  if (!process.env.DATABASE_URL && config.isProd) throw new Error('DATABASE_URL must be set in production');
}
