import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { ChapterShrinkingSteps } from './components/ChapterShrinkingSteps';
import { ChapterComplexSpiral } from './components/ChapterComplexSpiral';
import { ChapterCriticalTarget } from './components/ChapterCriticalTarget';
import { ChapterPrimeMusic } from './components/ChapterPrimeMusic';

interface ChapterInfo {
  id: number;
  navLabel: string;
  kicker: string;
  title: string;
  description: string;
  formula: string;
}

const CHAPTERS: ChapterInfo[] = [
  {
    id: 0,
    navLabel: '01. Pasos',
    kicker: 'Capítulo 1 de 4 · La suma infinita básica',
    title: 'Sumar infinitos pasos... ¿puede dar un número finito?',
    description:
      'La función Zeta toma un número s y suma fracciones cada vez más pequeñas. El valor de s decide qué tan rápido se encogen los pasos: si se encogen rápido, te detienes en una meta exacta; si no, caminas hasta el infinito.',
    formula: 'ζ(s) = 1 + 1/2ˢ + 1/3ˢ + 1/4ˢ + …',
  },
  {
    id: 1,
    navLabel: '02. Giros 2D',
    kicker: 'Capítulo 2 de 4 · Números complejos sin miedo',
    title: 'No son números misteriosos: solo es caminar y girar',
    description:
      'Riemann usó entradas en dos dimensiones: s = σ + i·t. Aquí σ controla cuánto se encoge cada flecha y el nuevo ingrediente t controla cuánto gira respecto a la anterior, creando espirales en el plano.',
    formula: 's = σ (encoge) + i·t (gira)',
  },
  {
    id: 2,
    navLabel: '03. La Diana',
    kicker: 'Capítulo 3 de 4 · La Hipótesis de Riemann',
    title: 'La zona prohibida y el tiro al blanco de los ceros',
    description:
      'Cuando σ baja de 1, la suma original deja de encogerse lo suficiente, pero existe un puente matemático suave para continuar la función. Allí buscamos qué entradas s hacen que ζ(s) caiga exactamente en el centro (0, 0).',
    formula: 'Hipótesis: ζ(σ + i·t) = 0  ⇒  σ = 0.5',
  },
  {
    id: 3,
    navLabel: '04. Primos',
    kicker: 'Capítulo 4 de 4 · La música de los números primos',
    title: '¿Para qué sirve todo esto? Los ceros esculpen los primos',
    description:
      'Los números primos (2, 3, 5, 7, 11…) parecen surgir sin orden, pero cada cero de la diana anterior genera una onda. Al sumar esas ondas sobre una curva suave promedio, la línea se dobla hasta dibujar la escalera real de los primos.',
    formula: 'π(x) = Curva lisa + Ondas(ceros)',
  },
];

export default function App() {
  const [activeChapter, setActiveChapter] = useState(0);
  const current = CHAPTERS[activeChapter];

  const handleNext = () => {
    setActiveChapter((prev) => (prev + 1) % CHAPTERS.length);
  };

  const handlePrev = () => {
    setActiveChapter((prev) => Math.max(0, prev - 1));
  };

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 flex flex-col">
      {/* Top Bar: 3-zone contract */}
      <header className="border-b border-slate-800/80 bg-[#0b1120]/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveChapter(0);
            }}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Función Zeta de Riemann
          </a>

          <nav
            aria-label="Capítulos interactivos"
            className="hidden md:flex items-center gap-6"
          >
            {CHAPTERS.map((chap) => {
              const isActive = chap.id === activeChapter;
              return (
                <button
                  key={chap.id}
                  type="button"
                  onClick={() => setActiveChapter(chap.id)}
                  className={`py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-sky-400 text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {chap.navLabel}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeChapter < CHAPTERS.length - 1 ? (
              <>
                Siguiente paso
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                Volver al inicio
              </>
            )}
          </button>
        </div>

        {/* Mobile Chapter Selector */}
        <div className="md:hidden border-t border-slate-800/70 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {CHAPTERS.map((chap) => {
            const isActive = chap.id === activeChapter;
            return (
              <button
                key={chap.id}
                type="button"
                onClick={() => setActiveChapter(chap.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-sky-500/15 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {chap.navLabel}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-[1320px] w-full mx-auto px-5 sm:px-8 py-8 space-y-6">
        {/* Chapter Intro Header */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-800/80">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-medium text-sky-400">
              {current.kicker}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight [text-wrap:balance]">
              {current.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {current.description}
            </p>
          </div>

          <div className="shrink-0 bg-[#111a2e] border border-slate-800 rounded-lg px-4 py-2.5 font-mono text-sm text-amber-300 whitespace-nowrap self-start lg:self-end">
            {current.formula}
          </div>
        </section>

        {/* Active Interactive Simulation */}
        <section aria-label={current.title}>
          {activeChapter === 0 && <ChapterShrinkingSteps />}
          {activeChapter === 1 && <ChapterComplexSpiral />}
          {activeChapter === 2 && <ChapterCriticalTarget />}
          {activeChapter === 3 && <ChapterPrimeMusic />}
        </section>

        {/* Bottom Step Navigation */}
        <footer className="pt-4 flex items-center justify-between border-t border-slate-800/70">
          <div>
            {activeChapter > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[#111a2e] border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Anterior: {CHAPTERS[activeChapter - 1].navLabel}
              </button>
            )}
          </div>

          <div>
            {activeChapter < CHAPTERS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#111a2e] border border-sky-500/40 text-sky-300 hover:bg-sky-500/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                Siguiente: {CHAPTERS[activeChapter + 1].navLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveChapter(0)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#111a2e] border border-slate-700 text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Volver al Capítulo 1
              </button>
            )}
          </div>
        </footer>
      </main>
    </div>
  );
}
