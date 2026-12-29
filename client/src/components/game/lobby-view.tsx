"use client";

import { useState } from "react";
import { Check, Copy, Crown, Link2, LogOut, Play, Users } from "lucide-react";
import type { RoomState } from "@/types/game";

type LobbyViewProps = {
  room: RoomState;
  playerId: string;
  isHost: boolean;
  loading: boolean;
  onStartGame: () => void;
  onChangeQuestionCount: (count: number) => void;
  onLeaveRoom: () => void;
};

const ROUND_OPTIONS = [5, 10, 15];

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function LobbyView({
  room,
  playerId,
  isHost,
  loading,
  onStartGame,
  onChangeQuestionCount,
  onLeaveRoom,
}: LobbyViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  const copyInviteLink = async () => {
    try {
      const url = `${window.location.origin}/play?code=${room.code}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  const canStart = room.players.length >= 2;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-violet-500/25 bg-violet-500/5 p-5 text-center sm:p-6">
        <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
          Room Code
        </p>
        <p
          data-testid="room-code-display"
          className="mt-2 font-mono text-4xl font-bold tracking-[0.25em] text-violet-400 sm:text-5xl"
        >
          {room.code}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Share this code or invite link with your colleagues.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={copyCode}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium transition hover:border-violet-400/60 hover:bg-white/10"
          >
            {copiedCode ? (
              <>
                <Check className="size-3.5 text-emerald-400" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="size-3.5" />
                Copy Code
              </>
            )}
          </button>

          <button
            type="button"
            onClick={copyInviteLink}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium transition hover:border-violet-400/60 hover:bg-white/10"
          >
            {copiedLink ? (
              <>
                <Check className="size-3.5 text-emerald-400" />
                Link Copied!
              </>
            ) : (
              <>
                <Link2 className="size-3.5" />
                Copy Invite Link
              </>
            )}
          </button>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            <Users className="size-4 text-violet-400" />
            Players ({room.players.length})
          </h2>
          <span className="text-xs text-muted-foreground">
            {room.settings.questionCount} questions • {room.settings.timePerQuestion}s each
          </span>
        </div>

        <ul className="grid gap-2.5 sm:grid-cols-2" data-testid="player-list">
          {room.players.map((player) => {
            const isSelf = player.id === playerId;
            return (
              <li
                key={player.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-xs font-semibold text-violet-300">
                    {getInitials(player.name) || "P"}
                  </span>
                  <span className="truncate text-sm font-medium">
                    {player.name}
                    {isSelf ? (
                      <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                        (You)
                      </span>
                    ) : null}
                  </span>
                </div>

                {player.isHost ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-violet-400/30 bg-violet-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-violet-300">
                    <Crown className="size-3" />
                    Host
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>

      {isHost ? (
        <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-muted-foreground">
              Rounds per game
            </span>
            <div className="flex gap-1.5">
              {ROUND_OPTIONS.map((count) => {
                const selected = room.settings.questionCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    disabled={loading}
                    onClick={() => onChangeQuestionCount(count)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? "bg-violet-600 text-white"
                        : "border border-white/10 bg-white/5 text-muted-foreground hover:border-violet-400/50 hover:text-white"
                    }`}
                  >
                    {count} Qs
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            data-testid="start-game-btn"
            onClick={onStartGame}
            disabled={!canStart || loading}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="size-4 fill-current" />
            {loading
              ? "Starting..."
              : canStart
              ? "Start Game"
              : "Waiting for at least 1 more player..."}
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center">
          <p className="text-sm text-muted-foreground">
            Waiting for the host to start the quiz...
          </p>
        </div>
      )}

      <div className="flex justify-center">
        <button
          type="button"
          onClick={onLeaveRoom}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground transition hover:text-red-400"
        >
          <LogOut className="size-3.5" />
          Leave room
        </button>
      </div>
    </div>
  );
}
