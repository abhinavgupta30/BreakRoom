"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, LogIn, Plus, Wifi, WifiOff } from "lucide-react";
import { LobbyView } from "@/components/game/lobby-view";
import { QuizView } from "@/components/game/quiz-view";
import {
  FinalResultsView,
  RoundResultView,
} from "@/components/game/results-view";
import { getServerUrl, getSocket } from "@/lib/socket";
import type {
  AnswerProgress,
  GameFinishedPayload,
  QuestionPayload,
  RoomActionResponse,
  RoomState,
  RoundResult,
} from "@/types/game";

const ACTION_TIMEOUT_MS = 8000;

function PlayArenaContent() {
  const searchParams = useSearchParams();
  const initialCode = (searchParams.get("code") || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);

  const [name, setName] = useState("");
  const [roomCodeInput, setRoomCodeInput] = useState(initialCode);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [playerId, setPlayerId] = useState(() => {
    if (typeof window === "undefined") return "";
    return getSocket().id ?? "";
  });
  const [connState, setConnState] = useState<
    "idle" | "connecting" | "connected" | "error"
  >(() => {
    if (typeof window === "undefined") return "idle";
    return getSocket().connected ? "connected" : "idle";
  });
  const [loadingAction, setLoadingAction] = useState<
    "" | "create" | "join" | "start" | "next" | "replay" | "settings"
  >("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Active quiz state
  const [question, setQuestion] = useState<QuestionPayload | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [progress, setProgress] = useState<AnswerProgress>({
    answeredCount: 0,
    totalPlayers: 0,
    answeredPlayerIds: [],
  });
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answerLocked, setAnswerLocked] = useState(false);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);

  // Results state
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);
  const [finalResults, setFinalResults] = useState<GameFinishedPayload | null>(
    null
  );

  const noticeTimerRef = useRef<number | null>(null);
  const joinInputRef = useRef<HTMLInputElement | null>(null);

  const showNotice = useCallback((text: string) => {
    setNotice(text);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice("");
    }, 3500);
  }, []);

  useEffect(() => {
    if (searchParams.get("mode") === "join") {
      joinInputRef.current?.focus();
    }
  }, [searchParams]);

  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      setConnState("connected");
      if (socket.id) setPlayerId(socket.id);
    };

    const onDisconnect = () => {
      setConnState("idle");
    };

    const onConnectError = () => {
      setConnState("error");
    };

    const onRoomUpdated = (data: RoomState) => {
      if (!data?.code) return;
      setRoom(data);
      if (data.notice) {
        showNotice(data.notice);
      }
    };

    const onGameStarted = (data: RoomState) => {
      setRoom(data);
      setRoundResult(null);
      setFinalResults(null);
      setError("");
    };

    const onQuestionStarted = (payload: {
      question: QuestionPayload;
      progress: AnswerProgress;
    }) => {
      setQuestion(payload.question);
      setClockOffsetMs(payload.question.serverTime - Date.now());
      setProgress(payload.progress);
      setSelectedOption(null);
      setAnswerLocked(false);
      setSubmittingAnswer(false);
      setRoundResult(null);
      setError("");
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              status: "playing",
              currentQuestionIndex: payload.question.index,
              totalQuestions: payload.question.total,
            }
          : prev
      );
    };

    const onAnswerProgress = (data: AnswerProgress) => {
      setProgress(data);
    };

    const onRoundEnded = (data: RoundResult) => {
      setRoundResult(data);
      setSubmittingAnswer(false);
      setRoom((prev) => (prev ? { ...prev, status: "round_end" } : prev));
    };

    const onGameFinished = (data: GameFinishedPayload) => {
      setFinalResults(data);
      setRoundResult(null);
      setRoom((prev) => (prev ? { ...prev, status: "finished" } : prev));
    };

    const onRoomReset = (data: RoomState) => {
      setRoom(data);
      setQuestion(null);
      setRoundResult(null);
      setFinalResults(null);
      setSelectedOption(null);
      setAnswerLocked(false);
      setError("");
      if (data.notice) {
        showNotice(data.notice);
      }
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("room-updated", onRoomUpdated);
    socket.on("game-started", onGameStarted);
    socket.on("question-started", onQuestionStarted);
    socket.on("answer-progress", onAnswerProgress);
    socket.on("round-ended", onRoundEnded);
    socket.on("game-finished", onGameFinished);
    socket.on("room-reset", onRoomReset);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("room-updated", onRoomUpdated);
      socket.off("game-started", onGameStarted);
      socket.off("question-started", onQuestionStarted);
      socket.off("answer-progress", onAnswerProgress);
      socket.off("round-ended", onRoundEnded);
      socket.off("game-finished", onGameFinished);
      socket.off("room-reset", onRoomReset);
      if (noticeTimerRef.current) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, [showNotice]);

  /**
   * Ensures socket connection without leaking listeners or hanging buttons.
   */
  const ensureConnected = useCallback((): Promise<ReturnType<typeof getSocket>> => {
    const socket = getSocket();
    if (socket.connected) {
      return Promise.resolve(socket);
    }

    setConnState("connecting");

    return new Promise((resolve, reject) => {
      const cleanup = () => {
        window.clearTimeout(timer);
        socket.off("connect", onConnect);
        socket.off("connect_error", onError);
      };

      const onConnect = () => {
        cleanup();
        setConnState("connected");
        if (socket.id) setPlayerId(socket.id);
        resolve(socket);
      };

      const onError = (err: Error) => {
        cleanup();
        setConnState("error");
        reject(
          new Error(
            `Could not reach server (${getServerUrl()}): ${err.message}`
          )
        );
      };

      const timer = window.setTimeout(() => {
        cleanup();
        setConnState("error");
        reject(
          new Error(
            `Connection timed out. Make sure the backend is running at ${getServerUrl()}.`
          )
        );
      }, ACTION_TIMEOUT_MS);

      socket.on("connect", onConnect);
      socket.on("connect_error", onError);
      socket.connect();
    });
  }, []);

  const emitWithTimeout = useCallback(
    async <T extends { success: boolean; message?: string }>(
      event: string,
      payload: Record<string, unknown>
    ): Promise<T> => {
      const socket = await ensureConnected();
      return new Promise<T>((resolve, reject) => {
        socket
          .timeout(ACTION_TIMEOUT_MS)
          .emit(event, payload, (err: Error | null, response: T) => {
            if (err) {
              reject(new Error("Server did not respond in time. Please try again."));
              return;
            }
            resolve(response);
          });
      });
    },
    [ensureConnected]
  );

  const handleCreateRoom = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter your name before creating a room.");
      return;
    }

    setError("");
    setLoadingAction("create");
    try {
      const response = await emitWithTimeout<RoomActionResponse>("create-room", {
        hostName: trimmed,
      });

      if (!response?.success || !response.room) {
        setError(response?.message || "Could not create room.");
        return;
      }

      if (response.playerId) setPlayerId(response.playerId);
      setRoom(response.room);
      setRoomCodeInput(response.room.code);
      setQuestion(null);
      setRoundResult(null);
      setFinalResults(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create room.");
    } finally {
      setLoadingAction("");
    }
  };

  const handleJoinRoom = async () => {
    const trimmedName = name.trim();
    const cleanedCode = roomCodeInput
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

    if (!trimmedName) {
      setError("Please enter your name.");
      return;
    }
    if (cleanedCode.length !== 6) {
      setError("Room code must be exactly 6 characters.");
      return;
    }

    setError("");
    setLoadingAction("join");
    try {
      const response = await emitWithTimeout<RoomActionResponse>("join-room", {
        roomCode: cleanedCode,
        playerName: trimmedName,
      });

      if (!response?.success || !response.room) {
        setError(response?.message || "Could not join room.");
        return;
      }

      if (response.playerId) setPlayerId(response.playerId);
      setRoom(response.room);
      setQuestion(null);
      setRoundResult(null);
      setFinalResults(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join room.");
    } finally {
      setLoadingAction("");
    }
  };

  const handleChangeQuestionCount = async (questionCount: number) => {
    if (!room) return;
    setError("");
    setLoadingAction("settings");
    try {
      const response = await emitWithTimeout<RoomActionResponse>(
        "update-settings",
        { roomCode: room.code, questionCount }
      );
      if (!response?.success) {
        setError(response?.message || "Could not update game settings.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update settings.");
    } finally {
      setLoadingAction("");
    }
  };

  const handleStartGame = async () => {
    if (!room) return;
    setError("");
    setLoadingAction("start");
    try {
      const response = await emitWithTimeout<{
        success: boolean;
        message?: string;
      }>("start-game", { roomCode: room.code });
      if (!response?.success) {
        setError(response?.message || "Could not start the game.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start game.");
    } finally {
      setLoadingAction("");
    }
  };

  const handleSubmitAnswer = async (optionIndex: number) => {
    if (!room || answerLocked || submittingAnswer) return;
    setError("");
    setSelectedOption(optionIndex);
    setSubmittingAnswer(true);
    try {
      const response = await emitWithTimeout<{
        success: boolean;
        message?: string;
      }>("submit-answer", { roomCode: room.code, optionIndex });

      if (!response?.success) {
        setSelectedOption(null);
        setError(response?.message || "Could not submit answer.");
        return;
      }

      setAnswerLocked(true);
    } catch (err) {
      setSelectedOption(null);
      setError(err instanceof Error ? err.message : "Could not submit answer.");
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleNextQuestion = async () => {
    if (!room) return;
    setError("");
    setLoadingAction("next");
    try {
      const response = await emitWithTimeout<{
        success: boolean;
        message?: string;
      }>("next-question", { roomCode: room.code });
      if (!response?.success) {
        setError(response?.message || "Could not load next question.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to advance round.");
    } finally {
      setLoadingAction("");
    }
  };

  const handlePlayAgain = async () => {
    if (!room) return;
    setError("");
    setLoadingAction("replay");
    try {
      const response = await emitWithTimeout<RoomActionResponse>("play-again", {
        roomCode: room.code,
      });
      if (!response?.success) {
        setError(response?.message || "Could not reset room.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset room.");
    } finally {
      setLoadingAction("");
    }
  };

  const handleLeaveRoom = async () => {
    try {
      const socket = getSocket();
      if (socket.connected) {
        socket.emit("leave-room");
      }
    } catch {
      // ignore disconnect errors
    }
    setRoom(null);
    setQuestion(null);
    setRoundResult(null);
    setFinalResults(null);
    setSelectedOption(null);
    setAnswerLocked(false);
    setError("");
    setNotice("");
  };

  const myPlayer = room?.players.find((p) => p.id === playerId);
  const isHost = Boolean(
    room && (room.hostSocketId === playerId || myPlayer?.isHost)
  );
  const busy = loadingAction !== "";

  return (
    <main className="relative flex min-h-screen flex-col bg-background text-foreground">
      {/* Background accent glow matching landing page */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,oklch(0.42_0.14_292/0.28),transparent_50%),radial-gradient(ellipse_at_bottom_right,oklch(0.32_0.08_250/0.25),transparent_45%)]"
      />

      {/* Top Bar */}
      <header className="relative z-10 border-b border-border bg-background/70 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Home
          </Link>

          <span className="text-sm font-semibold tracking-tight">
            BreakRoom <span className="text-violet-400">Arena</span>
          </span>

          <span
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
            title={`Backend: ${getServerUrl()}`}
          >
            {connState === "connected" ? (
              <>
                <Wifi className="size-3.5 text-emerald-400" />
                <span className="hidden sm:inline text-emerald-400">Live</span>
              </>
            ) : connState === "connecting" ? (
              <>
                <Loader2 className="size-3.5 animate-spin text-violet-400" />
                <span className="hidden sm:inline">Connecting</span>
              </>
            ) : connState === "error" ? (
              <>
                <WifiOff className="size-3.5 text-red-400" />
                <span className="hidden sm:inline text-red-400">Offline</span>
              </>
            ) : (
              <>
                <span className="size-2 rounded-full bg-white/30" />
                <span className="hidden sm:inline">Ready</span>
              </>
            )}
          </span>
        </div>
      </header>

      {/* Main Arena Card */}
      <div className="relative z-10 flex flex-1 items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-card/85 p-5 shadow-2xl shadow-black/30 backdrop-blur-sm sm:p-8">
          {!room ? (
            <>
              <div className="text-center">
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  BreakRoom <span className="text-violet-400">Arena</span>
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Create a room to host or enter a 6-character code to join your team.
                </p>
              </div>

              <div className="mt-7 space-y-4">
                <div>
                  <label
                    htmlFor="player-name"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted-foreground"
                  >
                    Your Name
                  </label>
                  <input
                    id="player-name"
                    data-testid="name-input"
                    type="text"
                    maxLength={25}
                    autoComplete="name"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm outline-none transition placeholder:text-white/35 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
                    placeholder="e.g. Alex"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !busy) {
                        if (roomCodeInput.trim().length === 6) {
                          handleJoinRoom();
                        } else {
                          handleCreateRoom();
                        }
                      }
                    }}
                  />
                </div>

                <button
                  type="button"
                  data-testid="create-room-btn"
                  disabled={busy}
                  onClick={handleCreateRoom}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loadingAction === "create" ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Creating room...
                    </>
                  ) : (
                    <>
                      <Plus className="size-4" />
                      Create Room
                    </>
                  )}
                </button>
              </div>

              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                  Or join a room
                </span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="room-code"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted-foreground"
                  >
                    Room Code
                  </label>
                  <input
                    ref={joinInputRef}
                    id="room-code"
                    data-testid="room-code-input"
                    type="text"
                    maxLength={6}
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-center font-mono text-lg font-semibold uppercase tracking-[0.25em] outline-none transition placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-white/35 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
                    placeholder="Enter 6-character code"
                    value={roomCodeInput}
                    onChange={(e) => {
                      const sanitized = e.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, "")
                        .slice(0, 6);
                      setRoomCodeInput(sanitized);
                      if (error) setError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !busy) {
                        handleJoinRoom();
                      }
                    }}
                  />
                </div>

                <button
                  type="button"
                  data-testid="join-room-btn"
                  disabled={busy}
                  onClick={handleJoinRoom}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-violet-500/70 bg-violet-500/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loadingAction === "join" ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Joining room...
                    </>
                  ) : (
                    <>
                      <LogIn className="size-4" />
                      Join Game
                    </>
                  )}
                </button>
              </div>
            </>
          ) : room.status === "waiting" ? (
            <LobbyView
              room={room}
              playerId={playerId}
              isHost={isHost}
              loading={busy}
              onStartGame={handleStartGame}
              onChangeQuestionCount={handleChangeQuestionCount}
              onLeaveRoom={handleLeaveRoom}
            />
          ) : room.status === "playing" && question ? (
            <QuizView
              question={question}
              progress={progress}
              selectedOption={selectedOption}
              locked={answerLocked}
              submitting={submittingAnswer}
              myScore={myPlayer?.score ?? 0}
              myStreak={myPlayer?.streak ?? 0}
              clockOffsetMs={clockOffsetMs}
              onSubmitAnswer={handleSubmitAnswer}
            />
          ) : room.status === "round_end" && roundResult ? (
            <RoundResultView
              result={roundResult}
              playerId={playerId}
              isHost={isHost}
              loading={busy}
              onNextQuestion={handleNextQuestion}
            />
          ) : room.status === "finished" && finalResults ? (
            <FinalResultsView
              data={finalResults}
              playerId={playerId}
              isHost={isHost}
              loading={busy}
              onPlayAgain={handlePlayAgain}
              onLeaveRoom={handleLeaveRoom}
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-muted-foreground">
              <Loader2 className="size-6 animate-spin text-violet-400" />
              <p className="text-sm">Loading round...</p>
            </div>
          )}

          {notice ? (
            <p className="mt-4 rounded-xl border border-violet-400/20 bg-violet-500/10 px-3.5 py-2 text-center text-xs font-medium text-violet-200">
              {notice}
            </p>
          ) : null}

          {error ? (
            <p
              data-testid="error-banner"
              role="alert"
              className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-center text-sm text-red-300"
            >
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </main>
  );
}

export default function PlayPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-violet-400" />
        </main>
      }
    >
      <PlayArenaContent />
    </Suspense>
  );
}
