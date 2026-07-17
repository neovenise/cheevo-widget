function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}. Please set up your env file correctly`);
  return value;
}

export const config = {
  ra: {
    username: required("RA_USERNAME"),
    apiKey: required("RA_API_KEY"),
  },
  discord: {
    appId: required("DISCORD_APP_ID"),
    botToken: required("DISCORD_BOT_TOKEN"),
    userId: required("DISCORD_USER_ID"),
  },
  cronSchedule: process.env.CRON_SCHEDULE ?? "*/10 * * * *",
};
