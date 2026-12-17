import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isCapacitorNative, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled || isCapacitorNative) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 transition-colors hover:bg-emerald-500 hover:text-black"
      >
        <Download className="h-3.5 w-3.5" />
        <span className="whitespace-nowrap">Instalar App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#121520]/90 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:border-amber-400/50 hover:text-white"
      >
        <Smartphone className="h-3.5 w-3.5 text-amber-400" />
        <span className="whitespace-nowrap">App Móvil</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#12141D] p-5 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-xl font-extrabold text-amber-400">
                {isIOS
                  ? 'INSTALAR EN IPHONE / IPAD'
                  : 'INSTALAR EN ANDROID'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-zinc-300 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {isIOS ? (
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                1. Toca el botón <strong>Compartir</strong> en la barra inferior
                de Safari.
                <br />
                2. Desliza hacia abajo y selecciona{' '}
                <strong>Agregar a inicio</strong> para jugar en pantalla
                completa.
              </p>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                1. Abre el menú <strong>⋮</strong> de Chrome en tu teléfono
                Android.
                <br />
                2. Toca <strong>Instalar aplicación</strong> o{' '}
                <strong>Agregar a la pantalla principal</strong>.
                <br />
                3. También tienes el proyecto nativo Capacitor listo en la
                carpeta <code className="text-amber-300">/android</code> para
                generar el archivo <strong>.apk</strong>.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full rounded-xl bg-amber-500 py-2.5 font-display text-lg font-extrabold text-black hover:bg-amber-400"
            >
              ENTENDIDO
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-400/50 bg-[#1B1406]/95 px-3 py-1.5 text-xs font-semibold text-amber-300 shadow-lg">
      <WifiOff className="h-3.5 w-3.5 text-amber-400" />
      <span>Modo Sin Conexión · Historia y Combate Libre activos</span>
    </div>
  );
};
