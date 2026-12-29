"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Sparkles, Users } from "lucide-react";
import type { AnswerProgress, QuestionPayload } from "@/types/game";

type QuizViewProps = {
  question: QuestionPayload;
  progress: AnswerProgress;
  selectedOption: number | null;
  locked: boolean;
  submitting: boolean;
  myScore: number;
  myStreak: number;
  clockOffsetMs: number;
  onSubmitAnswer: (optionIndex: number) => void;
};

const OPTION_LABELS = ["A", "B", "C", "D"];

export function QuizView({
  question,
  progress,
  selectedOption,
  locked,
  submitting,
  myScore,
  myStreak,
  clockOffsetMs,
  onSubmitAnswer,
}: QuizViewProps) {
  const [remainingMs, setRemainingMs] = useState(() => {
    const serverNow = Date.now() + clockOffsetMs;
    return Math.max(0, question.endsAt - serverNow);
  });

  useEffect(() => {
    const tick = () => {
      const serverNow = Date.now() + clockOffsetMs;
      setRemainingMs(Math.max(0, question.endsAt - serverNow));
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [question.endsAt, clockOffsetMs]);

  const totalMs = Math.max(1000, question.timeLimit * 1000);
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
  const timeUp = remainingMs <= 0;

  const timerColor =
    secondsLeft <= 3
      ? "bg-red-500"
      : secondsLeft <= 6
      ? "bg-amber-400"
      : "bg-violet-500";

  const timerTextColor =
    secondsLeft <= 3
      ? "text-red-400"
      : secondsLeft <= 6
      ? "text-amber-300"
      : "text-violet-300";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-300">
            Q {question.index + 1} / {question.total}
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-muted-foreground">
            {question.category}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold">
          {myStreak >= 2 ? (
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Sparkles className="size-3.5" />
              {myStreak} streak
            </span>
          ) : null}
          <span className="rounded-lg bg-white/5 px-2.5 py-1 font-mono text-white">
            {myScore.toLocaleString()} pts
          </span>
        </div>
      </div>

      {/* Countdown Timer */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className={`inline-flex items-center gap-1.5 font-semibold ${timerTextColor}`}>
            <Clock className="size-3.5" />
            {timeUp ? "Time's up!" : `${secondsLeft}s left`}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Users className="size-3.5" />
            {progress.answeredCount} / {progress.totalPlayers} answered
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-100 ${timerColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
        <h2
          data-testid="question-text"
          className="text-lg font-semibold leading-snug text-balance sm:text-xl"
        >
          {question.question}
        </h2>
      </div>

      {/* Answer Options */}
      <div className="grid gap-3 sm:grid-cols-2">
        {question.options.map((option, index) => {
          const isSelected = selectedOption === index;
          const disabled = locked || submitting || timeUp;

          return (
            <button
              key={`${question.id}-${index}`}
              type="button"
              data-testid={`option-${index}`}
              disabled={disabled}
              onClick={() => onSubmitAnswer(index)}
              className={`group flex min-h-[4rem] w-full cursor-pointer items-center gap-3.5 rounded-xl border p-4 text-left transition ${
                isSelected
                  ? "border-violet-400 bg-violet-600/25 text-white ring-2 ring-violet-500/40"
                  : disabled
                  ? "cursor-not-allowed border-white/10 bg-white/[0.02] text-muted-foreground opacity-65"
                  : "border-white/15 bg-white/[0.04] text-white hover:border-violet-400/70 hover:bg-violet-500/15"
              }`}
            >
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition ${
                  isSelected
                    ? "bg-violet-500 text-white"
                    : "bg-white/10 text-violet-300 group-hover:bg-violet-500/30"
                }`}
              >
                {OPTION_LABELS[index]}
              </span>
              <span className="text-sm font-medium leading-snug sm:text-base">
                {option}
              </span>
            </button>
          );
        })}
      </div>

      {locked ? (
        <div
          data-testid="answer-locked-banner"
          className="flex items-center justify-center gap-2 rounded-xl border border-violet-400/25 bg-violet-500/10 px-4 py-3 text-sm font-medium text-violet-200"
        >
          <CheckCircle2 className="size-4 text-violet-400" />
          Answer locked in! Waiting for other players...
        </div>
      ) : timeUp ? (
        <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-center text-sm font-medium text-amber-200">
          Time is up! Revealing the correct answer...
        </div>
      ) : null}
    </div>
  );
}
