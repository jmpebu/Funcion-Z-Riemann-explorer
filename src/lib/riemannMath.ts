export interface Complex {
  re: number;
  im: number;
}

export interface ZetaResult extends Complex {
  isPole: boolean;
}

// First 37 non-trivial zeros on the critical line (sigma = 0.5, imaginary part t)
export const ZETA_ZEROS: number[] = [
  14.13472514, 21.02203964, 25.01085758, 30.42487613, 32.93506159,
  37.58617816, 40.91871901, 43.32707328, 48.00515088, 49.77383248,
  52.97032148, 56.4462477, 59.347044, 60.83177852, 65.11254405,
  67.07981053, 69.54640171, 72.06715767, 75.7046907, 77.14484007,
  79.33737502, 82.91038085, 84.73549298, 87.42527461, 88.80911121,
  92.49189927, 94.65134404, 95.87063423, 98.83119422, 101.317851,
  103.725538, 105.4466231, 107.1686112, 111.0295355, 111.8746592,
  114.3202209, 116.2266803,
];

export const PRIMES_UP_TO_50: number[] = [
  2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47,
];

export function cMul(a: Complex, b: Complex): Complex {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

export function cDiv(a: Complex, b: Complex): Complex {
  const den = b.re * b.re + b.im * b.im;
  return {
    re: (a.re * b.re + a.im * b.im) / den,
    im: (a.im * b.re - a.re * b.im) / den,
  };
}

export function cPowReal(base: number, sigma: number, t: number): Complex {
  const lnB = Math.log(base);
  const mag = Math.pow(base, sigma);
  const ang = t * lnB;
  return {
    re: mag * Math.cos(ang),
    im: mag * Math.sin(ang),
  };
}

const EM_COEFFS: number[] = [
  1 / 12,
  -1 / 720,
  1 / 30240,
  -1 / 1209600,
  1 / 47900160,
];

/**
 * Evaluates Riemann Zeta ζ(σ + i·t) accurately across the complex plane
 * using Euler-Maclaurin summation.
 */
export function zeta(sigma: number, t: number): ZetaResult {
  const dsRe = sigma - 1;
  const dsIm = t;
  if (dsRe * dsRe + dsIm * dsIm < 1e-8) {
    return { re: Infinity, im: 0, isPole: true };
  }

  const N = 35;
  let sumRe = 0;
  let sumIm = 0;

  for (let n = 1; n < N; n++) {
    const term = cPowReal(n, -sigma, -t);
    sumRe += term.re;
    sumIm += term.im;
  }

  const n1s = cPowReal(N, 1 - sigma, -t);
  const q = cDiv(n1s, { re: dsRe, im: dsIm });
  sumRe += q.re;
  sumIm += q.im;

  const nms = cPowReal(N, -sigma, -t);
  sumRe += 0.5 * nms.re;
  sumIm += 0.5 * nms.im;

  let prod: Complex = { re: sigma, im: t };
  for (let k = 1; k <= EM_COEFFS.length; k++) {
    if (k > 1) {
      const f1: Complex = { re: sigma + (2 * k - 3), im: t };
      const f2: Complex = { re: sigma + (2 * k - 2), im: t };
      prod = cMul(cMul(prod, f1), f2);
    }
    const nExp = cPowReal(N, -(sigma + 2 * k - 1), -t);
    const term = cMul(prod, nExp);
    const c = EM_COEFFS[k - 1];
    sumRe += c * term.re;
    sumIm += c * term.im;
  }

  return { re: sumRe, im: sumIm, isPole: false };
}

const EULER_GAMMA = 0.5772156649015329;

function liReal(y: number): number {
  if (y <= 1) return -Infinity;
  const u = Math.log(y);
  let sum = EULER_GAMMA + Math.log(u);
  let term = u;
  for (let n = 1; n <= 35; n++) {
    sum += term / n;
    term *= u / (n + 1);
  }
  return sum;
}

function reEiComplex(reW: number, imW: number): number {
  const r2 = reW * reW + imW * imW;
  const r = Math.sqrt(r2);
  if (r < 12) {
    let sum = EULER_GAMMA + Math.log(r);
    let pRe = reW;
    let pIm = imW;
    let fact = 1;
    for (let n = 1; n <= 50; n++) {
      sum += pRe / (n * fact);
      const nextRe = pRe * reW - pIm * imW;
      const nextIm = pRe * imW + pIm * reW;
      pRe = nextRe;
      pIm = nextIm;
      fact *= n + 1;
    }
    return sum;
  } else {
    const expRe = Math.exp(reW);
    const ew: Complex = { re: expRe * Math.cos(imW), im: expRe * Math.sin(imW) };
    const w: Complex = { re: reW, im: imW };
    const base = cDiv(ew, w);

    let sRe = 1;
    let sIm = 0;
    let tRe = 1;
    let tIm = 0;
    for (let m = 1; m <= 9; m++) {
      const next = cDiv({ re: tRe * m, im: tIm * m }, w);
      tRe = next.re;
      tIm = next.im;
      sRe += tRe;
      sIm += tIm;
    }
    return base.re * sRe - base.im * sIm;
  }
}

function trivialZeroIntegral(y: number): number {
  if (y <= 1.05) return 2;
  const a = Math.log(y);
  const steps = 24;
  let sum = 0;
  const du = 1 / steps;
  for (let i = 0; i < steps; i++) {
    const u = (i + 0.5) * du;
    const s = a / u;
    const den = (Math.exp(2 * s) - 1) * s;
    const jac = a / (u * u);
    if (den > 1e-12 && Number.isFinite(den)) {
      sum += (jac / den) * du;
    }
  }
  return sum;
}

const ZETA_INTS: number[] = [];
for (let k = 2; k <= 40; k++) {
  ZETA_INTS[k] = zeta(k, 0).re;
}

export function riemannR(x: number): number {
  if (x <= 1) return 0;
  const lnx = Math.log(x);
  let sum = 1;
  let term = lnx;
  for (let k = 1; k <= 36; k++) {
    sum += term / (k * ZETA_INTS[k + 1]);
    term *= lnx / (k + 1);
  }
  return sum;
}

function bigPiApprox(y: number, K: number): number {
  if (y <= 1.1) return 0;
  const lny = Math.log(y);
  let val = liReal(y) - Math.LN2 + trivialZeroIntegral(y);
  for (let k = 0; k < K; k++) {
    const tk = ZETA_ZEROS[k];
    val -= 2 * reEiComplex(0.5 * lny, tk * lny);
  }
  return val;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Reconstructs the prime counting staircase π(x) using K pairs of Riemann zeros.
 */
export function piFromZeros(x: number, K: number): number {
  if (K === 0) return riemannR(x);
  let res = bigPiApprox(x, K);
  const mobiusTerms = [
    { m: 2, mu: -1 },
    { m: 3, mu: -1 },
    { m: 5, mu: -1 },
    { m: 6, mu: 1 },
  ];
  for (const item of mobiusTerms) {
    const y = Math.pow(x, 1 / item.m);
    if (y > 1.55) {
      const w = smoothstep(1.55, 1.85, y);
      res += (item.mu / item.m) * w * bigPiApprox(y, K);
    }
  }
  return res;
}
