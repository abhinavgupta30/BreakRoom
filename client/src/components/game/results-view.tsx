"use client";

import {
  ArrowRight,
  CheckCircle2,
  Crown,
  LogOut,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import type {
  GameFinishedPayload,
  LeaderboardEntry,
  RoundResult,
} from "@/types/game";

const OPTION_LABELS = ["A", "B", "C", "D"];

function LeaderboardList({
  entries,
  playerId,
  showRoundDelta = false,
}: {
  entries: LeaderboardEntry[];
  playerId: string;
  showRoundDelta?: boolean;
}) {
  return (
    <ol className="space-y-2" data-testid="leaderboard-list">
      {entries.map((entry) => {
        const isSelf = entry.id === playerId;
        const rankStyle =
          entry.rank === 1
            ? "border-amber-400/40 bg-amber-500/10 text-amber-300"
            : entry.rank === 2
            ? "border-slate-300/30 bg-slate-400/10 text-slate-200"
            : entry.rank === 3
            ? "border-orange-400/30 bg-orange-500/10 text-orange-300"
            : "border-white/10 bg-white/[0.04] text-muted-foreground";

        return (
          <li
            key={entry.id}
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
              isSelf
                ? "border-violet-400/60 bg-violet-500/15"
                : "border-white/10 bg-white/[0.03]"
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${rankStyle}`}
              >
                {entry.rank}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                  <span className="truncate">{entry.name}</span>
                  {isSelf ? (
                    <span className="text-xs font-normal text-violet-300">
                      (You)
                    </span>
                  ) : null}
                  {entry.isHost ? (
                    <Crown className="size-3 shrink-0 text-violet-400" />
                  ) : null}
                </p>
                {!showRoundDelta ? (
                  <p className="text-[11px] text-muted-foreground">
                    {entry.correctCount} correct
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              {showRoundDelta ? (
                <span
                  className={`text-xs font-semibold ${
                    entry.lastPoints > 0
                      ? "text-emerald-400"
                      : "text-muted-foreground"
                  }`}
                >
                  {entry.lastPoints > 0
                    ? `+${entry.lastPoints.toLocaleString()}`
                    : "+0"}
                </span>
              ) : null}
              <span className="font-mono text-sm font-bold text-white">
                {entry.score.toLocaleString()}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

type RoundResultViewProps = {
  result: RoundResult;
  playerId: string;
  isHost: boolean;
  loading: boolean;
  onNextQuestion: () => void;
};

export function RoundResultView({
  result,
  playerId,
  isHost,
  loading,
  onNextQuestion,
}: RoundResultViewProps) {
  const myOutcome = result.playerOutcomes[playerId];
  const totalVotes = Math.max(
    1,
    result.optionCounts.reduce((sum, n) => sum + n, 0)
  );

  return (
    <div className="space-y-5">
      {/* Personal feedback banner */}
      <div
        data-testid="round-outcome-banner"
        className={`flex items-center justify-between gap-3 rounded-2xl border p-4 ${
          myOutcome?.isCorrect
            ? "border-emerald-500/35 bg-emerald-500/10"
            : "border-red-500/30 bg-red-500/10"
        }`}
      >
        <div className="flex items-center gap-3">
          {myOutcome?.isCorrect ? (
            <CheckCircle2 className="size-6 shrink-0 text-emerald-400" />
          ) : (
            <XCircle className="size-6 shrink-0 text-red-400" />
          )}
          <div>
            <p className="text-sm font-semibold">
              {myOutcome?.isCorrect
                ? "Correct!"
                : myOutcome?.selectedOption === null
                ? "Time ran out!"
                : "Not quite!"}
            </p>
            <p className="text-xs text-muted-foreground">
              Round {result.questionIndex + 1} of {result.totalQuestions}
            </p>
          </div>
        </div>

        <div className="text-right">
          <p
            className={`font-mono text-lg font-bold ${
              myOutcome?.isCorrect ? "text-emerald-400" : "text-muted-foreground"
            }`}
          >
            +{(myOutcome?.pointsEarned ?? 0).toLocaleString()}
          </p>
          {myOutcome && myOutcome.streak >= 2 ? (
            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
              <Sparkles className="size-3" />
              {myOutcome.streak} in a row
            </p>
          ) : null}
        </div>
      </div>

      {/* Correct answer reveal */}
      <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
        <p className="text-sm font-medium text-white">{result.question}</p>
        <div className="space-y-2">
          {result.options.map((opt, idx) => {
            const isCorrect = idx === result.correctIndex;
            const isMine = myOutcome?.selectedOption === idx;
            const count = result.optionCounts[idx] ?? 0;
            const widthPct = Math.round((count / totalVotes) * 100);

            return (
              <div
                key={idx}
                className={`relative overflow-hidden rounded-lg border px-3 py-2 text-xs sm:text-sm ${
                  isCorrect
                    ? "border-emerald-500/50 bg-emerald-500/10"
                    : isMine
                    ? "border-red-500/40 bg-red-500/10"
                    : "border-white/10 bg-white/[0.02]"
                }`}
              >
                <div
                  className={`absolute inset-y-0 left-0 opacity-20 ${
                    isCorrect ? "bg-emerald-500" : "bg-violet-500"
                  }`}
                  style={{ width: `${widthPct}%` }}
                />
                <div className="relative flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-medium">
                    <span className="font-mono text-xs text-muted-foreground">
                      {OPTION_LABELS[idx]}.
                    </span>
                    {opt}
                    {isCorrect ? (
                      <CheckCircle2 className="size-3.5 text-emerald-400" />
                    ) : null}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {count}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        {result.explanation ? (
          <p className="pt-1 text-xs leading-relaxed text-muted-foreground">
            {result.explanation}
          </p>
        ) : null}
      </div>

      {/* Live Leaderboard */}
      <div>
        <h3 className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Trophy className="size-3.5 text-violet-400" />
          Live Leaderboard
        </h3>
        <LeaderboardList
          entries={result.leaderboard}
          playerId={playerId}
          showRoundDelta
        />
      </div>

      {/* Host Next Action */}
      {isHost ? (
        <button
          type="button"
          data-testid="next-question-btn"
          disabled={loading}
          onClick={onNextQuestion}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {result.isLastQuestion ? "View Final Results" : "Next Question"}
          <ArrowRight className="size-4" />
        </button>
      ) : (
        <p className="text-center text-sm text-muted-foreground">
          Waiting for the host to continue...
        </p>
      )}
    </div>
  );
}

type FinalResultsViewProps = {
  data: GameFinishedPayload;
  playerId: string;
  isHost: boolean;
  loading: boolean;
  onPlayAgain: () => void;
  onLeaveRoom: () => void;
};

export function FinalResultsView({
  data,
  playerId,
  isHost,
  loading,
  onPlayAgain,
  onLeaveRoom,
}: FinalResultsViewProps) {
  const topThree = data.leaderboard.slice(0, 3);
  const winnerNames = data.winners.map((w) => w.name).join(" & ");

  return (
    <div className="space-y-6" data-testid="final-results-screen">
      <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-b from-amber-500/15 via-violet-500/10 to-transparent p-6 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40">
          <Trophy className="size-7" />
        </div>
        <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-amber-300">
          {data.isTie ? "Co-Champions!" : "Tournament Champion"}
        </p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{winnerNames}</h2>
        <p className="mt-1 font-mono text-sm text-muted-foreground">
          {(data.winners[0]?.score ?? 0).toLocaleString()} pts • {data.totalQuestions} questions
        </p>
      </div>

      {/* Podium */}
      {topThree.length >= 2 ? (
        <div className="grid grid-cols-3 items-end gap-2 sm:gap-3">
          {[topThree[1], topThree[0], topThree[2]].map((entry, slot) => {
            if (!entry) return <div key={slot} />;
            const heights = ["h-24", "h-32", "h-20"];
            const colors = [
              "border-slate-300/30 bg-slate-400/10",
              "border-amber-400/40 bg-amber-500/15",
              "border-orange-400/30 bg-orange-500/10",
            ];
            return (
              <div key={entry.id} className="flex flex-col items-center text-center">
                <p className="w-full truncate text-xs font-semibold sm:text-sm">
                  {entry.name}
                </p>
                <p className="mb-1.5 font-mono text-[11px] text-muted-foreground">
                  {entry.score.toLocaleString()}
                </p>
                <div
                  className={`flex w-full items-start justify-center rounded-t-xl border pt-3 font-bold ${heights[slot]} ${colors[slot]}`}
                >
                  #{entry.rank}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      <div>
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Final Standings
        </h3>
        <LeaderboardList entries={data.leaderboard} playerId={playerId} />
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        {isHost ? (
          <button
            type="button"
            data-testid="play-again-btn"
            disabled={loading}
            onClick={onPlayAgain}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
          >
            <RotateCcw className="size-4" />
            Play Again
          </button>
        ) : (
          <div className="flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-center text-xs text-muted-foreground">
            Host can start another round anytime
          </div>
        )}
        <button
          type="button"
          onClick={onLeaveRoom}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold transition hover:border-white/30 hover:bg-white/10"
        >
          <LogOut className="size-4" />
          Exit
        </button>
      </div>
    </div>
  );
}
