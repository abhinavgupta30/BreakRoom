
import { io } from "socket.io-client";

const roomCode = process.argv[2];

if (!roomCode) {
    console.log("Usage: node testJoin.js ROOM_CODE");
    process.exit(1);
}

const socket = io("http://localhost:4000");

socket.on("connect", () => {
    console.log("Second player connected!");

    socket.emit("join-room", {
        roomCode,
        playerName: "Player2"
    }, (response) => {
        console.log("Join response:", response);
        socket.disconnect();
    });
});

socket.on("connect_error", (error) => {
    console.log("Connection error:", error.message);
});
