"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { io, type Socket } from "socket.io-client";
import GameBoard from "../../components/GameBoard/GameBoard";
import RematchDialog from "../../components/RematchDialog/RematchDialog";
import type { Credentials, PlayerIndex, RoomAction, RoomState } from "../../utils/multiplayer";
import type { ClientEvents, ServerEvents } from "../../utils/socket-events";
import { totals } from "../../utils/yahtzee";
import styles from "./page.module.css";

type GameSocket = Socket<ServerEvents, ClientEvents>;

export default function Multiplayer() {
  const socket = useRef<GameSocket | null>(null);
  const roomIdRef = useRef<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [name, setName] = useState("");
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [scoreView, setScoreView] = useState<PlayerIndex>(0);

  useEffect(() => {
    let active = true;
    const id = new URLSearchParams(window.location.search).get("room");
    roomIdRef.current = id;
    tokenRef.current = id ? sessionStorage.getItem(`yahtzee-seat:${id}`) : null;

    async function initialize() {
      try {
        const response = await fetch("/api/socket");
        if (!response.ok) throw new Error(`Could not start multiplayer (${response.status}).`);
        if (!active) return;
        setRoomId(id);
        setOrigin(window.location.origin);
        const connection: GameSocket = io();
        socket.current = connection;
        connection.on("room:state", (state) => {
          setRoom(state);
          setSessionReady(true);
        });
        connection.on("connect", async () => {
          setConnected(true);
          setError("");
          if (roomIdRef.current && tokenRef.current) {
            setConnecting(true);
            try {
              const result = await connection.timeout(10000).emitWithAck("room:join", {
                roomId: roomIdRef.current,
                token: tokenRef.current,
              });
              if (!active) return;
              if (!result.ok) {
                sessionStorage.removeItem(`yahtzee-seat:${roomIdRef.current}`);
                tokenRef.current = null;
                setCredentials(null);
                setRoom(null);
                setError(result.error);
                return;
              }
              setCredentials(result.value);
              setScoreView(result.value.player);
            } catch {
              if (active) setError("Could not rejoin the room. Check your connection and refresh.");
            } finally {
              if (active) setConnecting(false);
            }
          } else {
            setConnecting(false);
          }
        });
        connection.on("disconnect", (reason) => {
          setConnected(false);
          setSessionReady(false);
          setError(reason === "io server disconnect"
            ? "This player session was opened in another tab. Refresh to reconnect."
            : "Connection lost. Waiting to reconnect…");
        });
        connection.on("connect_error", () => {
          setConnecting(false);
          setConnected(false);
          setError("Could not connect to multiplayer. Check your connection.");
        });
      } catch (failure) {
        if (active) {
          setConnecting(false);
          setError(failure instanceof Error ? failure.message : "Could not start multiplayer.");
        }
      }
    }

    initialize();
    return () => {
      active = false;
      socket.current?.disconnect();
      socket.current = null;
    };
  }, []);

  async function enterRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const connection = socket.current;
    if (!connection?.connected || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = roomId
        ? await connection.timeout(10000).emitWithAck("room:join", { roomId, name })
        : await connection.timeout(10000).emitWithAck("room:create", { name });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const seat = result.value;
      roomIdRef.current = seat.roomId;
      tokenRef.current = seat.token;
      sessionStorage.setItem(`yahtzee-seat:${seat.roomId}`, seat.token);
      setRoomId(seat.roomId);
      setCredentials(seat);
      setScoreView(seat.player);
      window.history.replaceState(null, "", `/multi?room=${seat.roomId}`);
    } catch {
      setError("The request timed out. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function act(action: RoomAction) {
    const connection = socket.current;
    if (!connection?.connected) {
      setError("You are disconnected. Wait for the connection to return.");
      return;
    }
    try {
      const result = await connection.timeout(10000).emitWithAck("room:action", action);
      if (!result.ok) setError(result.error);
      else setError("");
    } catch {
      setError("The action timed out. Check the game state before trying again.");
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(`${origin}/multi?room=${roomId}`);
      setCopied(true);
    } catch {
      setError("Could not copy the invite. Select and copy the link instead.");
    }
  }

  if (!credentials || !room) {
    return (
      <main className={styles.lobby}>
        <div className={styles.lobbyCard}>
          <Link className={styles.back} href="/">← Back to game modes</Link>
          <p className={styles.eyebrow}>BETTER TOGETHER</p>
          <h1>{roomId ? "Join a friend" : "Play with a friend"}</h1>
          <p className={styles.description}>
            {roomId
              ? "Enter a nickname to join this two-player game."
              : "Create a private room, then share the invite link with a friend. No account needed."}
          </p>
          <form onSubmit={enterRoom} className={styles.form}>
            <label htmlFor="nickname">YOUR NICKNAME</label>
            <input id="nickname" value={name} onChange={(event) => setName(event.target.value)} maxLength={20} required placeholder="What should we call you?" />
            <button type="submit" disabled={!connected || connecting || busy || !name.trim()}>
              {busy ? "One moment…" : roomId ? "Join game" : "Create game"}
            </button>
          </form>
          <p className={styles.connection}>{connecting ? "Connecting…" : connected ? "Ready to play" : "Disconnected"}</p>
          {error && <p className={styles.error} role="alert">{error}</p>}
        </div>
      </main>
    );
  }

  const activePlayer = room.players[room.currentPlayer];
  const ownPlayer = room.players[credentials.player];
  const viewedPlayer = room.players[scoreView] ?? ownPlayer;
  const otherPlayer = room.players[credentials.player === 0 ? 1 : 0];
  const ownRematchSuggested = room.rematchSuggestions[credentials.player];
  const otherRematchSuggested = room.rematchSuggestions[credentials.player === 0 ? 1 : 0];
  const ready = connected && sessionReady && room.players.length === 2 && room.players.every((player) => player.connected);
  const canPlay = ready && !room.finished && room.currentPlayer === credentials.player;
  const invite = `${origin}/multi?room=${room.id}`;
  let instructions = "";
  if (room.finished) {
    const ownTotal = totals(ownPlayer.game).total;
    const otherTotal = totals(room.players[credentials.player === 0 ? 1 : 0].game).total;
    instructions = ownTotal === otherTotal ? `Game over! It's a tie at ${ownTotal} points.` :
      ownTotal > otherTotal ? `Game over! You win ${ownTotal} to ${otherTotal}.` :
        `Game over! ${room.players[credentials.player === 0 ? 1 : 0].name} wins ${otherTotal} to ${ownTotal}.`;
  } else if (!connected) instructions = "Connection lost. Waiting to reconnect.";
  else if (!sessionReady) instructions = "Reconnecting to your room…";
  else if (room.players.length < 2) instructions = "Share the invite link and wait for your friend to join.";
  else if (!ready) instructions = "The game is paused until both players are connected.";
  else if (!canPlay) instructions = `Waiting for ${activePlayer.name} to finish their turn.`;
  else if (scoreView !== credentials.player) instructions = "Switch to your scorecard to choose a score.";
  else if (activePlayer.game.rollsLeft === 3) instructions = "Roll the dice to begin your turn.";
  else if (activePlayer.game.rollsLeft === 0) instructions = "Choose an available category to end your turn.";
  else instructions = "Tap a die to hold it, or choose a score to end your turn.";

  return (
    <GameBoard
      game={activePlayer.game}
      scoreGame={viewedPlayer.game}
      canPlay={canPlay}
      finished={room.finished}
      heading={room.finished ? "Game complete" : canPlay ? "Your turn" : `${activePlayer.name}'s turn`}
      instructions={instructions}
      onRoll={() => act({ type: "roll" })}
      onHold={(id) => act({ type: "hold", id })}
      onScore={(category) => act({ type: "score", category })}
      scoreControls={
        <div className={styles.scoreTabs} aria-label="Choose scorecard">
          {room.players.map((player, index) => (
            <button key={index} type="button" aria-pressed={scoreView === index} onClick={() => setScoreView(index === 0 ? 0 : 1)}>
              {player.name}{index === credentials.player ? " (you)" : ""}
            </button>
          ))}
        </div>
      }
    >
      <div className={styles.roomBar}>
        <div className={styles.players}>
          {room.players.map((player, index) => (
            <div className={`${styles.player} ${room.currentPlayer === index && !room.finished ? styles.activePlayer : ""}`} key={index}>
              <span className={styles.playerName}>{player.name}{index === credentials.player ? " (you)" : ""}</span>
              <strong>{totals(player.game).total}</strong>
              <small>{player.connected ? "Online" : "Disconnected"}</small>
            </div>
          ))}
          {room.players.length < 2 && <div className={styles.waiting}>Waiting for a friend…</div>}
        </div>
        <div className={styles.invite}>
          <label htmlFor="invite-link">INVITE LINK</label>
          <div>
            <input id="invite-link" value={invite} readOnly onFocus={(event) => event.target.select()} />
            <button type="button" onClick={copyInvite}>{copied ? "Copied" : "Copy"}</button>
          </div>
        </div>
        {room.finished && (
          <RematchDialog
            finished={room.finished}
            ownSuggested={ownRematchSuggested}
            otherSuggested={otherRematchSuggested}
            otherPlayerName={otherPlayer.name}
            disabled={!connected || !sessionReady}
            onSuggest={() => act({ type: "rematch" })}
          />
        )}
        {error && <p className={styles.roomError} role="alert">{error}</p>}
      </div>
    </GameBoard>
  );
}
