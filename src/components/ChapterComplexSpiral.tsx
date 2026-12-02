import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useCanvasSize } from '../hooks/useCanvasSize';
import { cPowReal, zeta } from '../lib/riemannMath';

export function ChapterComplexSpiral() {
  const [sigma, setSigma] = useState(1.3);
  const [t, setT] = useState(8.0);
  const [arrowCount, setArrowCount] = useState(80);
  const [isPlaying, setIsPlaying] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { width, height, dpr } = useCanvasSize(stageRef);

  const exact = zeta(sigma, t);
  const distToOrigin = Math.hypot(exact.re, exact.im);
  const step2AngleDeg = ((t * Math.LN2 * 180) / Math.PI) % 360;

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;

    const tick = () => {
      setT((prev) => {
        const next = prev + 0.06;
        return next > 30 ? 0 : Number(next.toFixed(2));
      });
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

    // Compute tip-to-tail polygon points
    const pts: Array<{ re: number; im: number }> = [{ re: 0, im: 0 }];
    let cx = 0;
    let cy = 0;
    let minX = 0;
    let maxX = 1.2;
    let minY = -0.8;
    let maxY = 0.8;

    for (let n = 1; n <= arrowCount; n++) {
      const step = cPowReal(n, -sigma, -t);
      cx += step.re;
      cy += step.im;
      pts.push({ re: cx, im: cy });
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;
    }

    if (exact.re < minX) minX = exact.re;
    if (exact.re > maxX) maxX = exact.re;
    if (exact.im < minY) minY = exact.im;
    if (exact.im > maxY) maxY = exact.im;

    const spanX = Math.max(2.0, maxX - minX);
    const spanY = Math.max(1.8, maxY - minY);
    const scale = Math.min((width - 96) / spanX, (height - 96) / spanY);
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    const toPx = (re: number, im: number) => ({
      x: width / 2 + (re - midX) * scale,
      y: height / 2 - (im - midY) * scale,
    });

    // Subtle axes passing through (0,0)
    const origin = toPx(0, 0);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, origin.y);
    ctx.lineTo(width, origin.y);
    ctx.moveTo(origin.x, 0);
    ctx.lineTo(origin.x, height);
    ctx.stroke();

    // Draw tip-to-tail vectors
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = toPx(pts[i].re, pts[i].im);
      const p1 = toPx(pts[i + 1].re, pts[i + 1].im);
      const hue = (195 + i * 3.2) % 360;
      ctx.strokeStyle = `hsla(${hue}, 86%, 62%, 0.92)`;
      ctx.lineWidth = i === 0 ? 3 : Math.max(1.2, 2.4 - i * 0.015);

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      const len = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      if (i < 16 && len > 15) {
        const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
        ctx.fillStyle = `hsla(${hue}, 88%, 70%, 0.95)`;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p1.x - 8 * Math.cos(ang - 0.38), p1.y - 8 * Math.sin(ang - 0.38));
        ctx.lineTo(p1.x - 8 * Math.cos(ang + 0.38), p1.y - 8 * Math.sin(ang + 0.38));
        ctx.closePath();
        ctx.fill();
      }
    }

    // Origin marker
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Inicio (0, 0)', origin.x + 8, origin.y - 8);

    // Partial end marker
    const lastP = toPx(pts[pts.length - 1].re, pts[pts.length - 1].im);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(lastP.x, lastP.y, 4, 0, Math.PI * 2);
    ctx.fill();

    // Exact ζ(s) limit
    const exP = toPx(exact.re, exact.im);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(exP.x, exP.y, 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(exP.x, exP.y, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    const labelLeft = exP.x > width - 120;
    ctx.textAlign = labelLeft ? 'right' : 'left';
    ctx.fillText('ζ(s) exacto', exP.x + (labelLeft ? -14 : 14), exP.y + 4);
  }, [width, height, dpr, sigma, t, arrowCount, exact]);

  const sign = exact.im >= 0 ? '+' : '-';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_380px] gap-6 items-stretch">
      {/* Interactive Stage */}
      <div className="bg-[#111a2e] border border-slate-800 rounded-xl p-5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Cadena de flechas en el plano 2D
            </h3>
            <p className="text-xs text-slate-400">
              Cada nueva flecha 1/nˢ nace exactamente donde terminó la anterior
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs text-sky-300">
            s = {sigma.toFixed(2)} + {t.toFixed(2)}i
          </span>
        </div>

        <div ref={stageRef} className="relative flex-1 min-h-[400px] mt-4 rounded-lg bg-[#080e1c] border border-slate-800/80 overflow-hidden">
          <canvas ref={canvasRef} className="block w-full h-full" />
        </div>

        <div className="flex flex-wrap items-center gap-5 pt-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white" />
            Inicio en (0, 0)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
            Flechas 1/nˢ
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            Centro límite ζ(s)
          </span>
        </div>
      </div>

      {/* Control & Concept Deck */}
      <aside className="bg-[#111a2e] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-6">
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <label htmlFor="c2-sigma-slider" className="font-medium text-slate-200">
                Encogimiento (σ, parte real)
              </label>
              <span className="font-mono tabular-nums text-sky-400 font-semibold">
                {sigma.toFixed(2)}
              </span>
            </div>
            <input
              id="c2-sigma-slider"
              type="range"
              min="1.05"
              max="2.50"
              step="0.02"
              value={sigma}
              onChange={(e) => setSigma(parseFloat(e.target.value))}
              className="w-full"
            />
            <p className="text-xs text-slate-400 mt-1">
              Valores más bajos hacen la espiral más grande y abierta.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-800/80">
            <div className="flex items-center justify-between text-sm mb-2">
              <label htmlFor="c2-t-slider" className="font-medium text-slate-200">
                Fuerza de giro (t, parte imaginaria)
              </label>
              <span className="font-mono tabular-nums text-sky-400 font-semibold">
                {t.toFixed(2)}
              </span>
            </div>
            <input
              id="c2-t-slider"
              type="range"
              min="0.00"
              max="30.00"
              step="0.05"
              value={t}
              onChange={(e) => {
                setIsPlaying(false);
                setT(parseFloat(e.target.value));
              }}
              className="w-full"
            />

            <div className="flex flex-wrap gap-2 mt-3">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pausar giro' : 'Animar giro (t)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSigma(1.3);
                  setT(0);
                }}
                className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                t = 0 (Recto)
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSigma(1.15);
                  setT(14.13);
                }}
                className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                t = 14.13
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/80">
            <div className="flex items-center justify-between text-sm mb-2">
              <label htmlFor="c2-n-slider" className="font-medium text-slate-200">
                Cantidad de flechas (N)
              </label>
              <span className="font-mono tabular-nums text-sky-400 font-semibold">
                {arrowCount}
              </span>
            </div>
            <input
              id="c2-n-slider"
              type="range"
              min="1"
              max="150"
              step="1"
              value={arrowCount}
              onChange={(e) => setArrowCount(parseInt(e.target.value, 10))}
              className="w-full"
            />
          </div>

          {/* Numeric Readout */}
          <div className="pt-4 border-t border-slate-800/80 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Centro final ζ(s)</span>
              <span className="font-mono tabular-nums text-emerald-300 font-semibold">
                {exact.re.toFixed(3)} {sign} {Math.abs(exact.im).toFixed(3)}i
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Distancia al origen</span>
              <span className="font-mono tabular-nums text-amber-300 font-semibold">
                {distToOrigin.toFixed(3)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSigma(1.3);
                  setT(8.0);
                  setArrowCount(80);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restablecer valores
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-lg p-4 text-sm leading-relaxed bg-slate-900/70 border border-slate-800 text-slate-300">
          {t < 0.1 ? (
            <p>
              <strong className="text-sky-300 font-semibold">Sin giro (t = 0):</strong> todas las
              flechas apuntan recto a la derecha, igual que los bloques del Paso 1.
            </p>
          ) : (
            <p>
              <strong className="text-sky-300 font-semibold">Giro en acción:</strong> con t ={' '}
              {t.toFixed(2)}, la segunda flecha gira{' '}
              <span className="font-mono text-white">{step2AngleDeg.toFixed(0)}°</span> respecto a
              la primera, creando remolinos que pueden acercarse mucho al centro (0, 0).
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
