import { selectShuffledQuestions } from "../data/questions.js";

const rooms = new Map();
const ALLOWED_QUESTION_COUNTS = [5, 10, 15];
const DEFAULT_TIME_LIMIT_SECONDS = 15;
const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateRoomCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_CHARS.charAt(
      Math.floor(Math.random() * ROOM_CODE_CHARS.length)
    );
  }
  return code;
}

function normalizeCode(roomCode) {
  return typeof roomCode === "string" ? roomCode.trim().toUpperCase() : "";
}

function sanitizeName(name) {
  if (typeof name !== "string") return "";
  return name.trim().replace(/\s+/g, " ").slice(0, 25);
}

function clearRoomTimer(room) {
  if (room?.timerId) {
    clearTimeout(room.timerId);
    room.timerId = null;
  }
}

export function getLeaderboard(room) {
  const sorted = [...room.players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    return a.name.localeCompare(b.name);
  });

  let currentRank = 1;
  return sorted.map((player, index) => {
    if (index > 0) {
      const prev = sorted[index - 1];
      if (player.score !== prev.score) {
        currentRank = index + 1;
      }
    }
    return {
      id: player.id,
      name: player.name,
      isHost: player.isHost,
      score: player.score,
      streak: player.streak,
      correctCount: player.correctCount,
      lastPoints: player.lastPoints,
      lastCorrect: player.lastCorrect,
      rank: currentRank,
    };
  });
}

export function getPublicRoomState(room) {
  return {
    code: room.code,
    hostSocketId: room.hostSocketId,
    status: room.status,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      score: p.score,
      streak: p.streak,
      correctCount: p.correctCount,
      lastPoints: p.lastPoints,
      lastCorrect: p.lastCorrect,
    })),
    settings: { ...room.settings },
    currentQuestionIndex: room.currentQuestionIndex,
    totalQuestions: room.questions.length || room.settings.questionCount,
  };
}

export function getPublicQuestion(room) {
  const q = room.questions[room.currentQuestionIndex];
  if (!q) return null;

  return {
    id: q.id,
    index: room.currentQuestionIndex,
    total: room.questions.length,
    category: q.category,
    question: q.question,
    options: [...q.options],
    timeLimit: q.timeLimit || room.settings.timePerQuestion,
    startedAt: room.questionStartedAt,
    endsAt: room.questionEndsAt,
    serverTime: Date.now(),
  };
}

export function getAnswerProgress(room) {
  return {
    answeredCount: room.answers.size,
    totalPlayers: room.players.length,
    answeredPlayerIds: [...room.answers.keys()],
  };
}

export function createRoom(hostName, hostSocketId) {
  const cleanName = sanitizeName(hostName);
  if (!cleanName) {
    throw new Error("Please enter a valid host name.");
  }

  let roomCode;
  do {
    roomCode = generateRoomCode();
  } while (rooms.has(roomCode));

  const room = {
    code: roomCode,
    hostSocketId,
    status: "waiting",
    players: [
      {
        id: hostSocketId,
        name: cleanName,
        isHost: true,
        score: 0,
        streak: 0,
        correctCount: 0,
        lastPoints: 0,
        lastCorrect: null,
      },
    ],
    settings: {
      questionCount: 10,
      timePerQuestion: DEFAULT_TIME_LIMIT_SECONDS,
    },
    questions: [],
    currentQuestionIndex: -1,
    questionStartedAt: null,
    questionEndsAt: null,
    answers: new Map(),
    timerId: null,
    lastRoundResult: null,
  };

  rooms.set(roomCode, room);
  return room;
}

export function joinRoom(roomCode, playerName, socketId) {
  const code = normalizeCode(roomCode);
  const cleanName = sanitizeName(playerName);

  if (!code || code.length !== 6) {
    throw new Error("Room code must be 6 characters.");
  }

  if (!cleanName) {
    throw new Error("Please enter a valid player name.");
  }

  const room = rooms.get(code);
  if (!room) {
    throw new Error("Room not found. Check the code and try again.");
  }

  if (room.status !== "waiting") {
    throw new Error("Game has already started in this room.");
  }

  const alreadyInRoom = room.players.some((player) => player.id === socketId);
  if (alreadyInRoom) {
    return room;
  }

  const nameExists = room.players.some(
    (player) => player.name.toLowerCase() === cleanName.toLowerCase()
  );

  if (nameExists) {
    throw new Error("This player name is already taken in this room.");
  }

  room.players.push({
    id: socketId,
    name: cleanName,
    isHost: false,
    score: 0,
    streak: 0,
    correctCount: 0,
    lastPoints: 0,
    lastCorrect: null,
  });

  return room;
}

