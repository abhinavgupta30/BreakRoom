import {
  beginNextQuestion,
  createRoom,
  finalizeCurrentRound,
  getAnswerProgress,
  getLeaderboard,
  getPublicRoomState,
  getRoom,
  joinRoom,
  removePlayer,
  resetRoomForReplay,
  setRoomTimer,
  startRoom,
  submitAnswer,
  updateRoomSettings,
} from "../services/roomService.js";

function emitRoundEnded(io, roomCode) {
  const result = finalizeCurrentRound(roomCode);
  if (!result) return;

  io.to(result.room.code).emit("round-ended", result.roundResult);
  io.to(result.room.code).emit("room-updated", getPublicRoomState(result.room));
}

function launchNextQuestion(io, roomCode) {
  const outcome = beginNextQuestion(roomCode);
  if (!outcome) return;

  if (outcome.finished) {
    const leaderboard = getLeaderboard(outcome.room);
    const topScore = leaderboard[0]?.score ?? 0;
    const winners = leaderboard.filter((p) => p.score === topScore);

    io.to(outcome.room.code).emit("game-finished", {
      roomCode: outcome.room.code,
      leaderboard,
      winners,
      isTie: winners.length > 1,
      totalQuestions: outcome.room.questions.length,
    });
    io.to(outcome.room.code).emit("room-updated", getPublicRoomState(outcome.room));
    return;
  }

  const { room, question, timeLimitSec } = outcome;

  io.to(room.code).emit("question-started", {
    question,
    progress: getAnswerProgress(room),
  });

  // Schedule authoritative server-side end of round
  setRoomTimer(room, timeLimitSec * 1000, () => {
    emitRoundEnded(io, room.code);
  });
}

function leavePreviousRooms(io, socket) {
  const affectedList = removePlayer(socket.id);
  for (const item of affectedList) {
    socket.leave(item.roomCode);
    if (item.deleted) continue;

    const notice = item.newHostName
      ? `${item.removedPlayerName} left. ${item.newHostName} is now the host.`
      : `${item.removedPlayerName} left the room.`;

    io.to(item.roomCode).emit("room-updated", {
      ...getPublicRoomState(item.room),
      notice,
    });

    if (item.shouldEndRound) {
      emitRoundEnded(io, item.roomCode);
    } else if (item.room.status === "playing") {
      io.to(item.roomCode).emit("answer-progress", getAnswerProgress(item.room));
    }
  }
}

export default function roomHandler(io, socket) {
  socket.on("create-room", (payload, callback) => {
    try {
      const hostName = payload?.hostName;
      if (typeof hostName !== "string" || !hostName.trim()) {
        throw new Error("Please enter a valid host name.");
      }

      leavePreviousRooms(io, socket);

      const room = createRoom(hostName, socket.id);
      socket.join(room.code);

      callback?.({
        success: true,
        playerId: socket.id,
        room: getPublicRoomState(room),
      });
    } catch (error) {
      callback?.({ success: false, message: error.message });
    }
  });

  socket.on("join-room", (payload, callback) => {
    try {
      const roomCode = payload?.roomCode;
      const playerName = payload?.playerName;

      if (
        typeof roomCode !== "string" ||
        typeof playerName !== "string" ||
        !roomCode.trim() ||
        !playerName.trim()
      ) {
        throw new Error("Room code and player name are required.");
      }

      leavePreviousRooms(io, socket);

      const room = joinRoom(roomCode, playerName, socket.id);
      socket.join(room.code);

      const publicRoom = getPublicRoomState(room);
      io.to(room.code).emit("room-updated", {
        ...publicRoom,
        notice: `${playerName.trim()} joined the room!`,
      });

      callback?.({
        success: true,
        playerId: socket.id,
        room: publicRoom,
      });
    } catch (error) {
      callback?.({ success: false, message: error.message });
    }
  });

  socket.on("leave-room", (_payload, callback) => {
    try {
      leavePreviousRooms(io, socket);
      callback?.({ success: true });
    } catch (error) {
      callback?.({ success: false, message: error.message });
    }
  });

  socket.on("update-settings", (payload, callback) => {
    try {
      const room = updateRoomSettings(payload?.roomCode, socket.id, {
        questionCount: payload?.questionCount,
      });

      const publicRoom = getPublicRoomState(room);
      io.to(room.code).emit("room-updated", {
        ...publicRoom,
        notice: `Round length set to ${room.settings.questionCount} questions.`,
      });

      callback?.({ success: true, room: publicRoom });
    } catch (error) {
      callback?.({ success: false, message: error.message });
    }
  });

  socket.on("start-game", (payload, callback) => {
    try {
      const roomCode = payload?.roomCode;
      if (typeof roomCode !== "string" || !roomCode.trim()) {
        throw new Error("Room code is required.");
      }

      const room = startRoom(roomCode, socket.id);
      const publicRoom = getPublicRoomState(room);

      io.to(room.code).emit("game-started", {
        ...publicRoom,
      });

      launchNextQuestion(io, room.code);

      callback?.({ success: true });
    } catch (error) {
      callback?.({ success: false, message: error.message });
    }
  });

  socket.on("submit-answer", (payload, callback) => {
    try {
      const { room, allAnswered, progress } = submitAnswer(
        payload?.roomCode,
        socket.id,
        payload?.optionIndex
      );

      io.to(room.code).emit("answer-progress", progress);
      callback?.({ success: true, lockedOption: Number(payload?.optionIndex) });

      if (allAnswered) {
        emitRoundEnded(io, room.code);
      }
    } catch (error) {
      callback?.({ success: false, message: error.message });
    }
  });

  socket.on("next-question", (payload, callback) => {
    try {
      const room = getRoom(payload?.roomCode);
      if (!room) {
        throw new Error("Room not found.");
      }
      if (room.hostSocketId !== socket.id) {
        throw new Error("Only the host can advance to the next round.");
      }
      if (room.status !== "round_end") {
        throw new Error("Wait for the current round to finish first.");
      }

      launchNextQuestion(io, room.code);
      callback?.({ success: true });
    } catch (error) {
      callback?.({ success: false, message: error.message });
    }
  });

  socket.on("play-again", (payload, callback) => {
    try {
      const room = resetRoomForReplay(payload?.roomCode, socket.id);
      const publicRoom = getPublicRoomState(room);

      io.to(room.code).emit("room-reset", {
        ...publicRoom,
        notice: "Host reset the room for a new tournament!",
      });

      callback?.({ success: true, room: publicRoom });
    } catch (error) {
      callback?.({ success: false, message: error.message });
    }
  });

  socket.on("disconnect", (reason) => {
    console.log(`User disconnected: ${socket.id} (${reason})`);
    leavePreviousRooms(io, socket);
  });
}
