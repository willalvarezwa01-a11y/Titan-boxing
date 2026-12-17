import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type PunchType =
  | 'jab'
  | 'cross'
  | 'left_hook'
  | 'uppercut'
  | 'titan_finisher';
type DodgeDirection = 'dodge_left' | 'dodge_right';
type MatchPhase =
  | 'intro'
  | 'fighting'
  | 'round_break'
  | 'knockdown'
  | 'finished';

interface FighterStats {
  power: number;
  speed: number;
  defense: number;
  chin: number;
  stamina: number;
}

interface RemoteBoxerPayload {
  id: string;
  name: string;
  nickname: string;
  countryCode: string;
  division: string;
  style: string;
  styleLabel: string;
  stats: FighterStats;
  appearance: Record<string, unknown>;
}

interface PlayerMatchState {
  clientId: string;
  ws: WebSocket;
  boxer: RemoteBoxerPayload;
  hp: number;
  maxHp: number;
  stamina: number;
  guardHp: number;
  stun: number;
  titanRage: number;
  isBlocking: boolean;
  dodgeDir: DodgeDirection | null;
  dodgeUntil: number;
  counterUntil: number;
  dazedUntil: number;
  lastPunchAt: number;
  comboChain: PunchType[];
  comboResetAt: number;
  comboCount: number;
  maxCombo: number;
  landedPunches: number;
  thrownPunches: number;
  countersLanded: number;
  knockdowns: number;
  getUpProgress: number;
  score: number;
}

interface PendingStrike {
  attackerSlot: 0 | 1;
  punchType: PunchType;
  resolveAt: number;
  isCounter: boolean;
  comboMult: number;
  comboName: string | null;
  stunBonus: number;
}

interface ActiveMatch {
  id: string;
  players: [PlayerMatchState, PlayerMatchState];
  phase: MatchPhase;
  phaseUntil: number;
  round: number;
  totalRounds: number;
  roundTimeRemaining: number;
  startedAt: number;
  lastTickAt: number;
  knockdownTargetSlot: 0 | 1 | null;
  knockdownCount: number;
  knockdownNextTickAt: number;
  pendingStrikes: PendingStrike[];
  interval: ReturnType<typeof setInterval>;
}

interface ConnectedClient {
  id: string;
  ws: WebSocket;
  boxer: RemoteBoxerPayload | null;
  matchId: string | null;
  roomCode: string | null;
}

const COMBOS: Array<{
  name: string;
  seq: PunchType[];
  dmgBonus: number;
  stunBonus: number;
}> = [
  {
    name: 'UNO-DOS CLÁSICO',
    seq: ['jab', 'cross'],
    dmgBonus: 1.25,
    stunBonus: 8,
  },
  {
    name: 'AZOTE AL CUERPO',
    seq: ['jab', 'left_hook'],
    dmgBonus: 1.28,
    stunBonus: 10,
  },
  {
    name: 'GANCHO Y UPPERCUT',
    seq: ['left_hook', 'uppercut'],
    dmgBonus: 1.45,
    stunBonus: 18,
  },
  {
    name: 'TRILOGÍA TITÁN',
    seq: ['jab', 'cross', 'left_hook'],
    dmgBonus: 1.55,
    stunBonus: 20,
  },
  {
    name: 'TORMENTA DE CAMPEÓN',
    seq: ['jab', 'cross', 'left_hook', 'uppercut'],
    dmgBonus: 1.85,
    stunBonus: 32,
  },
];

const clients = new Map<string, ConnectedClient>();
const quickQueue: string[] = [];
const waitingRooms = new Map<string, string>(); // code -> hostClientId
const activeMatches = new Map<string, ActiveMatch>();

let clientSeq = 1;

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function createPlayerState(
  client: ConnectedClient,
  boxer: RemoteBoxerPayload,
): PlayerMatchState {
  const chin = Math.min(99, Math.max(60, Number(boxer.stats?.chin ?? 84)));
  const maxHp = Math.round(105 + (chin - 75) * 0.7);
  return {
    clientId: client.id,
    ws: client.ws,
    boxer,
    hp: maxHp,
    maxHp,
    stamina: 100,
    guardHp: 100,
    stun: 0,
    titanRage: 0,
    isBlocking: false,
    dodgeDir: null,
    dodgeUntil: 0,
    counterUntil: 0,
    dazedUntil: 0,
    lastPunchAt: 0,
    comboChain: [],
    comboResetAt: 0,
    comboCount: 0,
    maxCombo: 0,
    landedPunches: 0,
    thrownPunches: 0,
    countersLanded: 0,
    knockdowns: 0,
    getUpProgress: 0,
    score: 0,
  };
}

