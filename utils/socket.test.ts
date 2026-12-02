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

test("online players can request and accept a match with their selected profiles", async (t) => {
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
  const bob = await connect();
  assert.equal((await alice.timeout(5000).emitWithAck("lobby:register", { name: "Alice", avatar: "woman-2" })).ok, true);
  const bobRoster = new Promise<Parameters<ServerEvents["lobby:players"]>[0]>((resolve) => {
    const waitForBob = (players: Parameters<ServerEvents["lobby:players"]>[0]) => {
      if (players.some((player) => player.name === "Bob")) resolve(players);
      else bob.once("lobby:players", waitForBob);
    };
    bob.once("lobby:players", waitForBob);
  });
  assert.equal((await bob.timeout(5000).emitWithAck("lobby:register", { name: "Bob", avatar: "man-3" })).ok, true);
  const roster = await bobRoster;
  assert.deepEqual(roster.map(({ name, avatar }) => ({ name, avatar })), [
    { name: "Alice", avatar: "woman-2" },
    { name: "Bob", avatar: "man-3" },
  ]);

  const cancelledRequest = new Promise<Parameters<ServerEvents["lobby:incoming-challenge"]>[0]>((resolve) => {
    bob.once("lobby:incoming-challenge", resolve);
  });
  const bobId = bob.id;
  assert.ok(bobId);
  const cancelResult = await alice.timeout(5000).emitWithAck("lobby:challenge", { targetId: bobId });
  assert.equal(cancelResult.ok, true);
  if (!cancelResult.ok) return;
  const cancelledChallenge = await cancelledRequest;
  const cancelNotice = new Promise<Parameters<ServerEvents["lobby:challenge-result"]>[0]>((resolve) => {
    bob.once("lobby:challenge-result", resolve);
  });
  assert.equal((await alice.timeout(5000).emitWithAck("lobby:cancel-challenge", {
    challengeId: cancelResult.value.challengeId,
  })).ok, true);
  assert.equal((await cancelNotice).status, "unavailable");

  const incomingChallenge = new Promise<Parameters<ServerEvents["lobby:incoming-challenge"]>[0]>((resolve) => {
    bob.once("lobby:incoming-challenge", resolve);
  });
  const challengeResult = await alice.timeout(5000).emitWithAck("lobby:challenge", { targetId: bobId });
  assert.equal(challengeResult.ok, true);
  if (!challengeResult.ok) return;
  const challenge = await incomingChallenge;
  assert.notEqual(challenge.challengeId, cancelledChallenge.challengeId);
  assert.equal(challenge.from.name, "Alice");

  const aliceMatch = new Promise<Parameters<ServerEvents["lobby:match-found"]>[0]>((resolve) => {
    alice.once("lobby:match-found", resolve);
  });
  const bobMatch = new Promise<Parameters<ServerEvents["lobby:match-found"]>[0]>((resolve) => {
    bob.once("lobby:match-found", resolve);
  });
  const roomState = new Promise<Parameters<ServerEvents["room:state"]>[0]>((resolve) => {
    alice.once("room:state", resolve);
  });
  const response = await bob.timeout(5000).emitWithAck("lobby:respond", {
    challengeId: challenge.challengeId,
    accept: true,
  });
  assert.equal(response.ok, true);
  const [aliceSeat, bobSeat, state] = await Promise.all([aliceMatch, bobMatch, roomState]);
  assert.equal(aliceSeat.roomId, bobSeat.roomId);
  assert.equal(aliceSeat.player, 0);
  assert.equal(bobSeat.player, 1);
  assert.deepEqual(state.players.map(({ name, avatar }) => ({ name, avatar })), [
    { name: "Alice", avatar: "woman-2" },
    { name: "Bob", avatar: "man-3" },
  ]);
});
