const { io } = require("socket.io-client");

const socket = io("http://localhost:3002"); 

socket.on("connect", () => {
  console.log("✅ Connected:", socket.id);
  socket.emit("room:start", { roomId: "68f5496c923aea9316f57c6b", userId: "u1" });
});

socket.on("ws-error", (data) => {
  console.log("⚠️ WS error received:", data);
});

socket.on("disconnect", () => {
  console.log("❌ Disconnected");
});