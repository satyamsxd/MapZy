let io;

const initSocket = (server) => {
  const { Server } = require("socket.io");
  
  io = new Server(server, {
    cors: {
      origin: function(origin, callback) { callback(null, true); },
      credentials: true,
      methods: ["GET", "POST"],
    },
    transports: ['websocket', 'polling'] // Add this line
  });

  io.on("connection", (socket) => {
    console.log("Admin connected:", socket.id);
    
    socket.on("disconnect", () => {
      console.log("Admin disconnected:", socket.id);
    });
  });
  
  console.log("Socket.io initialized");
};

const emitNewComplaint = (data) => {
  if (io) {
    console.log("Emitting new complaint:", data);
    io.emit("new_complaint", data);
  } else {
    console.error("Socket.io not initialized");
  }
};

module.exports = { initSocket, emitNewComplaint };