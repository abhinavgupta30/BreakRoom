import assert from "node:assert/strict";
import { io } from "socket.io-client";

const SERVER_URL = process.env.TEST_SERVER_URL || "http://localhost:4000";

function connectClient(label) {
  return new Promise((resolve, reject) => {
    const socket = io(SERVER_URL, {
      transports: ["polling", "websocket"],
      reconnection: false,
      timeout: 5000,
    });
    socket.on("connect", () => resolve(socket));
    socket.on("connect_error", (err) =>
      reject(new Error(`${label} failed to connect: ${err.message}`))
    );
  });
}

function emitAck(socket, event, payload) {
  return new Promise((resolve, reject) => {
    socket.timeout(5000).emit(event, payload, (err, response) => {
      if (err) return reject(new Error(`${event} timed out`));
      resolve(response);
    });
  });
}

function waitForEvent(socket, event, timeoutMs = 6000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out waiting for ${event}`)),
      timeoutMs
    );
    socket.once(event, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

async function runTests() {
  const results = [];
  const pass = (name) => {
    results.push({ name, passed: true });
    console.log(`PASS: ${name}`);
  };

  let host, p2, p3;
  try {
    // Health check
    const healthRes = await fetch(`${SERVER_URL}/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, "ok");
    pass("GET /health returns status ok");

    host = await connectClient("Host");
    p2 = await connectClient("Player2");
    p3 = await connectClient("Player3");
    pass("Three clients connect cleanly via Socket.IO");

    // 1. Host creates room
    const createRes = await emitAck(host, "create-room", { hostName: "Abhinav" });
    assert.equal(createRes.success, true);
    assert.match(createRes.room.code, /^[A-Z0-9]{6}$/);
    assert.equal(createRes.room.players.length, 1);
    assert.equal(createRes.room.players[0].isHost, true);
    const roomCode = createRes.room.code;
    pass(`Host creates room (${roomCode})`);

    // 2. Starting with 1 player fails
    const earlyStart = await emitAck(host, "start-game", { roomCode });
    assert.equal(earlyStart.success, false);
    pass("Cannot start game with fewer than 2 players");

    // 3. Invalid room code
    const badJoin = await emitAck(p2, "join-room", {
      roomCode: "ZZZZZZ",
      playerName: "Priya",
    });
    assert.equal(badJoin.success, false);
    pass("Invalid room code is rejected");

    // 4. Duplicate player name (case-insensitive)
    const dupJoin = await emitAck(p2, "join-room", {
      roomCode,
      playerName: "abhinav",
    });
    assert.equal(dupJoin.success, false);
    pass("Duplicate player name is rejected (case-insensitive)");

    // 5. Second & third player join + host gets live room-updated
    const hostUpdatedP2 = waitForEvent(host, "room-updated");
    const join2 = await emitAck(p2, "join-room", {
      roomCode,
      playerName: "Priya",
    });
    assert.equal(join2.success, true);
    assert.equal(join2.room.players.length, 2);
    const updateData2 = await hostUpdatedP2;
    assert.equal(updateData2.players.length, 2);
    pass("Second player joins and host receives room-updated");

    const join3 = await emitAck(p3, "join-room", {
      roomCode,
      playerName: "Rohan",
    });
    assert.equal(join3.success, true);
    assert.equal(join3.room.players.length, 3);
    pass("Third player joins lobby (3 players total)");

    // 6. Non-host cannot update settings or start game
    const badSettings = await emitAck(p2, "update-settings", {
      roomCode,
      questionCount: 5,
    });
    assert.equal(badSettings.success, false);
    const badStart = await emitAck(p2, "start-game", { roomCode });
    assert.equal(badStart.success, false);
    pass("Non-host cannot change settings or start game");

    // 7. Host updates question count to 5
    const goodSettings = await emitAck(host, "update-settings", {
      roomCode,
      questionCount: 5,
    });
    assert.equal(goodSettings.success, true);
    assert.equal(goodSettings.room.settings.questionCount, 5);
    pass("Host updates round count to 5 questions");

    // 8. Host starts game -> all players receive same question without correctIndex
    const qHostP = waitForEvent(host, "question-started");
    const qP2P = waitForEvent(p2, "question-started");
    const qP3P = waitForEvent(p3, "question-started");
    const startRes = await emitAck(host, "start-game", { roomCode });
    assert.equal(startRes.success, true);

    const [qHost, qP2, qP3] = await Promise.all([qHostP, qP2P, qP3P]);
    assert.equal(qHost.question.id, qP2.question.id);
    assert.equal(qHost.question.id, qP3.question.id);
    assert.equal(qHost.question.options.length, 4);
    assert.equal("correctIndex" in qHost.question, false);
    assert.equal("explanation" in qHost.question, false);
    pass("All players receive identical question simultaneously (no answer leaked)");

    // 9. Reject joining after game started
    const lateSocket = await connectClient("Late");
    const lateJoin = await emitAck(lateSocket, "join-room", {
      roomCode,
      playerName: "LateUser",
    });
    assert.equal(lateJoin.success, false);
    lateSocket.disconnect();
    pass("Late join rejected after game starts");

    // 10. Play all 5 rounds
    for (let round = 0; round < 5; round++) {
      const roundEndHostP = waitForEvent(host, "round-ended");
      const roundEndP2P = waitForEvent(p2, "round-ended");

      // Submit answers (duplicate answer rejected for host)
      const a1 = await emitAck(host, "submit-answer", { roomCode, optionIndex: 1 });
      assert.equal(a1.success, true);
      const dupAns = await emitAck(host, "submit-answer", { roomCode, optionIndex: 2 });
      assert.equal(dupAns.success, false);

      const a2 = await emitAck(p2, "submit-answer", { roomCode, optionIndex: 2 });
      assert.equal(a2.success, true);

      const a3 = await emitAck(p3, "submit-answer", { roomCode, optionIndex: 0 });
      assert.equal(a3.success, true);

      const [resHost, resP2] = await Promise.all([roundEndHostP, roundEndP2P]);
      assert.equal(resHost.questionIndex, round);
      assert.equal(typeof resHost.correctIndex, "number");
      assert.equal(resHost.leaderboard.length, 3);
      assert.equal(resHost.correctIndex, resP2.correctIndex);

      // Verify server scoring math: player either got 0 (wrong) or >= 1000 (right)
      for (const entry of resHost.leaderboard) {
        const outcome = resHost.playerOutcomes[entry.id];
        if (outcome.isCorrect) {
          assert.ok(outcome.pointsEarned >= 1000);
        } else {
          assert.equal(outcome.pointsEarned, 0);
        }
      }

      if (round < 4) {
        const nextQP = waitForEvent(host, "question-started");
        const nonHostNext = await emitAck(p2, "next-question", { roomCode });
        assert.equal(nonHostNext.success, false);
        const hostNext = await emitAck(host, "next-question", { roomCode });
        assert.equal(hostNext.success, true);
        await nextQP;
      } else {
        assert.equal(resHost.isLastQuestion, true);
        const finishHostP = waitForEvent(host, "game-finished");
        const finishP2P = waitForEvent(p2, "game-finished");
        const hostFinish = await emitAck(host, "next-question", { roomCode });
        assert.equal(hostFinish.success, true);
        const [finHost, finP2] = await Promise.all([finishHostP, finishP2P]);
        assert.equal(finHost.leaderboard.length, 3);
        assert.ok(finHost.winners.length >= 1);
        assert.equal(finHost.winners[0].id, finP2.winners[0].id);
      }
    }
    pass("Completed all 5 rounds, validated scoring, leaderboard, and final winner");

    // 11. Play again resets room to waiting
    const resetP = waitForEvent(p2, "room-reset");
    const replayRes = await emitAck(host, "play-again", { roomCode });
    assert.equal(replayRes.success, true);
    const resetData = await resetP;
    assert.equal(resetData.status, "waiting");
    assert.equal(resetData.players.every((p) => p.score === 0), true);
    pass("Host resets room for replay (scores zeroed, same code)");

    // 12. Host disconnect reassigns host cleanly to remaining player
    const p2UpdateAfterHostLeft = waitForEvent(p2, "room-updated");
    host.disconnect();
    const updatedAfterHost = await p2UpdateAfterHostLeft;
    assert.equal(updatedAfterHost.players.length, 2);
    assert.equal(updatedAfterHost.players.some((p) => p.isHost), true);
    pass("Host disconnect reassigns host to remaining player and broadcasts room-updated");

    // Clean disconnect remaining players
    p2.disconnect();
    p3.disconnect();
    await new Promise((r) => setTimeout(r, 200));

    const finalHealth = await (await fetch(`${SERVER_URL}/health`)).json();
    assert.equal(finalHealth.activeRooms, 0);
    pass("Empty rooms are automatically cleaned up");

    console.log(`\nALL ${results.length} MULTIPLAYER TESTS PASSED!`);
  } finally {
    host?.disconnect();
    p2?.disconnect();
    p3?.disconnect();
  }
}

runTests().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