export function getRoom(roomCode) {
  return rooms.get(normalizeCode(roomCode));
}

export function getActiveStats() {
  let activePlayers = 0;
  for (const room of rooms.values()) {
    activePlayers += room.players.length;
  }
  return {
    activeRooms: rooms.size,
    activePlayers,
  };
}

export function updateRoomSettings(roomCode, socketId, { questionCount }) {
  const room = rooms.get(normalizeCode(roomCode));
  if (!room) {
    throw new Error("Room not found.");
  }
  if (room.hostSocketId !== socketId) {
    throw new Error("Only the host can change game settings.");
  }
  if (room.status !== "waiting") {
    throw new Error("Cannot change settings after the game starts.");
  }

  const count = Number(questionCount);
  if (!ALLOWED_QUESTION_COUNTS.includes(count)) {
    throw new Error("Question count must be 5, 10, or 15.");
  }

  room.settings.questionCount = count;
  return room;
}

export function startRoom(roomCode, socketId) {
  const room = rooms.get(normalizeCode(roomCode));
  if (!room) {
    throw new Error("Room not found.");
  }

  if (room.hostSocketId !== socketId) {
    throw new Error("Only the host can start the game.");
  }

  if (room.players.length < 2) {
    throw new Error("At least two players are required to start.");
  }

  clearRoomTimer(room);

  // Reset all player stats for a fresh tournament
  for (const player of room.players) {
    player.score = 0;
    player.streak = 0;
    player.correctCount = 0;
    player.lastPoints = 0;
    player.lastCorrect = null;
  }

  room.questions = selectShuffledQuestions(room.settings.questionCount);
  room.currentQuestionIndex = -1;
  room.answers.clear();
  room.lastRoundResult = null;
  room.status = "playing";

  return room;
}

export function beginNextQuestion(roomCode) {
  const room = rooms.get(normalizeCode(roomCode));
  if (!room) return null;

  clearRoomTimer(room);

  const nextIndex = room.currentQuestionIndex + 1;
  if (nextIndex >= room.questions.length) {
    room.status = "finished";
    room.questionStartedAt = null;
    room.questionEndsAt = null;
    return { finished: true, room };
  }

  room.currentQuestionIndex = nextIndex;
  room.status = "playing";
  room.answers.clear();

  const question = room.questions[nextIndex];
  const timeLimitSec = question.timeLimit || room.settings.timePerQuestion;
  const now = Date.now();
  room.questionStartedAt = now;
  room.questionEndsAt = now + timeLimitSec * 1000;

  for (const player of room.players) {
    player.lastPoints = 0;
    player.lastCorrect = null;
  }

  return { finished: false, room, question: getPublicQuestion(room), timeLimitSec };
}

export function submitAnswer(roomCode, socketId, optionIndex) {
  const room = rooms.get(normalizeCode(roomCode));
  if (!room) {
    throw new Error("Room not found.");
  }

  if (room.status !== "playing") {
    throw new Error("Answers are not being accepted right now.");
  }

  const player = room.players.find((p) => p.id === socketId);
  if (!player) {
    throw new Error("You are not a player in this room.");
  }

  if (room.answers.has(socketId)) {
    throw new Error("You have already submitted an answer for this round.");
  }

  const idx = Number(optionIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx > 3) {
    throw new Error("Invalid answer option.");
  }

  const now = Date.now();
  // Small 500ms grace buffer for network transit latency
  if (room.questionEndsAt && now > room.questionEndsAt + 500) {
    throw new Error("Time is up for this question.");
  }

  const question = room.questions[room.currentQuestionIndex];
  const isCorrect = idx === question.correctIndex;

  let points = 0;
  if (isCorrect) {
    const durationMs = Math.max(1000, room.questionEndsAt - room.questionStartedAt);
    const remainingMs = Math.max(0, room.questionEndsAt - now);
    const speedRatio = Math.min(1, remainingMs / durationMs);
    const nextStreak = player.streak + 1;
    const streakBonus = Math.min(nextStreak - 1, 3) * 100;
    points = 1000 + Math.round(500 * speedRatio) + streakBonus;
  }

  room.answers.set(socketId, {
    optionIndex: idx,
    submittedAt: now,
    isCorrect,
    points,
  });

  const allAnswered = room.players.length > 0 && room.answers.size >= room.players.length;

  return {
    room,
    allAnswered,
    progress: getAnswerProgress(room),
  };
}

