import assert from "node:assert/strict";
import test from "node:test";
import { RoomStore } from "./multiplayer";
import { categories, scoreOptions } from "./yahtzee";

test("invite rooms have two seats and keep player tokens private", () => {
  const rooms = new RoomStore();
  const host = rooms.create("  Alice  ", "socket-a", "man-2");
  assert.equal(rooms.state(host.roomId).players[0].name, "Alice");
  assert.equal(rooms.state(host.roomId).players[0].avatar, "man-2");
  assert.throws(() => rooms.join(host.roomId, "Bob", "wrong", "socket-b"), /session/);
  const guest = rooms.join(host.roomId, "Bob", undefined, "socket-b", "woman-3");
  assert.equal(guest.player, 1);
  assert.equal(rooms.state(host.roomId).players[1].avatar, "woman-3");
  assert.throws(() => rooms.join(host.roomId, "Carol", undefined, "socket-c"), /two players/);
  assert.ok(!JSON.stringify(rooms.state(host.roomId)).includes(host.token));
  assert.ok(!JSON.stringify(rooms.state(host.roomId)).includes(guest.token));
  assert.throws(() => rooms.join("invalid", "Bob", undefined, "socket-b"), /invite/);
  assert.throws(() => rooms.create(" ".repeat(2), "socket-c"), /nickname/);
  assert.throws(() => rooms.create("Alice", "socket-c", "not-an-avatar"), /avatar/);
});

test("enforces turns, connected players and server-side scoring", () => {
  const rooms = new RoomStore();
  const host = rooms.create("Alice", "a");
  assert.throws(() => rooms.act(host.roomId, 0, "a", { type: "roll" }), /Both players/);
  rooms.join(host.roomId, "Bob", undefined, "b");
  assert.throws(() => rooms.act(host.roomId, 1, "b", { type: "roll" }), /not your turn/);
  assert.throws(() => rooms.act(host.roomId, 0, "wrong", { type: "roll" }), /no longer active/);
  assert.throws(() => rooms.act(host.roomId, 0, "a", { type: "score", category: "one" }), /Roll before/);
  let state = rooms.act(host.roomId, 0, "a", { type: "roll" });
  assert.equal(state.players[0].game.rollsLeft, 2);
  assert.ok(state.players[0].game.dice.every((die) => die.value !== null && die.value >= 1 && die.value <= 6));
  assert.throws(() => rooms.act(host.roomId, 0, "a", { type: "hold", id: 8 }), /Cannot hold/);
  state = rooms.act(host.roomId, 0, "a", { type: "score", category: "chance" });
  assert.equal(state.currentPlayer, 1);
  assert.equal(state.players[0].game.scores.chance !== null, true);
  rooms.disconnect(host.roomId, 0, "a");
  assert.throws(() => rooms.act(host.roomId, 1, "b", { type: "roll" }), /Both players/);
});

test("reconnect restores a seat, rejects stale sockets, and expires empty rooms", () => {
  const rooms = new RoomStore();
  const host = rooms.create("Alice", "old");
  rooms.join(host.roomId, "Bob", undefined, "b");
  assert.equal(rooms.join(host.roomId, undefined, host.token, "new").player, 0);
  assert.equal(rooms.disconnect(host.roomId, 0, "old"), false);
  assert.equal(rooms.state(host.roomId).players[0].connected, true);
  assert.throws(() => rooms.act(host.roomId, 0, "old", { type: "roll" }), /no longer active/);
  rooms.act(host.roomId, 0, "new", { type: "roll" });
  rooms.disconnect(host.roomId, 0, "new");
  rooms.disconnect(host.roomId, 1, "b");
  const emptyAt = Date.now();
  rooms.prune(emptyAt + 60 * 60 * 1000 - 1);
  assert.doesNotThrow(() => rooms.state(host.roomId));
  rooms.prune(emptyAt + 60 * 60 * 1000 + 1);
  assert.throws(() => rooms.join(host.roomId, undefined, host.token, "new"), /no longer exists/);
});

test("completes both scorecards before declaring the game finished", () => {
  const rooms = new RoomStore();
  const host = rooms.create("Alice", "a");
  const guest = rooms.join(host.roomId, "Bob", undefined, "b");
  assert.throws(() => rooms.act(host.roomId, 0, "a", { type: "rematch" }), /game ends/);
  for (let turn = 0; turn < 26; turn++) {
    const player = turn % 2 === 0 ? 0 : 1;
    const socket = player === 0 ? "a" : "b";
    const state = rooms.act(host.roomId, player, socket, { type: "roll" });
    const options = scoreOptions(state.players[player].game);
    const category = categories.find((item) => options[item] !== undefined);
    assert.ok(category);
    const next = rooms.act(host.roomId, player, socket, { type: "score", category });
    assert.equal(next.finished, turn === 25);
  }
  const suggestion = rooms.act(host.roomId, 0, "a", { type: "rematch" });
  assert.equal(suggestion.finished, true);
  assert.deepEqual(suggestion.rematchSuggestions, [true, false]);
  rooms.disconnect(host.roomId, 1, "b");
  assert.deepEqual(rooms.act(host.roomId, 0, "a", { type: "rematch" }).rematchSuggestions, [true, false]);
  rooms.join(host.roomId, undefined, guest.token, "b-new");
  assert.throws(() => rooms.act(host.roomId, 0, "a", { type: "roll" }), /ended/);
  const rematch = rooms.act(host.roomId, 1, "b-new", { type: "rematch" });
  assert.equal(rematch.finished, false);
  assert.equal(rematch.currentPlayer, 0);
  assert.deepEqual(rematch.rematchSuggestions, [false, false]);
  assert.ok(rematch.players.every((player) => categories.every((category) => player.game.scores[category] === null)));
  assert.equal(rooms.act(host.roomId, 0, "a", { type: "roll" }).players[0].game.rollsLeft, 2);
});