function snapshotPlayer(p: PlayerMatchState, now: number) {
  return {
    hp: Math.max(0, Math.ceil(p.hp)),
    maxHp: p.maxHp,
    stamina: Math.round(p.stamina),
    guardHp: Math.round(p.guardHp),
    stun: Math.round(p.stun),
    titanRage: Math.round(p.titanRage),
    isBlocking: p.isBlocking,
    dazed: now < p.dazedUntil,
    score: p.score,
    knockdowns: p.knockdowns,
  };
}

function broadcastEvent(match: ActiveMatch, event: Record<string, unknown>) {
  sendJson(match.players[0].ws, { type: 'event', event });
  sendJson(match.players[1].ws, { type: 'event', event });
}

function broadcastState(match: ActiveMatch, now: number) {
  const f0 = snapshotPlayer(match.players[0], now);
  const f1 = snapshotPlayer(match.players[1], now);
  const payloadBase = {
    type: 'match_state',
    phase: match.phase,
    round: match.round,
    totalRounds: match.totalRounds,
    roundTimeRemaining: Math.max(0, Math.ceil(match.roundTimeRemaining)),
    knockdownTargetSlot: match.knockdownTargetSlot,
    knockdownCount: match.knockdownCount,
    fighters: [f0, f1],
  };

  sendJson(match.players[0].ws, { ...payloadBase, youSlot: 0 });
  sendJson(match.players[1].ws, { ...payloadBase, youSlot: 1 });
}

function finishMatch(
  match: ActiveMatch,
  winnerSlot: 0 | 1,
  byKo: boolean,
  forfeit = false,
) {
  if (match.phase === 'finished') return;
  match.phase = 'finished';
  clearInterval(match.interval);
  activeMatches.delete(match.id);

  const elapsedSec = Math.max(
    1,
    Math.round((Date.now() - match.startedAt) / 1000),
  );

  for (const slot of [0, 1] as const) {
    const p = match.players[slot];
    const opp = match.players[slot === 0 ? 1 : 0];
    const c = clients.get(p.clientId);
    if (c) c.matchId = null;

    const won = slot === winnerSlot;
    const outcome = won
      ? byKo
        ? 'player_ko'
        : 'player_decision'
      : byKo
        ? 'opponent_ko'
        : 'opponent_decision';

    sendJson(p.ws, {
      type: 'match_finished',
      forfeit,
      result: {
        outcome,
        roundEnded: match.round,
        timeElapsedSec: elapsedSec,
        landedPunches: p.landedPunches,
        thrownPunches: p.thrownPunches,
        maxCombo: p.maxCombo,
        countersLanded: p.countersLanded,
        knockdownsScored: opp.knockdowns,
        playerScore: p.score,
        opponentScore: opp.score,
      },
    });
  }
}

function triggerKnockdown(match: ActiveMatch, targetSlot: 0 | 1, now: number) {
  const target = match.players[targetSlot];
  target.knockdowns++;
  target.getUpProgress = 0;
  target.isBlocking = false;
  target.dazedUntil = 0;
  match.pendingStrikes = [];
  match.phase = 'knockdown';
  match.knockdownTargetSlot = targetSlot;
  match.knockdownCount = 0;
  match.knockdownNextTickAt = now + 850;

  broadcastEvent(match, {
    type: 'knockdown',
    actorSlot: targetSlot,
    text: '¡A LA LONA!',
  });
  broadcastState(match, now);
}