export function finalizeCurrentRound(roomCode) {
  const room = rooms.get(normalizeCode(roomCode));
  if (!room || room.status !== "playing") return null;

  clearRoomTimer(room);

  const question = room.questions[room.currentQuestionIndex];
  if (!question) return null;

  const optionCounts = [0, 0, 0, 0];
  const playerOutcomes = {};

  for (const player of room.players) {
    const answer = room.answers.get(player.id);
    if (answer) {
      optionCounts[answer.optionIndex] = (optionCounts[answer.optionIndex] || 0) + 1;
      if (answer.isCorrect) {
        player.streak += 1;
        player.correctCount += 1;
        player.score += answer.points;
        player.lastPoints = answer.points;
        player.lastCorrect = true;
      } else {
        player.streak = 0;
        player.lastPoints = 0;
        player.lastCorrect = false;
      }
      playerOutcomes[player.id] = {
        selectedOption: answer.optionIndex,
        isCorrect: answer.isCorrect,
        pointsEarned: answer.points,
        streak: player.streak,
      };
    } else {
      player.streak = 0;
      player.lastPoints = 0;
      player.lastCorrect = false;
      playerOutcomes[player.id] = {
        selectedOption: null,
        isCorrect: false,
        pointsEarned: 0,
        streak: 0,
      };
    }
  }

  room.status = "round_end";
  const leaderboard = getLeaderboard(room);
  const isLastQuestion = room.currentQuestionIndex + 1 >= room.questions.length;

  const roundResult = {
    questionIndex: room.currentQuestionIndex,
    totalQuestions: room.questions.length,
    question: question.question,
    options: question.options,
    correctIndex: question.correctIndex,
    explanation: question.explanation,
    optionCounts,
    playerOutcomes,
    leaderboard,
    isLastQuestion,
    status: room.status,
  };

  room.lastRoundResult = roundResult;
  return { room, roundResult };
}

export function resetRoomForReplay(roomCode, socketId) {
  const room = rooms.get(normalizeCode(roomCode));
  if (!room) {
    throw new Error("Room not found.");
  }
  if (room.hostSocketId !== socketId) {
    throw new Error("Only the host can start a new tournament.");
  }

  clearRoomTimer(room);

  for (const player of room.players) {
    player.score = 0;
    player.streak = 0;
    player.correctCount = 0;
    player.lastPoints = 0;
    player.lastCorrect = null;
  }

  room.status = "waiting";
  room.questions = [];
  room.currentQuestionIndex = -1;
  room.questionStartedAt = null;
  room.questionEndsAt = null;
  room.answers.clear();
  room.lastRoundResult = null;

  return room;
}

export function removePlayer(socketId) {
  const affected = [];

  for (const [roomCode, room] of rooms.entries()) {
    const idx = room.players.findIndex((p) => p.id === socketId);
    if (idx === -1) continue;

    const removedPlayer = room.players[idx];
    room.players.splice(idx, 1);
    room.answers.delete(socketId);

    if (room.players.length === 0) {
      clearRoomTimer(room);
      rooms.delete(roomCode);
      affected.push({
        roomCode,
        deleted: true,
        removedPlayerName: removedPlayer.name,
      });
      continue;
    }

    let newHost = null;
    if (room.hostSocketId === socketId) {
      room.hostSocketId = room.players[0].id;
      room.players.forEach((p, i) => {
        p.isHost = i === 0;
      });
      newHost = room.players[0];
    }

    const shouldEndRound =
      room.status === "playing" &&
      room.players.length > 0 &&
      room.answers.size >= room.players.length;

    affected.push({
      roomCode,
      deleted: false,
      room,
      removedPlayerName: removedPlayer.name,
      newHostName: newHost ? newHost.name : null,
      shouldEndRound,
    });
  }

  return affected;
}

export function setRoomTimer(room, durationMs, onTimeout) {
  clearRoomTimer(room);
  room.timerId = setTimeout(() => {
    room.timerId = null;
    onTimeout();
  }, durationMs);
}

export function clearAllTimers() {
  for (const room of rooms.values()) {
    clearRoomTimer(room);
  }
}
