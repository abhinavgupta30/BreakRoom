
import { io } from "socket.io-client";

const socket = io("http://localhost:4000");

socket.on("connect", () => {
    console.log("Host connected!");

    socket.emit("create-room", {
        hostName: "Abhinav"
    }, (response) => {
        console.log("Host room:", response);

        if (!response.success) {
            socket.disconnect();
            return;
        }

        console.log("Keep this terminal running.");
    });
});

socket.on("room-updated", (room) => {
    console.log("Updated players:", room.players);
});