function resolveStrike(
  match: ActiveMatch,
  strike: PendingStrike,
  now: number,
) {
  if (match.phase !== 'fighting') return;
  const attacker = match.players[strike.attackerSlot];
  const defSlot: 0 | 1 = strike.attackerSlot === 0 ? 1 : 0;
  const defender = match.players[defSlot];

  if (now < attacker.dazedUntil) return;

  // Dodge check
  if (now < defender.dodgeUntil && strike.punchType !== 'titan_finisher') {
    defender.counterUntil = now + 980;
    defender.titanRage = Math.min(100, defender.titanRage + 18);
    broadcastEvent(match, {
      type: 'punch_dodged',
      actorSlot: defSlot,
      dodgeDir: defender.dodgeDir ?? 'dodge_left',
      text: '¡ESQUIVADO!',
    });
    return;
  }

  const powerStat = Math.min(
    99,
    Math.max(60, Number(attacker.boxer.stats?.power ?? 85)),
  );
  const defStat = Math.min(
    99,
    Math.max(60, Number(defender.boxer.stats?.defense ?? 82)),
  );
  const powerScale = 0.84 + (powerStat - 75) * 0.011;
  const defMitigation = 1 - (defStat - 75) * 0.004;

  const isTitan = strike.punchType === 'titan_finisher';
  const baseDmg = isTitan
    ? 22
    : strike.punchType === 'jab'
      ? 6.5
      : strike.punchType === 'cross'
        ? 11
        : strike.punchType === 'left_hook'
          ? 12.5
          : 14.5;

  const dazedMult = now < defender.dazedUntil ? 1.4 : 1.0;
  const counterMult = strike.isCounter ? 1.55 : 1.0;

  attacker.landedPunches++;
  attacker.comboCount++;
  if (attacker.comboCount > attacker.maxCombo) {
    attacker.maxCombo = attacker.comboCount;
  }

  // Guard block check
  if (defender.isBlocking && defender.guardHp > 6 && !isTitan && !strike.isCounter) {
    const chip = baseDmg * 0.2 * strike.comboMult;
    defender.hp = Math.max(0, defender.hp - chip);
    const guardCost =
      strike.punchType === 'left_hook' || strike.punchType === 'uppercut'
        ? baseDmg * 2.2
        : baseDmg * 1.55;
    defender.guardHp = Math.max(0, defender.guardHp - guardCost);
    attacker.score += 5;
    attacker.titanRage = Math.min(100, attacker.titanRage + 4);

    broadcastEvent(match, {
      type: 'punch_blocked',
      actorSlot: strike.attackerSlot,
      punchType: strike.punchType,
      damage: chip,
    });

    if (defender.guardHp <= 8) {
      defender.isBlocking = false;
      defender.stun = Math.min(100, defender.stun + 36);
      broadcastEvent(match, {
        type: 'banner',
        actorSlot: strike.attackerSlot,
        text: '¡GUARDIA QUEBRADA!',
      });
    }
    return;
  }

  // Clean hit
  const dmg =
    baseDmg *
    powerScale *
    defMitigation *
    strike.comboMult *
    counterMult *
    dazedMult;
  defender.hp = Math.max(0, defender.hp - dmg);
  attacker.score += Math.round(dmg * 1.5);
  defender.comboChain = [];
  defender.comboCount = 0;

  if (!isTitan) {
    const rageGain = strike.isCounter ? 18 : strike.comboName ? 14 : 8;
    attacker.titanRage = Math.min(100, attacker.titanRage + rageGain);
  } else {
    defender.guardHp = 0;
  }

  if (strike.isCounter) attacker.countersLanded++;

  const stunAdd =
    (isTitan
      ? 60
      : strike.punchType === 'jab'
        ? 8
        : strike.punchType === 'cross'
          ? 14
          : 19) +
    strike.stunBonus * 0.45;
  defender.stun = Math.min(100, defender.stun + stunAdd);

  broadcastEvent(match, {
    type: 'punch_hit',
    actorSlot: strike.attackerSlot,
    punchType: strike.punchType,
    damage: dmg,
    isCounter: strike.isCounter,
    comboName: strike.comboName,
  });

  if (defender.hp <= 0) {
    triggerKnockdown(match, defSlot, now);
  } else if (defender.stun >= 100) {
    defender.stun = 0;
    defender.dazedUntil = now + 2200;
    defender.isBlocking = false;
    broadcastEvent(match, {
      type: 'banner',
      actorSlot: strike.attackerSlot,
      text: '¡RIVAL ATURDIDO!',
    });
  }
}

