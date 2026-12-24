import express from "express";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { Server } from "socket.io";
import { createServer } from "http";
import fs from "fs";
import path from "path";

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" },
});

const PORT = Number(process.env.PORT) || 3001;

// State
const onlineUsers = new Map<string, { id: string; name: string; socketId: string }>();
const waitingQueue: string[] = [];
const activeGames = new Map<string, any>();

const GAME_TTL_MS = 30 * 60 * 1000; // 30 minutes
const FINISHED_GAME_TTL_MS = 5 * 60 * 1000; // 5 minutes after gameOver

const setActiveGame = (gameId: string, gameData: any) => {
  activeGames.set(gameId, { ...gameData, createdAt: Date.now() });
};

// Periodically evict stale or finished games to prevent memory buildup
const cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [gameId, game] of activeGames.entries()) {
    const age = now - (game.createdAt || now);
    if (age > GAME_TTL_MS || (game.gameOver && age > FINISHED_GAME_TTL_MS)) {
      activeGames.delete(gameId);
    }
  }
}, 5 * 60 * 1000);
cleanupInterval.unref?.();

io.on("connection", (socket) => {
  socket.on("join", (userData: { id: string; name: string }) => {
    onlineUsers.set(socket.id, { ...userData, socketId: socket.id });
    io.emit("online_users_count", onlineUsers.size);
  });

  socket.on("get_online_users", () => {
    const users = Array.from(onlineUsers.values())
      .filter(u => u.socketId !== socket.id)
      .map(u => ({ id: u.id, name: u.name }));
    
    socket.emit("online_users_list", users);
  });

  socket.on("challenge_user", (targetName: string) => {
    const user = onlineUsers.get(socket.id);
    if (!user) return;
    const targetUser = Array.from(onlineUsers.values()).find(u => u.name.toLowerCase() === targetName.toLowerCase() && u.socketId !== socket.id);
    
    if (targetUser) {
      io.to(targetUser.socketId).emit("receive_challenge", { from: user.name, fromSocketId: socket.id });
      socket.emit("challenge_sent", { to: targetUser.name });
    } else {
      socket.emit("user_not_found");
    }
  });

  socket.on("find_random_match", () => {
    const user = onlineUsers.get(socket.id);
    if (!user) return;
    
    if (waitingQueue.includes(socket.id)) return;

    if (waitingQueue.length > 0) {
      const opponentSocketId = waitingQueue.shift()!;
      const opponent = onlineUsers.get(opponentSocketId);
      if (opponent) {
        const gameId = `game_${socket.id}_${opponentSocketId}`;
        const gameData = { hostSocketId: opponentSocketId, players: [{ ...user, choice: null, score: 0, socketId: socket.id }, { ...opponent, choice: null, score: 0, socketId: opponentSocketId }], round: 1, totalRounds: 3 };
        setActiveGame(gameId, gameData);
        socket.join(gameId);
        io.to(opponentSocketId).socketsJoin(gameId);
        
        socket.emit("match_found", { gameId, opponent: opponent.name, players: gameData.players, isHost: false, isRandom: true });
        io.to(opponentSocketId).emit("match_found", { gameId, opponent: user.name, players: gameData.players, isHost: true, isRandom: true });
      }
    } else {
      waitingQueue.push(socket.id);
      socket.emit("waiting_for_match");
    }
  });

  socket.on("wheel_of_fortune_spin", ({ gameId, rotation, resultValue }: { gameId: string; rotation: number; resultValue: number }) => {
    const game = activeGames.get(gameId);
    if (!game) return;
    const playerIndex = game.players.findIndex((p: any) => p.socketId === socket.id);
    if (playerIndex === -1) return;
    if (game.turnSocketId && game.turnSocketId !== socket.id) return;

    game.results[playerIndex] = resultValue;
    const spunCount = game.results.filter((r: any) => r !== undefined).length;
    const otherPlayer = game.players.find((p: any) => p.socketId !== socket.id);
    const nextTurnSocketId = spunCount < 2 && otherPlayer ? otherPlayer.socketId : null;
    game.turnSocketId = nextTurnSocketId;

    io.to(gameId).emit("wheel_of_fortune_spin_result", {
      socketId: socket.id,
      spinnerName: game.players[playerIndex].name,
      rotation,
      resultValue,
      nextTurnSocketId,
      isSecondSpin: spunCount >= 2,
    });

    if (spunCount === 2) checkWheelWinner(gameId);
  });

  const checkWheelWinner = (gameId: string) => {
    const game = activeGames.get(gameId);
    if (!game || !game.results || game.results.length < 2) return;
    const r1 = game.results[0];
    const r2 = game.results[1];
    if (r1 === r2) { 
      game.results = [];
      game.turnSocketId = game.players[0].socketId;
      io.to(gameId).emit("wheel_of_fortune_draw", {
        message: "Draw! Spin again!",
        nextTurnSocketId: game.players[0].socketId,
      }); 
    } else { 
      const winnerIndex = r1 > r2 ? 0 : 1; 
      const winner = game.players[winnerIndex]; 
      io.to(gameId).emit("wheel_of_fortune_result", { winnerName: winner.name, winnerSocketId: winner.socketId }); 
      game.results = []; 
    }
  };

  socket.on("spin_bottle_spin", ({ gameId, rotation, winnerIndex }: { gameId: string; rotation: number; winnerIndex: number }) => {
    const game = activeGames.get(gameId);
    if (!game) return;
    if (game.turnSocketId && game.turnSocketId !== socket.id) return;
    const winner = game.players[winnerIndex];
    if (!winner) return;
    game.turnSocketId = winner.socketId;
    game.rotation = rotation;
    io.to(gameId).emit("spin_bottle_result", {
      rotation,
      winnerIndex,
      winnerName: winner.name,
      winnerSocketId: winner.socketId,
    });
  });

  socket.on("spin_bottle_prompt", ({ gameId, type, promptIndex }: { gameId: string; type: 'truth' | 'dare'; promptIndex: number }) => {
    const game = activeGames.get(gameId);
    if (!game) return;
    if (game.turnSocketId && game.turnSocketId !== socket.id) return;
    const picker = game.players.find((p: any) => p.socketId === socket.id);
    io.to(gameId).emit("spin_bottle_prompt_selected", {
      type,
      promptIndex,
      pickerSocketId: socket.id,
      pickerName: picker?.name || '',
    });
  });

  socket.on("bride_bouquet_toss", ({ gameId }: { gameId: string }) => {
    const game = activeGames.get(gameId);
    if (!game || game.gameOver) return;
    const catcherIndex = Math.floor(Math.random() * game.players.length);
    const catcher = game.players[catcherIndex];
    game.gameOver = true;
    io.to(gameId).emit("bride_bouquet_result", { catcherName: catcher.name, catcherSocketId: catcher.socketId });
  });

  const processCoinFlipChoice = (gameId: string, socketId: string, choice: string) => {
    const game = activeGames.get(gameId);
    if (!game) return;
    const playerIndex = game.players.findIndex((p: any) => p.socketId === socketId);
    if (playerIndex === -1) return;
    
    // Only the turn owner can choose (if a turn owner is defined)
    if (game.turnSocketId !== undefined && game.turnSocketId !== socketId) return;
    
    const otherPlayerIndex = playerIndex === 0 ? 1 : 0;
    game.choices[playerIndex] = choice;
    game.choices[otherPlayerIndex] = choice === 'heads' ? 'tails' : 'heads';
    
    const result = Math.random() > 0.5 ? 'heads' : 'tails';
    const winnerIndex = game.choices.findIndex((c: any) => c === result);
    const winnerSocketId = game.players[winnerIndex].socketId;
    const winnerName = game.players[winnerIndex].name;
    
    // Next turn goes to the winner
    game.turnSocketId = winnerSocketId;
    
    io.to(gameId).emit("coin_flip_result", {
      result,
      winnerName,
      winnerSocketId,
      nextTurnSocketId: winnerSocketId,
      chooserSocketId: socketId,
      chooserName: game.players[playerIndex].name,
      chooserChoice: choice,
      choices: game.players.map((p: any, idx: number) => ({
        socketId: p.socketId,
        name: p.name,
        choice: game.choices[idx],
      })),
    });
    
    // Increment round
    if (game.round !== undefined && game.totalRounds !== undefined) {
      if (game.round >= game.totalRounds) {
        game.gameOver = true;
      } else {
        game.round++;
      }
    }
  };

  socket.on("coin_flip_choice", ({ gameId, choice }: { gameId: string; choice: string }) => {
    processCoinFlipChoice(gameId, socket.id, choice);
  });

  socket.on("pull_straw_straw", ({ gameId, index }: { gameId: string; index: number }) => {
    const game = activeGames.get(gameId);
    if (!game || game.gameOver) return;
    const currentPlayer = game.players[game.turnIndex];
    if (currentPlayer.socketId !== socket.id) return;
    const straw = game.straws[index];
    if (straw.isPulled) return;
    straw.isPulled = true;
    if (straw.isShort) {
      game.gameOver = true;
      io.to(gameId).emit("short_straw_result", { index, isShort: true, loserSocketId: socket.id, loserName: currentPlayer.name });
    } else {
      game.turnIndex = (game.turnIndex + 1) % game.players.length;
      const nextPlayer = game.players[game.turnIndex];
      io.to(gameId).emit("short_straw_update", { index, isShort: false, nextTurnSocketId: nextPlayer.socketId, nextTurnName: nextPlayer.name });
    }
  });

  const findSenderUser = (fromSocketId: string, fromName?: string) => {
    const byId = fromSocketId ? onlineUsers.get(fromSocketId) : undefined;
    if (byId) return byId;
    if (fromName) {
      return Array.from(onlineUsers.values()).find(
        (u) => u.name.toLowerCase() === fromName.toLowerCase() && u.socketId !== socket.id
      );
    }
    return undefined;
  };

  const handleAcceptInvite = (gameType: string, gameId: string, fromSocketId: string, fromName?: string) => {
    const user = onlineUsers.get(socket.id);
    const opponent = findSenderUser(fromSocketId, fromName);
    if (!user || !opponent) return;
    const resolvedFromId = opponent.socketId;

    socket.join(gameId);
    io.to(resolvedFromId).socketsJoin(gameId);

    const players = [
      { socketId: resolvedFromId, name: opponent.name },
      { socketId: socket.id, name: user.name }
    ];

    let eventName = "";
    let baseEventData: any = { gameId, isRandom: false };
    let gameData: any = null;

    if (gameType === 'short_straw') {
      const straws = [];
      const shortIndex = Math.floor(Math.random() * 7);
      for (let i = 0; i < 7; i++) straws.push({ id: i + 1, isShort: i === shortIndex, isPulled: false });
      gameData = { players: players.map((p, i) => ({ ...p, order: i })), straws, turnIndex: 0, gameOver: false, gameType };
      eventName = "short_straw_started";
      baseEventData = { ...baseEventData, players: gameData.players, straws: gameData.straws, turnSocketId: gameData.players[0].socketId };
    } else if (gameType === 'spin_bottle') {
      const turnSocketId = players[0].socketId;
      gameData = { players: players.map((p, i) => ({ ...p, order: i })), rotation: 0, turnIndex: 0, turnSocketId, gameOver: false, gameType };
      eventName = "spin_bottle_started";
      baseEventData = { ...baseEventData, players: gameData.players, turnSocketId };
    } else if (gameType === 'bride_bouquet') {
      gameData = { players: players.map((p, i) => ({ ...p, order: i })), gameOver: false, gameType };
      eventName = "bride_bouquet_started";
      baseEventData = { ...baseEventData, players: gameData.players };
    } else if (gameType === 'wheel_of_fortune') {
      const turnSocketId = players[0].socketId;
      gameData = { players: players.map((p, i) => ({ ...p, order: i })), results: [], turnIndex: 0, turnSocketId, gameOver: false, gameType };
      eventName = "wheel_of_fortune_started";
      baseEventData = { ...baseEventData, players: gameData.players, turnSocketId };
    } else if (gameType === 'coin_flip') {
      const turnSocketId = players[0].socketId;
      gameData = { players: players.map((p, i) => ({ ...p, order: i })), choices: [], gameOver: false, gameType, turnSocketId, round: 1, totalRounds: 3 };
      eventName = "coin_flip_started";
      baseEventData = { ...baseEventData, players: gameData.players, turnSocketId };
    }

    if (gameData) {
      setActiveGame(gameId, gameData);
      io.to(resolvedFromId).emit(eventName, { ...baseEventData, isHost: true });
      socket.emit(eventName, { ...baseEventData, isHost: false });
    }
  };

  socket.on("accept_challenge", (payload: string | { fromSocketId: string; fromName?: string }) => {
    const fromSocketId = typeof payload === 'string' ? payload : payload?.fromSocketId;
    const fromName = typeof payload === 'object' ? payload?.fromName : undefined;
    const user = onlineUsers.get(socket.id);
    const opponent = findSenderUser(fromSocketId, fromName);
    if (!user || !opponent) return;
    const resolvedFromId = opponent.socketId;

    const gameId = `game_${resolvedFromId}_${socket.id}`;
    const gameData = {
      hostSocketId: resolvedFromId,
      players: [
        { ...opponent, choice: null, score: 0, socketId: resolvedFromId },
        { ...user, choice: null, score: 0, socketId: socket.id },
      ],
      round: 1,
      totalRounds: 3,
    };
    setActiveGame(gameId, gameData);
    socket.join(gameId);
    io.to(resolvedFromId).socketsJoin(gameId);
    
    socket.emit("match_found", { gameId, opponent: opponent.name, players: gameData.players, isHost: false, isRandom: false });
    io.to(resolvedFromId).emit("match_found", { gameId, opponent: user.name, players: gameData.players, isHost: true, isRandom: false });
  });

  socket.on("accept_short_straw", ({ fromSocketId, fromName, gameId }) => handleAcceptInvite('short_straw', gameId, fromSocketId, fromName));
  socket.on("accept_spin_bottle", ({ fromSocketId, fromName, gameId }) => handleAcceptInvite('spin_bottle', gameId, fromSocketId, fromName));
  socket.on("accept_bride_bouquet", ({ fromSocketId, fromName, gameId }) => handleAcceptInvite('bride_bouquet', gameId, fromSocketId, fromName));
  socket.on("accept_wheel_of_fortune", ({ fromSocketId, fromName, gameId }) => handleAcceptInvite('wheel_of_fortune', gameId, fromSocketId, fromName));
  socket.on("accept_coin_flip", ({ fromSocketId, fromName, gameId }) => handleAcceptInvite('coin_flip', gameId, fromSocketId, fromName));

  // Invites
  socket.on("invite_short_straw", ({ targetName, gameId }) => {
    const user = onlineUsers.get(socket.id); if (!user) return;
    const targetUser = Array.from(onlineUsers.values()).find(u => u.name.toLowerCase() === targetName.toLowerCase() && u.socketId !== socket.id);
    if (targetUser) { io.to(targetUser.socketId).emit("receive_short_straw_invite", { from: user.name, fromSocketId: socket.id, gameId }); socket.emit("invite_sent", { to: targetUser.name, targetSocketId: targetUser.socketId }); }
    else socket.emit("user_not_found");
  });
  socket.on("invite_spin_bottle", ({ targetName, gameId }) => {
    const user = onlineUsers.get(socket.id); if (!user) return;
    const targetUser = Array.from(onlineUsers.values()).find(u => u.name.toLowerCase() === targetName.toLowerCase() && u.socketId !== socket.id);
    if (targetUser) { io.to(targetUser.socketId).emit("receive_spin_bottle_invite", { from: user.name, fromSocketId: socket.id, gameId }); socket.emit("invite_sent", { to: targetUser.name, targetSocketId: targetUser.socketId }); }
    else socket.emit("user_not_found");
  });
  socket.on("invite_bride_bouquet", ({ targetName, gameId }) => {
    const user = onlineUsers.get(socket.id); if (!user) return;
    const targetUser = Array.from(onlineUsers.values()).find(u => u.name.toLowerCase() === targetName.toLowerCase() && u.socketId !== socket.id);
    if (targetUser) { io.to(targetUser.socketId).emit("receive_bride_bouquet_invite", { from: user.name, fromSocketId: socket.id, gameId }); socket.emit("invite_sent", { to: targetUser.name, targetSocketId: targetUser.socketId }); }
    else socket.emit("user_not_found");
  });
  socket.on("invite_wheel_of_fortune", ({ targetName, gameId }) => {
    const user = onlineUsers.get(socket.id); if (!user) return;
    const targetUser = Array.from(onlineUsers.values()).find(u => u.name.toLowerCase() === targetName.toLowerCase() && u.socketId !== socket.id);
    if (targetUser) { io.to(targetUser.socketId).emit("receive_wheel_of_fortune_invite", { from: user.name, fromSocketId: socket.id, gameId }); socket.emit("invite_sent", { to: targetUser.name, targetSocketId: targetUser.socketId }); }
    else socket.emit("user_not_found");
  });
  socket.on("invite_coin_flip", ({ targetName, gameId }) => {
    const user = onlineUsers.get(socket.id); if (!user) return;
    const targetUser = Array.from(onlineUsers.values()).find(u => u.name.toLowerCase() === targetName.toLowerCase() && u.socketId !== socket.id);
    if (targetUser) { io.to(targetUser.socketId).emit("receive_coin_flip_invite", { from: user.name, fromSocketId: socket.id, gameId }); socket.emit("invite_sent", { to: targetUser.name, targetSocketId: targetUser.socketId }); }
    else socket.emit("user_not_found");
  });

  // New RPS 2-step flow: players lock/change their hidden move -> both see "Ready" -> challenger (host) presses Start -> simultaneous battle!
  socket.on("rps_select_move", ({ gameId, choice }: { gameId: string; choice: string }) => {
    const game = activeGames.get(gameId);
    if (!game) return;
    const player = game.players.find((p: any) => p.socketId === socket.id);
    if (!player) return;
    player.choice = choice;
    io.to(gameId).emit("rps_ready_state", {
      readySocketIds: game.players.filter((p: any) => p.choice !== null).map((p: any) => p.socketId),
    });
  });

  socket.on("rps_start_round", ({ gameId }: { gameId: string }) => {
    const game = activeGames.get(gameId);
    if (!game) return;
    const hostId = game.hostSocketId || game.players[0]?.socketId;
    if (hostId && socket.id !== hostId) return;
    if (!game.players.every((p: any) => p.choice !== null)) return;

    const [p1, p2] = game.players;
    let winner = "draw";
    if (p1.choice !== p2.choice) {
      if (
        (p1.choice === "rock" && p2.choice === "scissors") ||
        (p1.choice === "paper" && p2.choice === "rock") ||
        (p1.choice === "scissors" && p2.choice === "paper")
      ) {
        winner = p1.socketId;
        p1.score++;
      } else {
        winner = p2.socketId;
        p2.score++;
      }
    }
    io.to(gameId).emit("round_result", {
      choices: game.players.map((p: any) => ({ socketId: p.socketId, choice: p.choice })),
      winner,
      scores: game.players.map((p: any) => ({ socketId: p.socketId, score: p.score })),
    });
    game.players.forEach((p: any) => (p.choice = null));
    if (winner !== "draw") {
      game.round++;
    }
  });

  socket.on("make_choice", ({ gameId, choice }) => {
    const game = activeGames.get(gameId); if (!game) return;
    const player = game.players.find(p => p.socketId === socket.id); if (player) player.choice = choice;
    if (game.players.every(p => p.choice !== null)) {
      const [p1, p2] = game.players; let winner = "draw";
      if (p1.choice !== p2.choice) {
        if ((p1.choice === "rock" && p2.choice === "scissors") || (p1.choice === "paper" && p2.choice === "rock") || (p1.choice === "scissors" && p2.choice === "paper")) { winner = p1.socketId; p1.score++; }
        else { winner = p2.socketId; p2.score++; }
      }
      io.to(gameId).emit("round_result", { choices: game.players.map(p => ({ socketId: p.socketId, choice: p.choice })), winner, scores: game.players.map(p => ({ socketId: p.socketId, score: p.score })) });
      game.players.forEach(p => p.choice = null); game.round++;
    }
  });

  socket.on("disconnect", () => { 
    onlineUsers.delete(socket.id); 
    const queueIndex = waitingQueue.indexOf(socket.id); 
    if (queueIndex !== -1) waitingQueue.splice(queueIndex, 1); 
    io.emit("online_users_count", onlineUsers.size); 
    
    // Memory Leak Fix: Clean up active games on disconnect
    for (const [gameId, game] of activeGames.entries()) {
      if (game.players && game.players.some((p: any) => p.socketId === socket.id)) {
        activeGames.delete(gameId);
      }
    }
  });
});

// ... (existing code)

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ 
      server: { middlewareMode: true, hmr: { port: 24679 } }, 
      appType: "spa" 
    });
    
    app.use(vite.middlewares);
    
    app.get("*", async (req, res, next) => {
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(path.resolve(".", "index.html"), "utf-8");
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e) {
        console.error("[SERVER] Error:", e);
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => res.sendFile("dist/index.html", { root: "." }));
  }
  
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`[SERVER] Ready at http://localhost:${PORT}`);
  });
}
startServer();
