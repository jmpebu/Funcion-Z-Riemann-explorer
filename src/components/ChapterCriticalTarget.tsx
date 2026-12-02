import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Pause, Play, RotateCcw, Target, AlertCircle, Compass } from 'lucide-react';
import { useCanvasSize } from '../hooks/useCanvasSize';
import { ZETA_ZEROS, zeta } from '../lib/riemannMath';

export function ChapterCriticalTarget() {
  const [sigma, setSigma] = useState(0.5);
  const [t, setT] = useState(14.1347);
  const [isPlaying, setIsPlaying] = useState(false);

  const inWrapRef = useRef<HTMLDivElement>(null);
  const inCanvasRef = useRef<HTMLCanvasElement>(null);
  const inSize = useCanvasSize(inWrapRef);

  const outWrapRef = useRef<HTMLDivElement>(null);
  const outCanvasRef = useRef<HTMLCanvasElement>(null);
  const outSize = useCanvasSize(outWrapRef);

  const isDraggingRef = useRef(false);

  const z = zeta(sigma, t);
  const dist = z.isPole ? Infinity : Math.hypot(z.re, z.im);
  const isHit = !z.isPole && dist < 0.08;
  const onCriticalLine = Math.abs(sigma - 0.5) < 0.008;

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;

    const tick = () => {
      setT((prev) => {
        const next = prev + 0.045;
        return next > 34 ? 0 : Number(next.toFixed(2));
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Draw Left Canvas: Input s-plane
  useEffect(() => {
    const canvas = inCanvasRef.current;
    if (!canvas) return;
    const { width, height, dpr } = inSize;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const pad = { l: 46, r: 22, t: 22, b: 36 };
    const pw = width - pad.l - pad.r;
    const ph = height - pad.t - pad.b;

    const minSig = -0.15;
    const maxSig = 1.15;
    const minT = 0;
    const maxT = 35;

    const toX = (s: number) => pad.l + ((s - minSig) / (maxSig - minSig)) * pw;
    const toY = (tv: number) => pad.t + ph - ((tv - minT) / (maxT - minT)) * ph;

    // Critical Strip (0 < sigma < 1)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.fillRect(toX(0), pad.t, toX(1) - toX(0), ph);

    // Strip borders sigma = 0 and sigma = 1
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.2;
    [0, 1].forEach((sLine) => {
      ctx.beginPath();
      ctx.moveTo(toX(sLine), pad.t);
      ctx.lineTo(toX(sLine), pad.t + ph);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Horizontal grid
    [0, 10, 20, 30].forEach((tTick) => {
      const yy = toY(tTick);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.l, yy);
      ctx.lineTo(width - pad.r, yy);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`t=${tTick}`, pad.l - 7, yy + 4);
    });

    // Critical line sigma = 0.5
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(toX(0.5), pad.t);
    ctx.lineTo(toX(0.5), pad.t + ph);
    ctx.stroke();

    // Axis ticks bottom
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    [0, 0.5, 1].forEach((sTick) => {
      ctx.fillText(`σ=${sTick}`, toX(sTick), height - 12);
    });

    // Pole at s = 1
    const poleX = toX(1);
    const poleY = toY(0);
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(poleX, poleY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Polo s=1 (∞)', poleX - 9, poleY - 6);

    // First 5 known zeros on critical line
    ZETA_ZEROS.slice(0, 5).forEach((tz, idx) => {
      const zx = toX(0.5);
      const zy = toY(tz);
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(zx, zy, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#a7f3d0';
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`#${idx + 1} (${tz.toFixed(1)})`, zx + 9, zy + 3.5);
    });

    // Current crosshair cursor
    const curX = toX(sigma);
    const curY = toY(t);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(curX, pad.t);
    ctx.lineTo(curX, pad.t + ph);
    ctx.moveTo(pad.l, curY);
    ctx.lineTo(width - pad.r, curY);
    ctx.stroke();

    ctx.fillStyle = isHit ? '#10b981' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(curX, curY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [inSize, sigma, t, isHit]);

  // Draw Right Canvas: Output Target ζ(s)
  useEffect(() => {
    const canvas = outCanvasRef.current;
    if (!canvas) return;
    const { width, height, dpr } = outSize;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const viewRange = 3.2;
    const scale = Math.min(width, height) / (2 * viewRange);
    const toPx = (re: number, im: number) => ({
      x: width / 2 + re * scale,
      y: height / 2 - im * scale,
    });

    const cx = width / 2;
    const cy = height / 2;

    // Target concentric rings around (0,0)
    [0.5, 1.0, 2.0, 3.0].forEach((r, idx) => {
      ctx.strokeStyle = idx === 0 && isHit ? 'rgba(16, 185, 129, 0.75)' : 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = idx === 0 && isHit ? 2.2 : 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r * scale, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Axes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(width, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, height);
    ctx.stroke();

    // Bullseye (0, 0)
    if (isHit) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isHit ? '#10b981' : '#fb7185';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isHit ? '#a7f3d0' : '#cbd5e1';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('DIANA (0, 0)', cx + 10, cy - 8);

    // Recent trajectory as tau walks up to t
    const tStart = Math.max(0.25, t - 12);
    const steps = 160;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= steps; i++) {
      const tau = tStart + ((t - tStart) * i) / steps;
      const zTau = zeta(sigma, tau);
      if (zTau.isPole || Math.hypot(zTau.re, zTau.im) > 8) {
        started = false;
        continue;
      }
      const p = toPx(zTau.re, zTau.im);
      if (!started) {
        ctx.moveTo(p.x, p.y);
        started = true;
      } else {
        ctx.lineTo(p.x, p.y);
      }
    }
    ctx.strokeStyle = onCriticalLine ? 'rgba(245, 158, 11, 0.92)' : 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Current output dot
    if (!z.isPole) {
      const pNow = toPx(z.re, z.im);
      const clampedX = Math.max(14, Math.min(width - 14, pNow.x));
      const clampedY = Math.max(14, Math.min(height - 14, pNow.y));

      ctx.fillStyle = isHit ? '#10b981' : '#ffffff';
      ctx.beginPath();
      ctx.arc(clampedX, clampedY, isHit ? 8 : 6, 0, Math.PI * 2);
      ctx.fill();

      if (isHit) {
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(clampedX, clampedY, 15, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }, [outSize, sigma, t, z, isHit, onCriticalLine]);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const canvas = inCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const pad = { l: 46, r: 22, t: 22, b: 36 };
    const pw = rect.width - pad.l - pad.r;
    const ph = rect.height - pad.t - pad.b;

    let nextSig = -0.15 + ((x - pad.l) / pw) * 1.3;
    let nextT = 35 - ((y - pad.t) / ph) * 35;

    nextSig = Math.max(-0.1, Math.min(1.1, nextSig));
    nextT = Math.max(0, Math.min(34, nextT));

    // Gentle magnetic snap to critical line sigma = 0.5
    if (Math.abs(nextSig - 0.5) < 0.018) nextSig = 0.5;

    setIsPlaying(false);
    setSigma(Number(nextSig.toFixed(3)));
    setT(Number(nextT.toFixed(2)));
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const sign = z.im >= 0 ? '+' : '-';

  return (
    <div className="space-y-6">
      {/* Control Strip */}
      <div className="bg-[#111a2e] border border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-400 mr-1">
              Saltar a un cero conocido:
            </span>
            {[
              { label: '1º Cero (14.13)', val: 14.1347 },
              { label: '2º Cero (21.02)', val: 21.022 },
              { label: '3º Cero (25.01)', val: 25.0109 },
              { label: '4º Cero (30.42)', val: 30.4249 },
            ].map((item) => (
              <button
                key={item.val}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSigma(0.5);
                  setT(item.val);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  onCriticalLine && Math.abs(t - item.val) < 0.05
                    ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!isPlaying) setSigma(0.5);
                setIsPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pausar recorrido' : 'Recorrer línea σ = 0.5'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setSigma(0.5);
                setT(14.1347);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-800/80">
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <label htmlFor="c3-sigma-slider" className="font-medium text-slate-200">
                Posición horizontal (σ) — Prueba moverte fuera de 0.500
              </label>
              <span className="font-mono tabular-nums text-amber-300 font-semibold">
                {sigma.toFixed(3)}
              </span>
            </div>
            <input
              id="c3-sigma-slider"
              type="range"
              min="-0.10"
              max="1.10"
              step="0.005"
              value={sigma}
              onChange={(e) => {
                setIsPlaying(false);
                setSigma(parseFloat(e.target.value));
              }}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <label htmlFor="c3-t-slider" className="font-medium text-slate-200">
                Altura vertical (t)
              </label>
              <span className="font-mono tabular-nums text-sky-400 font-semibold">
                {t.toFixed(2)}
              </span>
            </div>
            <input
              id="c3-t-slider"
              type="range"
              min="0.00"
              max="34.00"
              step="0.01"
              value={t}
              onChange={(e) => {
                setIsPlaying(false);
                setT(parseFloat(e.target.value));
              }}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* Synchronized Dual Canvases */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left: Input Map */}
        <div className="bg-[#111a2e] border border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                Entrada: Mapa del plano s
              </h3>
              <p className="text-xs text-slate-400">
                Haz clic o arrastra sobre la franja para elegir s = σ + i·t
              </p>
            </div>
            <span className="text-xs font-mono text-amber-300">Línea dorada: σ = 0.5</span>
          </div>

          <div
            ref={inWrapRef}
            className="relative flex-1 min-h-[360px] mt-4 rounded-lg bg-[#080e1c] border border-slate-800/80 overflow-hidden cursor-crosshair"
          >
            <canvas
              ref={inCanvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="block w-full h-full touch-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              Línea crítica (σ = 0.5)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              Ceros conocidos
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
              Polo en s = 1
            </span>
          </div>
        </div>

        {/* Right: Output Target */}
        <div className="bg-[#111a2e] border border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                Salida: La diana de ζ(s)
              </h3>
              <p className="text-xs text-slate-400">
                Un punto es un «cero» cuando la curva pasa justo por (0, 0)
              </p>
            </div>
            <div className="text-xs font-semibold">
              {z.isPole ? (
                <span className="inline-flex items-center gap-1.5 text-rose-300">
                  <AlertCircle className="w-3.5 h-3.5" />
                  POLO (INFINITO)
                </span>
              ) : isHit ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <Target className="w-3.5 h-3.5" />
                  DIANA ALCANZADA
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Compass className="w-3.5 h-3.5" />
                  FUERA DE DIANA
                </span>
              )}
            </div>
          </div>

          <div
            ref={outWrapRef}
            className="relative flex-1 min-h-[360px] mt-4 rounded-lg bg-[#080e1c] border border-slate-800/80 overflow-hidden"
          >
            <canvas ref={outCanvasRef} className="block w-full h-full" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 text-xs">
            <span className="text-slate-400">
              Valor ζ(s):{' '}
              <strong className="font-mono tabular-nums text-sky-300 font-semibold">
                {z.isPole ? '∞' : `${z.re.toFixed(3)} ${sign} ${Math.abs(z.im).toFixed(3)}i`}
              </strong>
            </span>
            <span className="text-slate-400">
              Distancia al centro (0, 0):{' '}
              <strong
                className={`font-mono tabular-nums font-semibold ${
                  isHit ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {z.isPole ? '∞' : dist.toFixed(4)}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Insight Callout */}
      <div
        className={`rounded-xl p-4 text-sm leading-relaxed border ${
          isHit
            ? 'bg-emerald-950/25 border-emerald-500/35 text-emerald-100'
            : 'bg-[#111a2e] border-slate-800 text-slate-300'
        }`}
      >
        <strong className={isHit ? 'text-emerald-300 font-semibold' : 'text-amber-300 font-semibold'}>
          Experimento clave de la Hipótesis de Riemann:
        </strong>{' '}
        Pulsa en <em>«1º Cero (14.13)»</em> y luego mueve despacio el deslizador <strong>σ</strong>{' '}
        hacia <span className="font-mono text-white">0.60</span> o{' '}
        <span className="font-mono text-white">0.40</span>. Verás que el lazo entero se desplaza y{' '}
        <strong>falla la diana</strong>. La famosa Hipótesis de Riemann afirma que todos los ceros
        no triviales viven sobre la línea dorada <span className="font-mono text-white">σ = 0.5</span>.
      </div>
    </div>
  );
}
