import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import type { AddressInfo } from "node:net";
import type { NextApiRequest, NextApiResponse } from "next";
import { io, type Socket } from "socket.io-client";
import socketHandler from "../pages/api/socket";
import type { ClientEvents, ServerEvents } from "./socket-events";

test("Socket.IO synchronizes a room and rejects out-of-turn actions", async (t) => {
  const server = createServer((request, response) => {
    if (request.url === "/api/socket") socketHandler(request as NextApiRequest, response as NextApiResponse);
    else response.writeHead(404).end();
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const clients: Socket<ServerEvents, ClientEvents>[] = [];
  t.after(async () => {
    clients.forEach((client) => client.disconnect());
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  });
  assert.equal((await fetch(`${url}/api/socket`)).status, 200);

  async function connect() {
    const client: Socket<ServerEvents, ClientEvents> = io(url, { transports: ["websocket"], forceNew: true });
    clients.push(client);
    await new Promise<void>((resolve, reject) => {
      client.once("connect", resolve);
      client.once("connect_error", reject);
    });
    return client;
  }

  const alice = await connect();
  const created = await alice.timeout(5000).emitWithAck("room:create", { name: "Alice" });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const bob = await connect();
  const joined = await bob.timeout(5000).emitWithAck("room:join", { roomId: created.value.roomId, name: "Bob" });
  assert.equal(joined.ok, true);
  const outOfTurn = await bob.timeout(5000).emitWithAck("room:action", { type: "roll" });
  assert.equal(outOfTurn.ok, false);

  const update = new Promise<number>((resolve) => {
    bob.once("room:state", (state) => resolve(state.players[0].game.rollsLeft));
  });
  const rolled = await alice.timeout(5000).emitWithAck("room:action", { type: "roll" });
  assert.equal(rolled.ok, true);
  assert.equal(await update, 2);
  const scored = await alice.timeout(5000).emitWithAck("room:action", { type: "score", category: "chance" });
  assert.equal(scored.ok, true);
  const bobRoll = await bob.timeout(5000).emitWithAck("room:action", { type: "roll" });
  assert.equal(bobRoll.ok, true);
});
