import { Server, Socket } from "socket.io";

let connections = {};
let messages = {};
let timeOnline = {};

const connectToSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
      allowedHeaders: ["*"],
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    console.log("New socket connected", socket.id);
    socket.on("join-call", (path) => {
      console.log("User joined room:", path);
      // If this room doesnt exist yet -> create it --
      if (connections[path] === undefined) {
        connections[path] = [];
      }

      if (!connections[path].includes(socket.id)) {
        connections[path].push(socket.id);
      }

      timeOnline[socket.id] = new Date();

      // Notify all users in the room--
      connections[path].forEach((id) => {
        io.to(id).emit("user-joined", socket.id, connections[path]);
      });

      // Send previous chat history only to new user
      if (messages[path] !== undefined) {
        for (let i = 0; i < messages[path].length; i++) {
          io.to(socket.id).emit(
            "chat-message",
            messages[path][i].data,
            messages[path][i].sender,
            messages[path][i].socketIdSender
          );
        }
      }
      // above code explained(messages[path]) -- Server checks if chat already exists
      // Sends entire chat history
      // Sends it only to that user
      // Messages appear instantly in UI
    });

    socket.on("signal", (toId, message) => {
      io.to(toId).emit("signal", socket.id, message);
    });

    socket.on("chat-message", (data, sender, socketIdSender) => {
      const [matchingRoom, found] = Object.entries(connections).reduce(
        ([room, isFound], [roomKey, roomValue]) => {
          if (!isFound && roomValue.includes(socket.id)) {
            return [roomKey, true];
          }
          return [room, isFound];
        },
        ["", false],
      );

      if (found === true) {
        if (messages[matchingRoom] === undefined) {
          messages[matchingRoom] = [];
        }

        messages[matchingRoom].push({
          data,
          sender,
          socketIdSender: socketIdSender ?? socket.id,
        });

        console.log("message", matchingRoom, ":", sender, data);

        connections[matchingRoom].forEach((ele) => {
          io.to(ele).emit("chat-message", data, sender, socket.id);
        });
      }
    });

    socket.on("disconnect", () => {
      delete timeOnline[socket.id];

      for (const [room, users] of Object.entries(connections)) {
        if (users.includes(socket.id)) {

          // notify others
          users.forEach((id) => {
            if (id !== socket.id) {
              io.to(id).emit("user-left", socket.id);
            }
          });

          // remove user
          connections[room] = users.filter((id) => id !== socket.id);

          // delete room if empty
          if (connections[room].length === 0) {
            delete connections[room];
            delete messages[room]; //CHANGE
          }

          break;
        }
      }
    });

  });

  return io;
};

export default connectToSocket;

// signaling means:
// Exchanging connection information between users before direct communication starts.
// eg: Connection metadata

// | Event Name     | Purpose                  |
// | -------------- | ------------------------ |
// | `chat-message` | Text chat                |
// | `signal`       | Connection / WebRTC info |
// | `join-call`    | Join a room              |
// | `disconnect`   | Cleanup                  |
