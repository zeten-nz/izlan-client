/** Server: GET /public/catalog (server/src/guest). */
export type PublicDirection = {
  id: string;
  slug: string;
  kind: string;
  title: string;
  description: string;
  monthlyPriceUzs: number | null;
  placementReady: boolean;
  levels: Array<{ ord: number; code: string; title: string; summary: string; canDo: string[]; topics: Array<{ id: string; ord: number; title: string }> }>;
};

/** Server: GET /public/leaderboard */
export type PublicBoard = {
  scope: "week" | "all";
  weekStart: string | null;
  participants: number;
  entries: Array<{ rank: number; name: string; initials: string; username: string | null; xp: number }>;
};

/** Server: POST /public/placement/{start,answer} */
type Base = { token: string; directionId: string; directionSlug: string; directionTitle: string };
export type GuestQuestionView = Base & {
  status: "IN_PROGRESS";
  index: number;
  stage: { ord: number; code: string; of: number } | null;
  question: { id: string; prompt: string; instruction: string; options: string[] };
};
export type GuestResultView = Base & {
  status: "DONE";
  scorePct: number;
  correct: number;
  total: number;
  resultOrd: number;
  resultCode: string | null;
  resultTitle: string | null;
  levels: Array<{ ord: number; code: string; title: string }>;
  perLevel: Array<{ code: string; total: number; correct: number }>;
  wrong: Array<{ prompt: string; options: string[]; chosenIndex: number; correctIndex: number; correctSentence: string; levelCode: string; ruleTitle: string }>;
};
export type GuestView = GuestQuestionView | GuestResultView;