function tickMatch(match: ActiveMatch) {
  const now = Date.now();
  const dt = Math.min(0.15, (now - match.lastTickAt) / 1000);
  match.lastTickAt = now;

  if (match.phase === 'intro') {
    if (now >= match.phaseUntil) {
      match.phase = 'fighting';
      broadcastEvent(match, {
        type: 'banner',
        actorSlot: 0,
        text: `ROUND ${match.round} — ¡PELEEN!`,
      });
    }
  } else if (match.phase === 'round_break') {
    if (now >= match.phaseUntil) {
      match.round++;
      match.roundTimeRemaining = 90;
      for (const p of match.players) {
        p.hp = Math.min(p.maxHp, p.hp + 15);
        p.stamina = 100;
        p.guardHp = 100;
        p.stun = 0;
        p.dazedUntil = 0;
      }
      match.phase = 'fighting';
      broadcastEvent(match, {
        type: 'banner',
        actorSlot: 0,
        text: `ROUND ${match.round} — ¡ACCIÓN!`,
      });
    }
  } else if (match.phase === 'knockdown' && match.knockdownTargetSlot !== null) {
    if (now >= match.knockdownNextTickAt) {
      match.knockdownCount++;
      match.knockdownNextTickAt = now + 850;
      const kdSlot = match.knockdownTargetSlot;
      const winnerSlot: 0 | 1 = kdSlot === 0 ? 1 : 0;
      if (match.knockdownCount >= 10 || match.players[kdSlot].knockdowns >= 3) {
        finishMatch(match, winnerSlot, true);
        return;
      }
    }
  } else if (match.phase === 'fighting') {
    match.roundTimeRemaining -= dt;
    if (match.roundTimeRemaining <= 0) {
      match.roundTimeRemaining = 0;
      if (match.round >= match.totalRounds) {
        const s0 = match.players[0].score;
        const s1 = match.players[1].score;
        const winSlot: 0 | 1 =
          s0 === s1
            ? match.players[0].hp >= match.players[1].hp
              ? 0
              : 1
            : s0 > s1
              ? 0
              : 1;
        finishMatch(match, winSlot, false);
        return;
      } else {
        match.phase = 'round_break';
        match.phaseUntil = now + 2600;
        match.pendingStrikes = [];
        broadcastEvent(match, {
          type: 'banner',
          actorSlot: 0,
          text: `FIN DEL ROUND ${match.round}`,
        });
      }
    }

    // Regen stamina & guard
    for (const p of match.players) {
      const staminaBonus =
        1 + (Math.min(99, Number(p.boxer.stats?.stamina ?? 85)) - 75) * 0.008;
      const regen = (p.isBlocking ? 8 : 22) * staminaBonus;
      p.stamina = Math.min(100, p.stamina + regen * dt);
      if (!p.isBlocking) {
        p.guardHp = Math.min(100, p.guardHp + 13 * dt);
      }
      p.stun = Math.max(0, p.stun - 6 * dt);
      if (now > p.dodgeUntil) {
        p.dodgeDir = null;
      }
      if (now > p.comboResetAt && p.comboChain.length > 0) {
        p.comboChain = [];
        p.comboCount = 0;
      }
    }

    // Process due strikes
    const remaining: PendingStrike[] = [];
    for (const st of match.pendingStrikes) {
      if (now >= st.resolveAt) {
        resolveStrike(match, st, now);
      } else {
        remaining.push(st);
      }
    }
    match.pendingStrikes = remaining;
  }

  if (match.phase !== 'finished') {
    broadcastState(match, now);
  }
}

function startMatch(c0: ConnectedClient, c1: ConnectedClient) {
  if (!c0.boxer || !c1.boxer) return;
  const matchId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const p0 = createPlayerState(c0, c0.boxer);
  const p1 = createPlayerState(c1, c1.boxer);
  const now = Date.now();

  const match: ActiveMatch = {
    id: matchId,
    players: [p0, p1],
    phase: 'intro',
    phaseUntil: now + 1800,
    round: 1,
    totalRounds: 3,
    roundTimeRemaining: 90,
    startedAt: now,
    lastTickAt: now,
    knockdownTargetSlot: null,
    knockdownCount: 0,
    knockdownNextTickAt: 0,
    pendingStrikes: [],
    interval: setInterval(() => tickMatch(match), 50),
  };

  c0.matchId = matchId;
  c1.matchId = matchId;
  c0.roomCode = null;
  c1.roomCode = null;
  activeMatches.set(matchId, match);

  sendJson(c0.ws, {
    type: 'match_found',
    matchId,
    youSlot: 0,
    opponent: c1.boxer,
    totalRounds: 3,
  });
  sendJson(c1.ws, {
    type: 'match_found',
    matchId,
    youSlot: 1,
    opponent: c0.boxer,
    totalRounds: 3,
  });
  broadcastState(match, now);
}

