export type Point2D = {
  x: number;
  y: number;
};

/**
 * Matriz de homografia 3x3 en row-major (9 numeros, con h[8] = 1).
 */
export type HomographyMatrix = readonly [
  number, number, number,
  number, number, number,
  number, number, number,
];

/**
 * Resuelve un sistema lineal Ax = b de tamano N con eliminacion gaussiana y pivoteo parcial.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r += 1) {
      const val = Math.abs(M[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivot = r;
      }
    }
    if (maxAbs < 1e-12) return null;

    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }

    const diag = M[col][col];
    for (let r = col + 1; r < n; r += 1) {
      const factor = M[r][col] / diag;
      if (factor === 0) continue;
      for (let c = col; c <= n; c += 1) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r -= 1) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c += 1) {
      sum -= M[r][c] * x[c];
    }
    x[r] = sum / M[r][r];
  }
  return x;
}

/**
 * Calcula la homografia exacta que mapea el cuadrado unitario (u, v) in [0,1]x[0,1]
 * al cuadrilatero en perspectiva quad = [TL, TR, BR, BL]:
 *   (0, 0) -> quad[0] (TL: borde izquierdo, origen de cinta / primer plano)
 *   (1, 0) -> quad[1] (TR: borde derecho, origen de cinta / primer plano)
 *   (1, 1) -> quad[2] (BR: borde derecho, linea de ataque junto al puente)
 *   (0, 1) -> quad[3] (BL: borde izquierdo, linea de ataque junto al puente)
 */
export function computeHomographyFromUnitSquare(
  quad: readonly [Point2D, Point2D, Point2D, Point2D],
): HomographyMatrix | null {
  const src: readonly [number, number][] = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];

  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i += 1) {
    const [u, v] = src[i];
    const { x, y } = quad[i];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]);
    b.push(x);
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y]);
    b.push(y);
  }

  const sol = solveLinearSystem(A, b);
  if (!sol) return null;
  return [sol[0], sol[1], sol[2], sol[3], sol[4], sol[5], sol[6], sol[7], 1];
}

/**
 * Proyecta un punto normalizado (u, v) mediante la homografia H.
 * Devuelve tambien `scale = 1 / w`, proporcional a la escala visual en perspectiva.
 */
export function projectPoint(
  H: HomographyMatrix,
  u: number,
  v: number,
): { x: number; y: number; scale: number } {
  const w = H[6] * u + H[7] * v + H[8];
  const safeW = Math.abs(w) < 1e-6 ? 1e-6 : w;
  return {
    x: (H[0] * u + H[1] * v + H[2]) / safeW,
    y: (H[3] * u + H[4] * v + H[5]) / safeW,
    scale: 1 / safeW,
  };
}

/**
 * Convierte un progreso lineal de tiempo `t` (0 = lejano, 1 = linea de ataque)
 * a una coordenada en perspectiva con ligera aceleracion optica natural.
 */
export function perspectiveDepthEase(t: number, power = 1.0): number {
  const clamped = Math.max(0, Math.min(1, t));
  if (power === 1) return clamped;
  return Math.pow(clamped, power);
}
