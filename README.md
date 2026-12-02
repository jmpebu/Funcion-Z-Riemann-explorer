# Explorador Visual: Función Zeta de Riemann

Aplicación web interactiva diseñada para entender de forma visual e intuitiva cómo funciona la **función Zeta ($\zeta$) de Riemann**, sin necesidad de conocimientos avanzados de cálculo ni matemáticas universitarias.

---

## Capítulos interactivos

La aplicación guía al usuario a través de cuatro etapas progresivas:

1. **01. Pasos que se encogen (Suma infinita básica)**  
   Visualiza la serie $\zeta(s) = \sum_{n=1}^{\infty} \frac{1}{n^s}$ como bloques acumulados sobre una recta numérica. Permite comprobar por qué con $s = 1$ la suma diverge al infinito mientras que con $s = 2$ converge exactamente a $\pi^2 / 6$.

2. **02. El baile de los giros (Números complejos en 2D)**  
   Explica las entradas complejas $s = \sigma + i t$ de forma visual: $\sigma$ controla cuánto se encoge cada flecha y $t$ controla cuánto gira respecto a la anterior, formando espirales punta con cola en el plano.

3. **03. La diana de los ceros (La Hipótesis de Riemann)**  
   Dos gráficos sincronizados en tiempo real mediante prolongación analítica (fórmula de Euler-Maclaurin):
   - **Entrada:** Mapa del plano $s$ donde puedes hacer clic o arrastrar directamente dentro de la franja crítica ($0 < \sigma < 1$).
   - **Salida:** La diana de $\zeta(s)$ centrada en $(0, 0)$, mostrando cómo la curva solo atraviesa el centro exacto en los ceros sobre la línea crítica $\sigma = 0.5$.

4. **04. La música de los números primos**  
   Muestra la fórmula explícita de Riemann en acción: al ir sumando hasta 37 pares de ceros no triviales sobre una curva suave promedio, la línea se transforma paso a paso en la escalera real de los números primos $\pi(x)$ hasta $x = 50$. Incluye reproducción opcional de un acorde armónico mediante Web Audio API proporcional a las alturas $t$ de los ceros activos.

---

## Tecnologías utilizadas

- **React 19** + **TypeScript**
- **Vite**
- **Tailwind CSS v4**
- **HTML5 Canvas** (renderizado HiDPI con `ResizeObserver`)
- **Web Audio API** (síntesis armónica en el capítulo 4)
- **Lucide React** (iconografía funcional)

---

## Instalación y uso local

Asegúrate de tener instalado **Node.js** (v18 o superior).

```bash
# 1. Clonar el repositorio
git clone <URL_DE_TU_REPOSITORIO>
cd <NOMBRE_DEL_REPOSITORIO>

# 2. Instalar dependencias
npm install

# 3. Iniciar el servidor de desarrollo
npm run dev
```

La aplicación quedará disponible en `http://localhost:3000`.

### Scripts disponibles

- `npm run dev` — Inicia el servidor local en el puerto 3000.
- `npm run build` — Compila la aplicación para producción en la carpeta `dist/`.
- `npm run preview` — Previsualiza localmente la compilación de producción.
- `npm run lint` — Verifica los tipos de TypeScript (`tsc --noEmit`).

---

## Estructura del proyecto

```text
├── index.html
├── metadata.json
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                              # Navegación principal y estructura por capítulos
    ├── index.css                            # Estilos globales con Tailwind CSS
    ├── main.tsx                             # Punto de entrada de React
    ├── hooks/
    │   └── useCanvasSize.ts                 # Hook responsivo HiDPI para Canvas
    ├── lib/
    │   └── riemannMath.ts                   # Motor matemático (Euler-Maclaurin, ceros y fórmula explícita)
    └── components/
        ├── ChapterShrinkingSteps.tsx        # Capítulo 1: Pasos que se encogen
        ├── ChapterComplexSpiral.tsx         # Capítulo 2: Espirales en 2D
        ├── ChapterCriticalTarget.tsx        # Capítulo 3: La diana de los ceros
        └── ChapterPrimeMusic.tsx            # Capítulo 4: La música de los primos
```

---

## Licencia

Este proyecto se distribuye bajo la licencia Apache-2.0 (o la que elijas añadir en tu repositorio de GitHub).
