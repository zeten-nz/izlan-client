/** Server: GET /leaderboard?scope=week|all (server/src/leaderboard). */
export type LeaderboardEntry = { rank: number; name: string; initials: string; username: string | null; xp: number; isMe: boolean };
export type LeaderboardView = {
  scope: "week" | "all";
  weekStart: string | null;
  entries: LeaderboardEntry[];
  me: { rank: number | null; xp: number; name: string; initials: string };
  participants: number;
};