function cleanupClientQueueAndRoom(client: ConnectedClient) {
  const idx = quickQueue.indexOf(client.id);
  if (idx !== -1) quickQueue.splice(idx, 1);

  if (client.roomCode) {
    const owner = waitingRooms.get(client.roomCode);
    if (owner === client.id) {
      waitingRooms.delete(client.roomCode);
    }
    client.roomCode = null;
  }
}

function handleClientDisconnect(client: ConnectedClient) {
  cleanupClientQueueAndRoom(client);
  if (client.matchId) {
    const match = activeMatches.get(client.matchId);
    if (match) {
      const slot = match.players[0].clientId === client.id ? 0 : 1;
      const otherSlot: 0 | 1 = slot === 0 ? 1 : 0;
      finishMatch(match, otherSlot, true, true);
    }
  }
  clients.delete(client.id);
}

async function bootstrap() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      onlinePlayers: clients.size,
      activeMatches: activeMatches.size,
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws) => {
    const client: ConnectedClient = {
      id: `c_${clientSeq++}`,
      ws,
      boxer: null,
      matchId: null,
      roomCode: null,
    };
    clients.set(client.id, client);
    sendJson(ws, { type: 'welcome', clientId: client.id, onlinePlayers: clients.size });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');
      const now = Date.now();

      if (type === 'quick_match') {
        const boxer = msg.boxer as RemoteBoxerPayload | undefined;
        if (!boxer) return;
        client.boxer = boxer;
        cleanupClientQueueAndRoom(client);

        while (quickQueue.length > 0) {
          const otherId = quickQueue.shift()!;
          const other = clients.get(otherId);
          if (other && other.id !== client.id && !other.matchId && other.ws.readyState === WebSocket.OPEN) {
            startMatch(other, client);
            return;
          }
        }
        quickQueue.push(client.id);
        sendJson(ws, { type: 'queued', onlinePlayers: clients.size });
        return;
      }

      if (type === 'create_room') {
        const boxer = msg.boxer as RemoteBoxerPayload | undefined;
        if (!boxer) return;
        client.boxer = boxer;
        cleanupClientQueueAndRoom(client);

        let code = '';
        for (let i = 0; i < 10; i++) {
          const num = 1000 + Math.floor(Math.random() * 9000);
          const candidate = `TITAN-${num}`;
          if (!waitingRooms.has(candidate)) {
            code = candidate;
            break;
          }
        }
        if (!code) code = `TITAN-${Date.now().toString().slice(-4)}`;
        waitingRooms.set(code, client.id);
        client.roomCode = code;
        sendJson(ws, { type: 'room_created', code });
        return;
      }

      if (type === 'join_room') {
        const boxer = msg.boxer as RemoteBoxerPayload | undefined;
        const rawCode = String(msg.code || '').trim().toUpperCase();
        const code = rawCode.startsWith('TITAN-') ? rawCode : `TITAN-${rawCode}`;
        if (!boxer) return;
        const hostId = waitingRooms.get(code);
        const host = hostId ? clients.get(hostId) : undefined;
        if (!host || host.id === client.id || host.matchId || host.ws.readyState !== WebSocket.OPEN) {
          sendJson(ws, {
            type: 'error',
            message: 'Sala no encontrada o el rival ya salió.',
          });
          return;
        }
        waitingRooms.delete(code);
        client.boxer = boxer;
        cleanupClientQueueAndRoom(client);
        startMatch(host, client);
        return;
      }

      if (type === 'cancel_queue') {
        cleanupClientQueueAndRoom(client);
        sendJson(ws, { type: 'cancelled' });
        return;
      }

      // Active match inputs
      if (!client.matchId) return;
      const match = activeMatches.get(client.matchId);
      if (!match) return;
      const slot: 0 | 1 = match.players[0].clientId === client.id ? 0 : 1;
      const player = match.players[slot];

      if (type === 'tap_getup') {
        if (match.phase === 'knockdown' && match.knockdownTargetSlot === slot) {
          player.getUpProgress += 24;
          if (player.getUpProgress >= 100) {
            player.hp = Math.round(player.maxHp * 0.42);
            player.stamina = 68;
            player.guardHp = 80;
            match.knockdownTargetSlot = null;
            match.phase = 'fighting';
            broadcastEvent(match, {
              type: 'banner',
              actorSlot: slot,
              text: '¡SE LEVANTA EL CAMPEÓN!',
            });
            broadcastState(match, now);
          }
        }
        return;
      }

      if (match.phase !== 'fighting' || now < player.dazedUntil) return;

      if (type === 'guard') {
        player.isBlocking = Boolean(msg.active) && player.guardHp > 5;
        return;
      }

      if (type === 'dodge') {
        const dir = msg.dir === 'dodge_right' ? 'dodge_right' : 'dodge_left';
        if (now < player.dodgeUntil || player.stamina < 8) return;
        player.isBlocking = false;
        player.stamina = Math.max(0, player.stamina - 8);
        player.dodgeDir = dir;
        player.dodgeUntil = now + 440;
        broadcastEvent(match, {
          type: 'dodge',
          actorSlot: slot,
          dodgeDir: dir,
        });
        return;
      }

      if (type === 'punch') {
        const punchType = String(msg.punchType || 'jab') as PunchType;
        if (
          punchType !== 'jab' &&
          punchType !== 'cross' &&
          punchType !== 'left_hook' &&
          punchType !== 'uppercut' &&
          punchType !== 'titan_finisher'
        ) {
          return;
        }
        if (now - player.lastPunchAt < 165) return;

        if (punchType === 'titan_finisher') {
          if (player.titanRage < 100) return;
          player.titanRage = 0;
          player.isBlocking = false;
          player.lastPunchAt = now;
          player.thrownPunches++;
          broadcastEvent(match, {
            type: 'punch_start',
            actorSlot: slot,
            punchType,
          });
          match.pendingStrikes.push({
            attackerSlot: slot,
            punchType,
            resolveAt: now + 170,
            isCounter: true,
            comboMult: 2.0,
            comboName: '¡GOLPE TITÁN SUPREMO!',
            stunBonus: 60,
          });
          return;
        }

        const cost =
          punchType === 'jab'
            ? 5
            : punchType === 'cross'
              ? 8
              : punchType === 'left_hook'
                ? 10
                : 12;
        if (player.stamina < cost) return;

        player.stamina = Math.max(0, player.stamina - cost);
        player.isBlocking = false;
        player.lastPunchAt = now;
        player.thrownPunches++;

        player.comboChain.push(punchType);
        if (player.comboChain.length > 4) player.comboChain.shift();
        player.comboResetAt = now + 1200;

        let matched: (typeof COMBOS)[number] | null = null;
        for (const c of COMBOS) {
          if (player.comboChain.length >= c.seq.length) {
            const tail = player.comboChain.slice(-c.seq.length);
            if (c.seq.every((p, idx) => p === tail[idx])) {
              if (!matched || c.seq.length > matched.seq.length) matched = c;
            }
          }
        }

        const isCounter = now < player.counterUntil;
        player.counterUntil = 0;

        const speedStat = Math.min(
          99,
          Math.max(60, Number(player.boxer.stats?.speed ?? 85)),
        );
        const hitDelayMs = Math.max(
          95,
          Math.round(145 - (speedStat - 75) * 1.1),
        );

        broadcastEvent(match, {
          type: 'punch_start',
          actorSlot: slot,
          punchType,
        });

        match.pendingStrikes.push({
          attackerSlot: slot,
          punchType,
          resolveAt: now + hitDelayMs,
          isCounter,
          comboMult: matched ? matched.dmgBonus : 1.0,
          comboName: matched ? matched.name : null,
          stunBonus: matched ? matched.stunBonus : 0,
        });
      }
    });

    ws.on('close', () => {
      handleClientDisconnect(client);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Clash of Titans Boxing server listening on port ${PORT}`);
  });
}

bootstrap();
