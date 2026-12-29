export type RoomStatus = "waiting" | "playing" | "round_end" | "finished";

export type Player = {
  id: string;
  name: string;
  isHost: boolean;
  score: number;
  streak: number;
  correctCount: number;
  lastPoints: number;
  lastCorrect: boolean | null;
};

export type LeaderboardEntry = Player & {
  rank: number;
};

export type RoomSettings = {
  questionCount: number;
  timePerQuestion: number;
};

export type RoomState = {
  code: string;
  hostSocketId: string;
  status: RoomStatus;
  players: Player[];
  settings: RoomSettings;
  currentQuestionIndex: number;
  totalQuestions: number;
  notice?: string;
};

export type QuestionPayload = {
  id: string;
  index: number;
  total: number;
  category: string;
  question: string;
  options: string[];
  timeLimit: number;
  startedAt: number;
  endsAt: number;
  serverTime: number;
};

export type AnswerProgress = {
  answeredCount: number;
  totalPlayers: number;
  answeredPlayerIds: string[];
};

export type PlayerOutcome = {
  selectedOption: number | null;
  isCorrect: boolean;
  pointsEarned: number;
  streak: number;
};

export type RoundResult = {
  questionIndex: number;
  totalQuestions: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  optionCounts: number[];
  playerOutcomes: Record<string, PlayerOutcome>;
  leaderboard: LeaderboardEntry[];
  isLastQuestion: boolean;
  status: RoomStatus;
};

export type GameFinishedPayload = {
  roomCode: string;
  leaderboard: LeaderboardEntry[];
  winners: LeaderboardEntry[];
  isTie: boolean;
  totalQuestions: number;
};

export type RoomActionResponse = {
  success: boolean;
  message?: string;
  playerId?: string;
  room?: RoomState;
};
