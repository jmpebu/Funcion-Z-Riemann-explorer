import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useCanvasSize } from '../hooks/useCanvasSize';
import { zeta } from '../lib/riemannMath';

export function ChapterShrinkingSteps() {
  const [s, setS] = useState(2.0);
  const [stepsCount, setStepsCount] = useState(20);
  const [isPlaying, setIsPlaying] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { width, height, dpr } = useCanvasSize(stageRef);

  // Compute partial sum and terms
  const terms: number[] = [];
  let partial = 0;
  for (let n = 1; n <= stepsCount; n++) {
    const val = Math.pow(n, -s);
    terms.push(val);
    partial += val;
  }

  const isHarmonic = Math.abs(s - 1.0) < 0.015;
  const exact = isHarmonic ? Infinity : zeta(s, 0).re;
  const lastStep = terms[terms.length - 1] ?? 1;

  // Animation loop for N
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = 0;

    const tick = (time: number) => {
      if (time - lastTime >= 80) {
        lastTime = time;
        setStepsCount((prev) => {
          if (prev >= 80) {
            setIsPlaying(false);
            return 80;
          }
          return prev + 1;
        });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Draw canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const padL = 44;
    const padR = 28;
    const padT = 44;
    const padB = 38;
    const plotW = width - padL - padR;

    const maxVal = isHarmonic ? Math.max(5.2, partial * 1.15) : Math.max(2.2, exact * 1.18);
    const toX = (v: number) => padL + (v / maxVal) * plotW;

    // Vertical grid lines
    const stepTick = maxVal > 8 ? 2 : maxVal > 3.5 ? 1 : 0.5;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';

    for (let v = 0; v <= maxVal + 0.001; v += stepTick) {
      const x = toX(v);
      ctx.beginPath();
      ctx.moveTo(x, padT - 6);
      ctx.lineTo(x, height - padB);
      ctx.stroke();
      ctx.fillText(v.toFixed(1), x, height - padB + 18);
    }

    // Top bar: cumulative steps on the number line
    const barY = padT + 26;
    const barH = 68;
    let cursor = 0;
    const palette = ['#38bdf8', '#60a5fa', '#2dd4bf', '#818cf8', '#0ea5e9'];

    for (let i = 0; i < terms.length; i++) {
      const tVal = terms[i];
      const x0 = toX(cursor);
      const x1 = toX(cursor + tVal);
      const bw = Math.max(1, x1 - x0);

      ctx.fillStyle = palette[i % palette.length];
      ctx.fillRect(x0, barY, Math.max(1, bw - (bw > 3 ? 1.5 : 0)), barH);

      if (bw > 36) {
        ctx.fillStyle = '#08101f';
        ctx.font = '600 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(i === 0 ? '1' : `1/${i + 1}ˢ`, x0 + bw / 2, barY + barH / 2 + 4);
      }
      cursor += tVal;
    }

    // Current sum marker
    const currX = toX(partial);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(currX, barY - 12);
    ctx.lineTo(currX, barY + barH + 14);
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    const alignRight = currX > width - 170;
    ctx.textAlign = alignRight ? 'right' : 'left';
    ctx.fillText(
      `Suma actual (${stepsCount} pasos) = ${partial.toFixed(3)}`,
      currX + (alignRight ? -8 : 8),
      barY - 16,
    );

    // Exact infinite limit or divergence label
    if (!isHarmonic) {
      const exX = toX(exact);
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(exX, padT - 4);
      ctx.lineTo(exX, barY + barH + 34);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#34d399';
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      const exRight = exX > width - 175;
      ctx.textAlign = exRight ? 'right' : 'left';
      ctx.fillText(
        `Meta infinita ζ(${s.toFixed(2)}) = ${exact.toFixed(3)}`,
        exX + (exRight ? -8 : 8),
        barY + barH + 30,
      );
    } else {
      ctx.fillStyle = '#fb7185';
      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('No hay pared: sigue creciendo hacia ∞ →', width - padR, barY + barH + 30);
    }

    // Bottom chart: individual step sizes
    const subTop = barY + barH + 74;
    const subH = Math.max(80, height - padB - subTop);
    const maxBars = 28;
    const showBars = Math.min(stepsCount, maxBars);
    const colW = plotW / maxBars;

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Tamaño individual de los primeros pasos (1/nˢ):', padL, subTop - 14);

    for (let i = 0; i < showBars; i++) {
      const val = terms[i];
      const bh = Math.max(2, val * (subH - 12));
      const bx = padL + i * colW + 2;
      const by = height - padB - bh;
      ctx.fillStyle = i === stepsCount - 1 ? '#f59e0b' : 'rgba(56, 189, 248, 0.72)';
      ctx.fillRect(bx, by, Math.max(3, colW - 5), bh);

      if (i < 10 || i === showBars - 1) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${i + 1}`, bx + Math.max(3, colW - 5) / 2, height - padB + 14);
      }
    }
  }, [width, height, dpr, s, stepsCount, partial, exact, isHarmonic, terms]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (stepsCount >= 80) setStepsCount(1);
      setIsPlaying(true);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_380px] gap-6 items-stretch">
      {/* Interactive Stage */}
      <div className="bg-[#111a2e] border border-slate-800 rounded-xl p-5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Bloques acumulados sobre la recta numérica
            </h3>
            <p className="text-xs text-slate-400">
              Cada bloque azul representa un nuevo paso sumado al recorrido total
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium">
            {isHarmonic ? (
              <span className="inline-flex items-center gap-1.5 text-rose-300">
                <AlertTriangle className="w-3.5 h-3.5" />
                DIVERGE AL INFINITO
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                CONVERGE A {exact.toFixed(3)}
              </span>
            )}
          </div>
        </div>

        <div ref={stageRef} className="relative flex-1 min-h-[380px] mt-4 rounded-lg bg-[#080e1c] border border-slate-800/80 overflow-hidden">
          <canvas ref={canvasRef} className="block w-full h-full" />
        </div>

        <div className="flex flex-wrap items-center gap-5 pt-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" />
            Pasos individuales (1/nˢ)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
            Suma actual
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />
            Meta en el infinito
          </span>
        </div>
      </div>

      {/* Control & Concept Deck */}
      <aside className="bg-[#111a2e] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <label htmlFor="c1-s-slider" className="font-medium text-slate-200">
                Fuerza de encogimiento (s)
              </label>
              <span className="font-mono tabular-nums text-sky-400 font-semibold">
                {s.toFixed(2)}
              </span>
            </div>
            <input
              id="c1-s-slider"
              type="range"
              min="1.00"
              max="4.00"
              step="0.05"
              value={s}
              onChange={(e) => setS(parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-[11px] text-slate-500 mt-1 font-mono">
              <span>1.00 (límite)</span>
              <span>2.00</span>
              <span>4.00</span>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3">
              {[
                { label: 's = 1.0 (Explota)', val: 1.0 },
                { label: 's = 1.3 (Lento)', val: 1.3 },
                { label: 's = 2.0 (π²/6)', val: 2.0 },
                { label: 's = 3.0 (Rápido)', val: 3.0 },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => setS(preset.val)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    Math.abs(s - preset.val) < 0.02
                      ? 'bg-sky-500/15 border-sky-400 text-sky-300'
                      : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/80">
            <div className="flex items-center justify-between text-sm mb-2">
              <label htmlFor="c1-n-slider" className="font-medium text-slate-200">
                Pasos acumulados (N)
              </label>
              <span className="font-mono tabular-nums text-sky-400 font-semibold">
                {stepsCount} pasos
              </span>
            </div>
            <input
              id="c1-n-slider"
              type="range"
              min="1"
              max="80"
              step="1"
              value={stepsCount}
              onChange={(e) => {
                setIsPlaying(false);
                setStepsCount(parseInt(e.target.value, 10));
              }}
              className="w-full"
            />
            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pausar pasos' : 'Animar pasos'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setS(2.0);
                  setStepsCount(20);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-600 transition-colors cursor-pointer"
                aria-label="Restablecer valores del paso 1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar
              </button>
            </div>
          </div>

          {/* Live Numeric Readout */}
          <div className="pt-4 border-t border-slate-800/80 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Último paso (1/{stepsCount}ˢ)</span>
              <span className="font-mono tabular-nums text-sky-300 font-medium">
                {lastStep.toFixed(4)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Distancia recorrida</span>
              <span className="font-mono tabular-nums text-amber-300 font-semibold">
                {partial.toFixed(4)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Meta infinita ζ(s)</span>
              <span className="font-mono tabular-nums text-emerald-300 font-semibold">
                {isHarmonic ? '∞ (sin límite)' : exact.toFixed(4)}
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Contextual Explanation */}
        <div
          className={`rounded-lg p-4 text-sm leading-relaxed border ${
            isHarmonic
              ? 'bg-rose-950/25 border-rose-500/30 text-rose-100'
              : 'bg-slate-900/70 border-slate-800 text-slate-300'
          }`}
        >
          {isHarmonic ? (
            <p>
              <strong className="text-rose-300 font-semibold">Con s = 1.00 la suma explota:</strong>{' '}
              es la serie armónica (1 + 1/2 + 1/3 + 1/4…). Aunque los pasos se encogen, no lo hacen
              bastante rápido y el recorrido supera cualquier número.
            </p>
          ) : Math.abs(s - 2.0) < 0.03 ? (
            <p>
              <strong className="text-emerald-300 font-semibold">El caso clásico (s = 2.00):</strong>{' '}
              sumas 1 + 1/4 + 1/9 + 1/16… Euler demostró en 1735 que esta suma infinita se detiene
              exactamente en <span className="font-mono text-white">π²/6 ≈ 1.6449</span>.
            </p>
          ) : (
            <p>
              <strong className="text-sky-300 font-semibold">Paso a paso hacia la meta:</strong>{' '}
              con s = {s.toFixed(2)}, tras {stepsCount} pasos ya cubriste el{' '}
              <span className="font-mono text-white">{((partial / exact) * 100).toFixed(1)}%</span>{' '}
              del trayecto infinito total.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
