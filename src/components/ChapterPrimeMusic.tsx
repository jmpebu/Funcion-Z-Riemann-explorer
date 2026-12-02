import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import { useCanvasSize } from '../hooks/useCanvasSize';
import { PRIMES_UP_TO_50, ZETA_ZEROS, piFromZeros } from '../lib/riemannMath';

export function ChapterPrimeMusic() {
  const [zerosCount, setZerosCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSoundActive, setIsSoundActive] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { width, height, dpr } = useCanvasSize(stageRef);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (soundTimerRef.current !== null) {
        window.clearTimeout(soundTimerRef.current);
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = 0;

    const tick = (time: number) => {
      if (time - lastTime >= 165) {
        lastTime = time;
        setZerosCount((prev) => {
          if (prev >= 37) {
            setIsPlaying(false);
            return 37;
          }
          return prev + 1;
        });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const pad = { l: 44, r: 22, t: 24, b: 38 };
    const pw = width - pad.l - pad.r;
    const ph = height - pad.t - pad.b;

    const minX = 1.5;
    const maxX = 50.5;
    const minY = -0.5;
    const maxY = 16.5;

    const toX = (x: number) => pad.l + ((x - minX) / (maxX - minX)) * pw;
    const toY = (y: number) => pad.t + ph - ((y - minY) / (maxY - minY)) * ph;

    // Horizontal grid lines
    ctx.textAlign = 'right';
    ctx.font = '11px "IBM Plex Mono", monospace';
    for (let yv = 0; yv <= 16; yv += 2) {
      const py = toY(yv);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.l, py);
      ctx.lineTo(width - pad.r, py);
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(String(yv), pad.l - 8, py + 4);
    }

    // Subtle vertical guides at each prime number
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    PRIMES_UP_TO_50.forEach((p) => {
      const px = toX(p);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, pad.t);
      ctx.lineTo(px, pad.t + ph);
      ctx.stroke();

      ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.fillText(String(p), px, height - 14);
    });

    // Real prime staircase π(x)
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let prevY = toY(0);
    ctx.moveTo(toX(minX), prevY);
    PRIMES_UP_TO_50.forEach((p, idx) => {
      const px = toX(p);
      ctx.lineTo(px, prevY);
      const nextY = toY(idx + 1);
      ctx.lineTo(px, nextY);
      prevY = nextY;
    });
    ctx.lineTo(toX(maxX), prevY);
    ctx.stroke();

    // Reconstructed curve from K zeros
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    const samples = 360;
    for (let i = 0; i <= samples; i++) {
      const x = 1.85 + ((50.2 - 1.85) * i) / samples;
      const val = piFromZeros(x, zerosCount);
      const px = toX(x);
      const py = toY(val);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }, [width, height, dpr, zerosCount]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (zerosCount >= 37) setZerosCount(0);
      setIsPlaying(true);
    }
  };

  const handlePlayChord = () => {
    const kUse = Math.max(1, Math.min(12, zerosCount || 6));
    const AudioContextCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return;

    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioContextCtor();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.exponentialRampToValueAtTime(0.16 / Math.sqrt(kUse), now + 0.14);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);
    master.connect(ctx.destination);

    for (let i = 0; i < kUse; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const freq = 220 * (ZETA_ZEROS[i] / ZETA_ZEROS[0]);
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      osc.connect(master);
      osc.start(now + i * 0.055);
      osc.stop(now + 2.4);
    }

    setIsSoundActive(true);
    if (soundTimerRef.current !== null) {
      window.clearTimeout(soundTimerRef.current);
    }
    soundTimerRef.current = window.setTimeout(() => setIsSoundActive(false), 2300);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_380px] gap-6 items-stretch">
      {/* Interactive Stage */}
      <div className="bg-[#111a2e] border border-slate-800 rounded-xl p-5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Conteo de números primos hasta x = 50
            </h3>
            <p className="text-xs text-slate-400">
              Cada escalón blanco marca la aparición de un nuevo número primo
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs text-sky-300">
            {zerosCount} / 37 ceros activos
          </span>
        </div>

        <div ref={stageRef} className="relative flex-1 min-h-[400px] mt-4 rounded-lg bg-[#080e1c] border border-slate-800/80 overflow-hidden">
          <canvas ref={canvasRef} className="block w-full h-full" />
        </div>

        <div className="flex flex-wrap items-center gap-5 pt-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-0.5 bg-white" />
            Escalera real de primos π(x)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-0.5 bg-sky-400" />
            Reconstrucción con {zerosCount} ceros
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400/70" />
            Posición exacta de cada primo
          </span>
        </div>
      </div>

      {/* Control & Concept Deck */}
      <aside className="bg-[#111a2e] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <label htmlFor="c4-k-slider" className="font-medium text-slate-200">
                Ondas de ceros combinadas (K)
              </label>
              <span className="font-mono tabular-nums text-sky-400 font-semibold">
                {zerosCount} ceros
              </span>
            </div>
            <input
              id="c4-k-slider"
              type="range"
              min="0"
              max="37"
              step="1"
              value={zerosCount}
              onChange={(e) => {
                setIsPlaying(false);
                setZerosCount(parseInt(e.target.value, 10));
              }}
              className="w-full"
            />
            <p className="text-xs text-slate-400 mt-1.5">
              Desliza de 0 a 37 para ver nacer los escalones en 2, 3, 5, 7, 11, 13…
            </p>

            <div className="grid grid-cols-2 gap-2 mt-3">
              {[
                { label: '0 (Curva lisa)', val: 0 },
                { label: '5 ceros', val: 5 },
                { label: '15 ceros', val: 15 },
                { label: '37 ceros', val: 37 },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setZerosCount(preset.val);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    zerosCount === preset.val
                      ? 'bg-sky-500/15 border-sky-400 text-sky-300'
                      : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pausar escalera' : 'Construir escalera'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setZerosCount(0);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
            <div className="text-sm font-medium text-slate-200">
              Sonido de los ceros (opcional)
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Escucha un acorde armónico donde cada nota tiene una frecuencia proporcional a la
              altura <span className="font-mono text-slate-300">t</span> de los ceros activos.
            </p>
            <button
              type="button"
              onClick={handlePlayChord}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                isSoundActive
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-emerald-400/70 hover:text-emerald-200'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              {isSoundActive ? 'Reproduciendo acorde…' : 'Escuchar acorde de ceros'}
            </button>
          </div>

          <div className="pt-4 border-t border-slate-800/80 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Primos reales hasta 50</span>
              <span className="font-mono tabular-nums text-white font-semibold">
                {PRIMES_UP_TO_50.length} primos
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Último cero añadido</span>
              <span className="font-mono tabular-nums text-sky-300 font-semibold">
                {zerosCount === 0 ? 'Ninguno' : `t = ${ZETA_ZEROS[zerosCount - 1].toFixed(2)}`}
              </span>
            </div>
          </div>
        </div>

        <div
          className={`rounded-lg p-4 text-sm leading-relaxed border ${
            zerosCount >= 10
              ? 'bg-emerald-950/25 border-emerald-500/30 text-emerald-100'
              : 'bg-slate-900/70 border-slate-800 text-slate-300'
          }`}
        >
          {zerosCount === 0 ? (
            <p>
              <strong className="text-sky-300 font-semibold">Con 0 ceros:</strong> solo tenemos una
              curva suave promedio (R(x)). Todavía no distingue dónde saltan los primos.
            </p>
          ) : zerosCount < 10 ? (
            <p>
              <strong className="text-sky-300 font-semibold">Primeras ondas ({zerosCount}):</strong>{' '}
              empiezan a formarse ondulaciones que se doblan hacia los primeros números primos.
            </p>
          ) : (
            <p>
              <strong className="text-emerald-300 font-semibold">
                Orquesta de {zerosCount} ceros:
              </strong>{' '}
              la curva azul ya sigue los escalones blancos casi con exactitud. Con infinitos ceros,
              la coincidencia sería perfecta.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
