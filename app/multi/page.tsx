"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { io, type Socket } from "socket.io-client";
import GameBoard from "../../components/GameBoard/GameBoard";
import RematchDialog from "../../components/RematchDialog/RematchDialog";
import { avatars, type AvatarId, type Credentials, type LobbyPlayer, type PlayerIndex, type RoomAction, type RoomState } from "../../utils/multiplayer";
import type { ClientEvents, ServerEvents } from "../../utils/socket-events";
import { totals } from "../../utils/yahtzee";
import styles from "./page.module.css";

type GameSocket = Socket<ServerEvents, ClientEvents>;
type LobbyStage = "profile" | "choices" | "online";

export default function Multiplayer() {
  const socket = useRef<GameSocket | null>(null);
  const roomIdRef = useRef<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const outgoingChallengeRef = useRef<string | null>(null);
  const incomingChallengeRef = useRef<{ challengeId: string; from: { name: string; avatar: AvatarId } } | null>(null);
  const profileRef = useRef<{ name: string; avatar: AvatarId } | null>(null);
  const onlineModeRef = useRef(false);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<AvatarId>("woman-1");
  const [stage, setStage] = useState<LobbyStage>("profile");
  const [availablePlayers, setAvailablePlayers] = useState<LobbyPlayer[]>([]);
  const [incomingChallenge, setIncomingChallenge] = useState<{ challengeId: string; from: { name: string; avatar: AvatarId } } | null>(null);
  const [outgoingChallengeId, setOutgoingChallengeId] = useState<string | null>(null);
  const [busyPlayerId, setBusyPlayerId] = useState<string | null>(null);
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
        connection.on("lobby:players", (players) => {
          setAvailablePlayers(players.filter((player) => player.id !== connection.id));
        });
        connection.on("lobby:incoming-challenge", (challenge) => {
          incomingChallengeRef.current = challenge;
          setIncomingChallenge(challenge);
        });
        connection.on("lobby:challenge-result", (result) => {
          if (result.challengeId === incomingChallengeRef.current?.challengeId) {
            incomingChallengeRef.current = null;
            setIncomingChallenge(null);
          }
          if (result.challengeId === outgoingChallengeRef.current) {
            outgoingChallengeRef.current = null;
            setOutgoingChallengeId(null);
            if (result.status !== "cancelled") {
              setError(result.status === "declined"
                ? "That player declined the request."
                : "That player is no longer available.");
            }
          }
        });
        connection.on("lobby:match-found", (seat) => {
          roomIdRef.current = seat.roomId;
          tokenRef.current = seat.token;
          sessionStorage.setItem(`yahtzee-seat:${seat.roomId}`, seat.token);
          setRoomId(seat.roomId);
          setCredentials(seat);
          setScoreView(seat.player);
          incomingChallengeRef.current = null;
          setIncomingChallenge(null);
          onlineModeRef.current = false;
          window.history.replaceState(null, "", `/multi?room=${seat.roomId}`);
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
            if (onlineModeRef.current && profileRef.current) {
              try {
                const result = await connection.timeout(10000).emitWithAck("lobby:register", profileRef.current);
                if (!result.ok && active) setError(result.error);
              } catch {
                if (active) setError("Could not restore your online lobby connection.");
              }
            }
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

  function continueProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    setName(trimmedName);
    profileRef.current = { name: trimmedName, avatar };
    setStage("choices");
    setError("");
  }

  async function enterRoom() {
    const connection = socket.current;
    if (!connection?.connected || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = roomId
        ? await connection.timeout(10000).emitWithAck("room:join", { roomId, name, avatar })
        : await connection.timeout(10000).emitWithAck("room:create", { name, avatar });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onlineModeRef.current = false;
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

  async function findPlayers() {
    const connection = socket.current;
    if (!connection?.connected || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await connection.timeout(10000).emitWithAck("lobby:register", { name, avatar });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      profileRef.current = { name, avatar };
      onlineModeRef.current = true;
      setStage("online");
    } catch {
      setError("Could not join the online lobby. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function challengePlayer(targetId: string) {
    const connection = socket.current;
    if (!connection?.connected || busyPlayerId) return;
    setBusyPlayerId(targetId);
    setError("");
    try {
      const result = await connection.timeout(10000).emitWithAck("lobby:challenge", { targetId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOutgoingChallengeId(result.value.challengeId);
      outgoingChallengeRef.current = result.value.challengeId;
    } catch {
      setError("The player request timed out. Check your connection and try again.");
    } finally {
      setBusyPlayerId(null);
    }
  }

  async function respondToChallenge(accept: boolean) {
    const connection = socket.current;
    const challenge = incomingChallenge;
    if (!connection?.connected || !challenge || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await connection.timeout(10000).emitWithAck("lobby:respond", {
        challengeId: challenge.challengeId,
        accept,
      });
      if (!result.ok) {
        setError(result.error);
        incomingChallengeRef.current = null;
        setIncomingChallenge(null);
        return;
      }
      incomingChallengeRef.current = null;
      setIncomingChallenge(null);
    } catch {
      setError("Could not respond to the player request. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelChallenge() {
    const connection = socket.current;
    if (!connection?.connected || !outgoingChallengeId) return;
    try {
      const result = await connection.timeout(10000).emitWithAck("lobby:cancel-challenge", {
        challengeId: outgoingChallengeId,
      });
      if (!result.ok) setError(result.error);
    } catch {
      setError("Could not cancel the player request. Check your connection and try again.");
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
          <div className={styles.steps} aria-label="Multiplayer setup">
            <span className={stage === "profile" ? styles.currentStep : ""}>01 Profile</span>
            <span className={stage === "choices" ? styles.currentStep : ""}>02 Play</span>
            <span className={stage === "online" ? styles.currentStep : ""}>03 Players</span>
          </div>
          {stage === "profile" && (
            <>
              <h1>Meet your game self</h1>
              <p className={styles.description}>Choose a nickname and avatar before you join the lobby.</p>
              <form onSubmit={continueProfile} className={styles.form}>
                <label htmlFor="nickname">YOUR NICKNAME</label>
                <input id="nickname" value={name} onChange={(event) => setName(event.target.value)} maxLength={20} required placeholder="What should we call you?" />
                <span className={styles.avatarLabel}>CHOOSE AN AVATAR</span>
                <div className={styles.avatarGrid} role="group" aria-label="Choose one of six avatars">
                  {avatars.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={styles.avatarChoice}
                      aria-label={option.label}
                      aria-pressed={avatar === option.id}
                      onClick={() => setAvatar(option.id)}
                    >
                      <Image src={`/avatars/${option.id}.svg`} width={48} height={48} alt="" />
                    </button>
                  ))}
                </div>
                <button type="submit" disabled={!name.trim()}>Continue</button>
              </form>
            </>
          )}
          {stage === "choices" && (
            <>
              <h1>{roomId ? "You’re invited" : `Welcome, ${name}`}</h1>
              <p className={styles.description}>
                {roomId
                  ? "Join the private game using the link your friend shared."
                  : "Play a friend with a private link, or find someone who’s online now."}
              </p>
              <div className={styles.playChoices}>
                {roomId ? (
                  <button type="button" onClick={enterRoom} disabled={!connected || connecting || busy}>
                    {busy ? "Joining…" : "Join this game"}
                  </button>
                ) : (
                  <>
                    <button type="button" onClick={enterRoom} disabled={!connected || connecting || busy}>
                      <strong>{busy ? "Creating room…" : "Play with a friend"}</strong>
                      <span>Create a private room and share its link.</span>
                    </button>
                    <button type="button" onClick={findPlayers} disabled={!connected || connecting || busy}>
                      <strong>{busy ? "Opening lobby…" : "Find an online player"}</strong>
                      <span>See who’s available and send them a game request.</span>
                    </button>
                  </>
                )}
                <button type="button" className={styles.textButton} onClick={() => setStage("profile")}>Edit profile</button>
              </div>
            </>
          )}
          {stage === "online" && (
            <>
              <button
                type="button"
                className={styles.textButton}
                onClick={() => setStage("choices")}
                disabled={outgoingChallengeId !== null}
              >
                ← Game options
              </button>
              <h1>Players online</h1>
              <p className={styles.description}>Choose someone available to play. They’ll need to accept before the game starts.</p>
              {incomingChallenge && (
                <section className={styles.challenge} aria-label="Incoming game request">
                  <span className={styles.challengeAvatar} aria-hidden="true">
                    <Image src={`/avatars/${incomingChallenge.from.avatar}.svg`} width={42} height={42} alt="" />
                  </span>
                  <div className={styles.challengeText}>
                    <strong>{incomingChallenge.from.name} wants to play</strong>
                    <span>Would you like to start a game together?</span>
                  </div>
                  <button type="button" onClick={() => respondToChallenge(true)} disabled={busy}>Accept</button>
                  <button type="button" className={styles.declineButton} onClick={() => respondToChallenge(false)} disabled={busy}>Decline</button>
                </section>
              )}
              {outgoingChallengeId && (
                <div className={styles.pendingChallenge}>
                  <span>Waiting for their response…</span>
                  <button type="button" className={styles.textButton} onClick={cancelChallenge}>Cancel request</button>
                </div>
              )}
              {availablePlayers.length ? (
                <ul className={styles.playerList}>
                  {availablePlayers.map((player) => (
                    <li key={player.id}>
                      <span className={styles.playerAvatar} aria-hidden="true">
                        <Image src={`/avatars/${player.avatar}.svg`} width={42} height={42} alt="" />
                      </span>
                      <strong>{player.name}</strong>
                      <span className={styles.onlineStatus}>Available</span>
                      <button
                        type="button"
                        onClick={() => challengePlayer(player.id)}
                        disabled={!connected || busyPlayerId !== null || outgoingChallengeId !== null}
                      >
                        {busyPlayerId === player.id ? "Sending…" : "Invite"}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.emptyPlayers}>No other players are available right now. Keep this page open and check back in a moment.</p>
              )}
            </>
          )}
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
              <Image src={`/avatars/${player.avatar}.svg`} width={22} height={22} alt="" />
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
              <span className={styles.playerName}>
                <Image src={`/avatars/${player.avatar}.svg`} width={20} height={20} alt="" />
                {player.name}{index === credentials.player ? " (you)" : ""}
              </span>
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
