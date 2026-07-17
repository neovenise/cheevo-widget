import cron from "node-cron";
import { config } from "./config.js";
import { fetchRaData } from "./retroachievements.js";
import { updateProfileWidget, type WidgetField } from "./discord.js";

async function sync(): Promise<void> {
  const stats = await fetchRaData();

  // name = User Data key configured on the widget editor
  const fields: WidgetField[] = [
    { name: "ra_rank", type: 1, value: `Site Rank: #${stats.rank}` },
    { name: "ra_points", type: 2, value: stats.totalPoints },
    { name: "ra_games_beaten", type: 2, value: stats.totalGameBeaten },
    { name: "ra_games_mastered", type: 2, value: stats.totalGameMastered },
    { name: "ra_achievements_unlocked", type: 2, value: stats.totalAchievementsUnlocked },
    { name: "ra_last_game", type: 1, value: stats.lastGameTitle ?? "—" },
    { name: "ra_last_game_icon", type: 3, value: { url: stats.lastGameIconUrl ?? "" } },
    { name: "ra_last_achievement", type: 1, value: stats.lastAchievementTitle ?? "—" },
    { name: "ra_last_achievement_icon", type: 3, value: { url: stats.lastAchievementIconUrl ?? "" } },
    { name: "ra_avatar", type: 3, value: { url: stats.userPicUrl } },
    { name: "ra_username", type: 1, value: stats.username },
  ];

  await updateProfileWidget(fields);
  console.log(`[${new Date().toISOString()}] Widget updated for ${stats.username}.`);
}

async function main() {
  console.log(`Starting scheduler with cron "${config.cronSchedule}"`);
  await sync().catch((err) => console.error("Initial sync failed:", err));

  cron.schedule(config.cronSchedule, () => {
    sync().catch((err) => console.error("Sync failed:", err));
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
