import { config } from "./config.js";
import { buildAuthorization, getUserSummary, getUserCompletionProgress, getUserRecentAchievements } from "@retroachievements/api";

export interface RaUserData {
  username: string;
  rank: number;
  // totalRanked: number;
  totalPoints: number;
  totalGameBeaten: number;
  totalGameMastered: number;
  totalAchievementsUnlocked: number;
  lastGameTitle: string | null;
  lastGameIconUrl: string | null;
  lastAchievementTitle: string | null;
  lastAchievementIconUrl: string | null;
  userPicUrl: string;
}

export interface CompletionProgressStats {
  totalGamesBeaten: number;
  totalGamesMastered: number;
  totalAchievementsUnlocked: number;
}

const username = config.ra.username;
const webApiKey = config.ra.apiKey;

const authorization = buildAuthorization({ username, webApiKey });

export async function fetchRaData(): Promise<any> {

  const raUserSummary = await getUserSummary(authorization, {
  username: username,
  recentGamesCount: 1,
  });

  const userCompletionProgressStats = await getUserCompletionProgressStats();
  const lastAchievement = await fetchLastAchievement();

  let userData : RaUserData = {
    username: username,
    rank: raUserSummary.rank,
    totalPoints: raUserSummary.totalPoints,
    totalGameBeaten: userCompletionProgressStats.totalGamesBeaten,
    totalGameMastered: userCompletionProgressStats.totalGamesMastered,
    totalAchievementsUnlocked: userCompletionProgressStats.totalAchievementsUnlocked,
    lastGameTitle: raUserSummary.lastGame.title,
    lastGameIconUrl: `https://retroachievements.org${raUserSummary.lastGame.imageIcon}`,
    lastAchievementTitle: lastAchievement?.title ?? null,
    lastAchievementIconUrl: lastAchievement ? `https://media.retroachievements.org${lastAchievement.badgeUrl}` : null,
    userPicUrl: `https://retroachievements.org${raUserSummary.userPic}`,
  }

  return userData;
}

// get total games beaten and mastered
async function getUserCompletionProgressStats(): Promise<CompletionProgressStats> {
  let raUserProgression = await getUserCompletionProgress(authorization, { username, count: 500 });
  let progressions = raUserProgression.results;
  if(raUserProgression.total > 500) {
    const total = raUserProgression.total;
    const pagesCount = Math.floor(total/500) + ( total % 500 > 1 ? 1 : 0 )
    for(let i = 1;i <= pagesCount;i++) {
      raUserProgression = await getUserCompletionProgress(authorization, { username, count: 500, offset: 500*i } )
      progressions.push(...raUserProgression.results);
    }
  }
  const totalGameMastered =  progressions.filter(game => game.highestAwardKind === "mastered").length;
  // games beaten = only beaten games + mastered (has you have to beat it to master it, yk)
  const totalGameBeaten = progressions.filter(game => game.highestAwardKind === "beaten-hardcore").length + totalGameMastered;
  const totalAchievementsUnlocked = progressions.reduce((sum, game) => sum + game.numAwarded, 0);

  return {
    totalGamesBeaten: totalGameBeaten,
    totalGamesMastered: totalGameMastered,
    totalAchievementsUnlocked
  }
}


async function fetchLastAchievement() {
  const recentAchievements = await getUserRecentAchievements(authorization, {
    username,
    recentMinutes: 60 * 24 * 365, // one year lookback, don't think i need more
  });

  if (recentAchievements.length === 0) return null;

  return recentAchievements.reduce((latest, achievement) =>
    new Date(achievement.date) > new Date(latest.date) ? achievement : latest
  );
}
