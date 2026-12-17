import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Globe,
  KeyRound,
  Loader2,
  Palette,
  Swords,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { BOXERS } from '../data/boxers';
import { BoxerProfile } from '../types/boxing';

export interface OnlineMatchStartPayload {
  socket: WebSocket;
  youSlot: 0 | 1;
  opponent: BoxerProfile;
  playerBoxer: BoxerProfile;
  totalRounds: number;
}

interface OnlineLobbyViewProps {
  customBoxer: BoxerProfile;
  onOpenCreator: () => void;
  onMatchReady: (payload: OnlineMatchStartPayload) => void;
  onBack: () => void;
}

function getDefaultWsUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

export const OnlineLobbyView: React.FC<OnlineLobbyViewProps> = ({
  customBoxer,
  onOpenCreator,
  onMatchReady,
  onBack,
}) => {
  const [selectedFighter, setSelectedFighter] =
    useState<BoxerProfile>(customBoxer);
  const [wsUrl, setWsUrl] = useState<string>(() => getDefaultWsUrl());
  const [showServerConfig, setShowServerConfig] = useState(false);

  const [connStatus, setConnStatus] = useState<
    'connecting' | 'connected' | 'error'
  >('connecting');
  const [onlineCount, setOnlineCount] = useState(1);
  const [lobbyPhase, setLobbyPhase] = useState<
    'idle' | 'queued' | 'hosting_room'
  >('idle');
  const [roomCode, setRoomCode] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const socketRef = useRef<WebSocket | null>(null);
  const handedOffToFightRef = useRef(false);

  useEffect(() => {
    setSelectedFighter(customBoxer);
  }, [customBoxer]);

  const connectSocket = (targetUrl: string) => {
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }

    handedOffToFightRef.current = false;
    setConnStatus('connecting');
    setErrorMsg(null);
    setLobbyPhase('idle');

    let ws: WebSocket;
    try {
      ws = new WebSocket(targetUrl);
    } catch {
      setConnStatus('error');
      setErrorMsg('URL de servidor WebSocket inválida.');
      return;
    }

    socketRef.current = ws;

    ws.onopen = () => {
      setConnStatus('connected');
      setErrorMsg(null);
    };

    ws.onmessage = (evt) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(evt.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      if (msg.type === 'welcome' || msg.type === 'queued') {
        if (typeof msg.onlinePlayers === 'number') {
          setOnlineCount(msg.onlinePlayers);
        }
        if (msg.type === 'queued') {
          setLobbyPhase('queued');
        }
      } else if (msg.type === 'room_created') {
        setRoomCode(String(msg.code || ''));
        setLobbyPhase('hosting_room');
      } else if (msg.type === 'cancelled') {
        setLobbyPhase('idle');
        setRoomCode('');
      } else if (msg.type === 'error') {
        setErrorMsg(String(msg.message || 'Error en la sala.'));
      } else if (msg.type === 'match_found') {
        handedOffToFightRef.current = true;
        const youSlot = msg.youSlot === 1 ? 1 : 0;
        const opponent = msg.opponent as BoxerProfile;
        const totalRounds = Number(msg.totalRounds ?? 3);
        onMatchReady({
          socket: ws,
          youSlot,
          opponent,
          playerBoxer: selectedFighter,
          totalRounds,
        });
      }
    };

    ws.onerror = () => {
      setConnStatus('error');
      setErrorMsg(
        'No se pudo conectar con el servidor de juego online. Verifica la conexión.',
      );
    };

    ws.onclose = () => {
      if (!handedOffToFightRef.current) {
        setConnStatus('error');
        setLobbyPhase('idle');
      }
    };
  };

  useEffect(() => {
    connectSocket(wsUrl);
    return () => {
      if (socketRef.current && !handedOffToFightRef.current) {
        socketRef.current.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendAction = (payload: Record<string, unknown>) => {
    const ws = socketRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setErrorMsg('Reconectando al servidor...');
      connectSocket(wsUrl);
      return;
    }
    setErrorMsg(null);
    ws.send(JSON.stringify(payload));
  };

  const handleQuickMatch = () => {
    sendAction({ type: 'quick_match', boxer: selectedFighter });
  };

  const handleCreateRoom = () => {
    sendAction({ type: 'create_room', boxer: selectedFighter });
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCodeInput.trim().toUpperCase();
    if (!cleaned) return;
    sendAction({ type: 'join_room', code: cleaned, boxer: selectedFighter });
  };

  const handleCancel = () => {
    sendAction({ type: 'cancel_queue' });
    setLobbyPhase('idle');
    setRoomCode('');
  };

  const copyCode = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-full bg-[#090A0D] text-white">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090A0D]/95 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              if (socketRef.current && !handedOffToFightRef.current) {
                socketRef.current.close();
              }
              onBack();
            }}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm font-semibold text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Menú</span>
          </button>

          <h1 className="truncate font-display text-xl font-extrabold tracking-wide text-white sm:text-2xl">
            ARENA ONLINE PvP · TIEMPO REAL
          </h1>

          <div className="flex items-center gap-2 text-xs font-semibold">
            {connStatus === 'connected' ? (
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Wifi className="h-4 w-4" />
                <span className="hidden sm:inline">En línea</span>
              </span>
            ) : connStatus === 'connecting' ? (
              <span className="flex items-center gap-1.5 text-amber-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="hidden sm:inline">Conectando</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => connectSocket(wsUrl)}
                className="flex items-center gap-1.5 text-rose-400 hover:text-rose-300"
              >
                <WifiOff className="h-4 w-4" />
                <span>Reintentar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 sm:px-8 lg:grid-cols-12">
        {/* Left: Choose Your Fighter for Online PvP */}
        <section className="space-y-4 lg:col-span-6">
          <div className="rounded-2xl border border-white/10 bg-[#11131B] p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-xs text-zinc-400">Tu Boxeador en el Ring</p>
                <h2 className="font-display text-2xl font-extrabold text-white">
                  {selectedFighter.name}
                </h2>
                <p className="text-xs text-amber-400">
                  Marca: {selectedFighter.appearance.brandName || 'TITAN PRO'} ·{' '}
                  {selectedFighter.countryCode}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenCreator}
                className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/20"
              >
                <Palette className="h-3.5 w-3.5" />
                <span>Editar Marca / Ropa</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-5 gap-2 text-center">
              {[
                { label: 'POD', val: selectedFighter.stats.power },
                { label: 'VEL', val: selectedFighter.stats.speed },
                { label: 'DEF', val: selectedFighter.stats.defense },
                { label: 'QUI', val: selectedFighter.stats.chin },
                { label: 'EST', val: selectedFighter.stats.stamina },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-lg border border-white/10 bg-[#090A0D] py-2"
                >
                  <p className="text-[10px] text-zinc-400">{s.label}</p>
                  <p className="font-mono-num text-base font-bold text-white">
                    {s.val}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs font-semibold text-zinc-400">
              O elige una leyenda oficial para competir:
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setSelectedFighter(customBoxer)}
                className={`rounded-lg border px-2.5 py-2 text-left text-xs font-bold transition-colors ${
                  selectedFighter.id === customBoxer.id
                    ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                    : 'border-white/10 bg-[#090A0D] text-zinc-300 hover:border-white/25'
                }`}
              >
                ★ {customBoxer.name}
              </button>
              {BOXERS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedFighter(b)}
                  className={`truncate rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                    selectedFighter.id === b.id
                      ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                      : 'border-white/10 bg-[#090A0D] text-zinc-300 hover:border-white/25'
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Matchmaking, Private Room Code & Server Settings */}
        <section className="space-y-4 lg:col-span-6">
          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-3.5 text-xs font-semibold text-rose-200">
              {errorMsg}
            </div>
          )}

          {lobbyPhase === 'idle' ? (
            <div className="space-y-4 rounded-2xl border border-white/10 bg-[#11131B] p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-amber-400" />
                  <h2 className="font-display text-2xl font-bold text-white">
                    Buscar Combate Online
                  </h2>
                </div>
                <span className="font-mono-num text-xs text-zinc-400">
                  {onlineCount} en línea
                </span>
              </div>

              <button
                type="button"
                disabled={connStatus !== 'connected'}
                onClick={handleQuickMatch}
                className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-6 py-3.5 font-display text-2xl font-extrabold tracking-wide text-black transition-transform hover:bg-amber-400 active:scale-[0.98] disabled:opacity-45"
              >
                <Swords className="h-6 w-6" />
                <span>EMPAREJAMIENTO RÁPIDO</span>
              </button>

              <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={connStatus !== 'connected'}
                  onClick={handleCreateRoom}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#090A0D] px-4 py-3 text-sm font-bold text-white hover:border-amber-500/60 disabled:opacity-45"
                >
                  <KeyRound className="h-4 w-4 text-amber-400" />
                  <span>Crear Sala Privada</span>
                </button>

                <form onSubmit={handleJoinRoom} className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Código ej. 4821"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#090A0D] px-3 py-2 font-mono-num text-sm font-bold uppercase text-white outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={connStatus !== 'connected' || !joinCodeInput.trim()}
                    className="rounded-xl bg-sky-500 px-4 text-xs font-extrabold text-black hover:bg-sky-400 disabled:opacity-40"
                  >
                    Unirse
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="space-y-4 rounded-2xl border border-amber-500/40 bg-[#15130E] p-6 text-center">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-amber-400" />
              {lobbyPhase === 'queued' ? (
                <>
                  <h2 className="font-display text-3xl font-extrabold text-white">
                    BUSCANDO RIVAL EN EL RING...
                  </h2>
                  <p className="text-sm text-zinc-300">
                    Esperando a otro boxeador en el servidor en tiempo real.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-display text-2xl font-extrabold text-white">
                    SALA PRIVADA LISTA · COMPARTE ESTE CÓDIGO
                  </h2>
                  <div className="mx-auto flex max-w-xs items-center justify-center gap-3 rounded-xl border border-amber-400/50 bg-[#090A0D] px-4 py-3">
                    <span className="font-mono-num text-2xl font-extrabold tracking-widest text-amber-400">
                      {roomCode}
                    </span>
                    <button
                      type="button"
                      onClick={copyCode}
                      aria-label="Copiar código"
                      className="rounded-lg bg-white/10 p-2 text-zinc-200 hover:bg-white/20"
                    >
                      {copied ? (
                        <Check className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Tu amigo solo debe ingresar este código en "Unirse" para
                    subir al ring contigo.
                  </p>
                </>
              )}

              <button
                type="button"
                onClick={handleCancel}
                className="mx-auto rounded-xl border border-white/20 px-6 py-2.5 text-sm font-bold text-zinc-200 hover:bg-white/10"
              >
                Cancelar
              </button>
            </div>
          )}

          {/* GitHub / Dedicated Server Connection Configuration */}
          <div className="rounded-2xl border border-white/10 bg-[#11131B] p-4">
            <button
              type="button"
              onClick={() => setShowServerConfig((v) => !v)}
              className="flex w-full items-center justify-between text-left text-xs font-semibold text-zinc-300 hover:text-white"
            >
              <span className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-sky-400" />
                <span>
                  Servidor Multijugador Node / GitHub Deploy (WebSocket)
                </span>
              </span>
              <span className="text-amber-400">
                {showServerConfig ? 'Ocultar' : 'Configurar'}
              </span>
            </button>

            {showServerConfig && (
              <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
                <p className="text-xs leading-relaxed text-zinc-400">
                  Este proyecto incluye <code className="text-amber-300">server.ts</code> con
                  WebSockets en tiempo real. Si subes el código a{' '}
                  <strong>GitHub.com</strong> y despliegas el servidor Node,
                  puedes conectar cualquier cliente con su URL WebSocket:
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={wsUrl}
                    onChange={(e) => setWsUrl(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#090A0D] px-3 py-2 font-mono-num text-xs text-white outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={() => connectSocket(wsUrl)}
                    className="rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-bold text-black hover:bg-sky-400"
                  >
                    Conectar
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
