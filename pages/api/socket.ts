import type { NextApiRequest, NextApiResponse } from "next";
import type { Server as HttpServer } from "node:http";
import type { Socket } from "node:net";
import { Server } from "socket.io";
import type { Dice } from "../../types/types";

export default function socketHandler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const socket = res.socket as (Socket & { server: HttpServer & { io?: Server } }) | null;
  if (!socket) {
    res.status(500).end("Socket server is unavailable");
    return;
  }
  if (socket.server.io) {
    console.log("Socket is already running");
  } else {
    console.log("Socket is initializing");
    const io = new Server(socket.server);
    socket.server.io = io;

    io.on("connection", (socket) => {
      socket.on("receiveRoll", (msg: Dice) => {
        socket.emit(
          "sendRoll",
          "Your dice roll is " + msg.map((item) => item.roll)
        );
      });
    });
  }
  res.end();
}
