let io;

const initSocket = (server) => {
  const { Server } = require("socket.io");

  io = new Server(server, {
    cors: {
      origin: "http://localhost:5173",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("Admin connected:", socket.id);
  });
};

const emitNewComplaint = (data) => {
  if (io) {
    io.emit("new_complaint", data);
  }
};

module.exports = { initSocket, emitNewComplaint };
