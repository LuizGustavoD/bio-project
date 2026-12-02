// Corpo humano procedural: campo de distância (SDF) + marching cubes
import { edgeTable, triTable } from 'three/examples/jsm/objects/MarchingCubes.js';

// ---------- primitivas ----------
function sdEllipsoid(px, py, pz, rx, ry, rz) {
  const k0 = Math.sqrt((px / rx) ** 2 + (py / ry) ** 2 + (pz / rz) ** 2);
  const k1 = Math.sqrt((px / (rx * rx)) ** 2 + (py / (ry * ry)) ** 2 + (pz / (rz * rz)) ** 2);
  return k1 === 0 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}
function sdRoundCone(px, py, pz, a, b, r1, r2) {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
  const l2 = bax * bax + bay * bay + baz * baz;
  const rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = px - a[0], pay = py - a[1], paz = pz - a[2];
  const y = pax * bax + pay * bay + paz * baz, z = y - l2;
  const xx = pax * l2 - bax * y, xy = pay * l2 - bay * y, xz = paz * l2 - baz * y;
  const x2 = xx * xx + xy * xy + xz * xz, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

// construtores
const E = (c, r, k = 0.025, op = 'u') => ({
  op, k, f: (x, y, z) => sdEllipsoid(x - c[0], y - c[1], z - c[2], r[0], r[1], r[2]),
  bb: [c[0] - r[0], c[1] - r[1], c[2] - r[2], c[0] + r[0], c[1] + r[1], c[2] + r[2]],
});
const C = (a, b, r1, r2, k = 0.025, op = 'u') => {
  const m = Math.max(r1, r2);
  return {
    op, k, f: (x, y, z) => sdRoundCone(x, y, z, a, b, r1, r2),
    bb: [Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.min(a[2], b[2]) - m,
      Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m, Math.max(a[2], b[2]) + m],
  };
};
const mir = (p) => [-p[0], p[1], p[2]];

// ---------- definição anatômica (metros; y para cima; z anterior; +x = lado esquerdo do sujeito) ----------
export function bodyPrimitives() {
  const P = [];
  const both = (fn) => { P.push(fn((v) => v)); P.push(fn(mir)); };

  // Cabeça
  P.push(E([0, 1.66, -0.014], [0.077, 0.092, 0.097], 0.03));
  P.push(E([0, 1.615, 0.01], [0.064, 0.079, 0.082], 0.03));
  P.push(C([0, 1.595, -0.005], [0, 1.55, 0.045], 0.052, 0.024, 0.03));
  P.push(E([0, 1.536, 0.06], [0.025, 0.019, 0.02], 0.015));
  both((m) => E(m([0.042, 1.618, 0.05]), [0.02, 0.014, 0.016], 0.03));
  P.push(E([0, 1.652, 0.07], [0.056, 0.013, 0.02], 0.02));
  P.push(C([0, 1.642, 0.084], [0, 1.606, 0.101], 0.0065, 0.0085, 0.01));
  P.push(E([0, 1.603, 0.1], [0.0105, 0.0095, 0.01], 0.006));
  both((m) => E(m([0.0115, 1.6, 0.092]), [0.0085, 0.0075, 0.0085], 0.006));
  
  P.push(E([0, 1.576, 0.08], [0.02, 0.005, 0.009], 0.01));
  P.push(E([0, 1.566, 0.077], [0.018, 0.005, 0.009], 0.01));
  both((m) => E(m([0.076, 1.616, -0.008]), [0.011, 0.03, 0.019], 0.01));
  both((m) => E(m([0.031, 1.632, 0.085]), [0.0155, 0.0115, 0.011], 0.01, 's'));
  both((m) => E(m([0.031, 1.6412, 0.0772]), [0.0165, 0.0062, 0.0085], 0.004));
  both((m) => E(m([0.031, 1.6235, 0.0762]), [0.015, 0.0034, 0.0072], 0.004));

  // Pescoço
  P.push(C([0, 1.4, -0.014], [0, 1.575, -0.012], 0.058, 0.05, 0.03));
  both((m) => C(m([0.036, 1.556, -0.022]), m([0.017, 1.44, 0.034]), 0.015, 0.016, 0.02));

  // Tronco
  P.push(E([0, 1.29, -0.006], [0.148, 0.165, 0.097], 0.04));
  P.push(C([-0.14, 1.425, -0.024], [0.14, 1.425, -0.024], 0.046, 0.046, 0.05));
  both((m) => C(m([0.0, 1.462, -0.04]), m([0.13, 1.428, -0.035]), 0.042, 0.032, 0.04));
  both((m) => E(m([0.066, 1.315, 0.058]), [0.07, 0.05, 0.032], 0.035));
  both((m) => E(m([0.108, 1.25, -0.032]), [0.05, 0.12, 0.068], 0.04));
  P.push(E([0, 1.11, 0.006], [0.118, 0.15, 0.088], 0.05));
  P.push(E([0, 1.13, 0.05], [0.07, 0.13, 0.042], 0.04));
  P.push(E([0, 0.965, -0.006], [0.138, 0.095, 0.097], 0.05));
  both((m) => E(m([0.066, 0.9, -0.052]), [0.074, 0.088, 0.062], 0.04));

  // Membros superiores (posição anatômica, palmas para a frente)
  both((m) => E(m([0.184, 1.384, -0.016]), [0.054, 0.075, 0.058], 0.035));
  both((m) => C(m([0.185, 1.39, -0.02]), m([0.224, 1.1, -0.022]), 0.046, 0.035, 0.03));
  both((m) => E(m([0.204, 1.24, 0.008]), [0.033, 0.08, 0.034], 0.025));
  both((m) => E(m([0.205, 1.26, -0.046]), [0.034, 0.09, 0.031], 0.025));
  both((m) => C(m([0.227, 1.09, -0.016]), m([0.261, 0.846, 0.0]), 0.039, 0.023, 0.02));
  both((m) => E(m([0.236, 1.02, -0.006]), [0.041, 0.075, 0.035], 0.025));
  // mão
  both((m) => C(m([0.262, 0.838, 0.002]), m([0.27, 0.77, 0.006]), 0.025, 0.027, 0.012));
  both((m) => E(m([0.27, 0.79, 0.004]), [0.036, 0.048, 0.013], 0.015));
  const fingers = [ // dx, comprimento, raio
    [-0.025, 0.058, 0.0074], [-0.009, 0.074, 0.008], [0.008, 0.081, 0.0083], [0.025, 0.073, 0.008]];
  for (const [dx, len, r] of fingers) {
    both((m) => C(m([0.27 + dx * 0.98, 0.748, 0.005]), m([0.27 + dx * 1.12, 0.748 - len, 0.013]), r, r * 0.86, 0.007));
  }
  both((m) => C(m([0.293, 0.795, 0.012]), m([0.316, 0.742, 0.03]), 0.012, 0.0095, 0.01));
  both((m) => C(m([0.316, 0.742, 0.03]), m([0.321, 0.708, 0.04]), 0.0092, 0.0078, 0.006));

  // Membros inferiores
  both((m) => C(m([0.09, 0.9, 0.0]), m([0.1, 0.5, 0.004]), 0.086, 0.05, 0.05));
  both((m) => E(m([0.096, 0.72, 0.038]), [0.058, 0.15, 0.048], 0.035));
  both((m) => E(m([0.07, 0.78, 0.0]), [0.04, 0.1, 0.048], 0.03));
  both((m) => E(m([0.1, 0.72, -0.04]), [0.054, 0.14, 0.05], 0.035));
  both((m) => E(m([0.099, 0.5, 0.026]), [0.028, 0.03, 0.02], 0.03));
  both((m) => C(m([0.098, 0.49, 0.004]), m([0.1, 0.085, -0.012]), 0.047, 0.029, 0.03));
  both((m) => E(m([0.102, 0.37, -0.034]), [0.045, 0.1, 0.042], 0.035));
  both((m) => E(m([0.1, 0.08, -0.012]), [0.033, 0.025, 0.029], 0.02));
  both((m) => E(m([0.102, 0.036, -0.036]), [0.032, 0.036, 0.038], 0.02));
  both((m) => E(m([0.108, 0.03, 0.045]), [0.043, 0.03, 0.095], 0.03));
  both((m) => E(m([0.114, 0.018, 0.13]), [0.044, 0.017, 0.032], 0.02));
  // separação entre as coxas
  P.push(E([0, 0.6, 0.0], [0.022, 0.255, 0.14], 0.03, 's'));
  return P;
}

// ---------- geração do campo e malha ----------
const sminp = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smaxp = (a, b, k) => -sminp(-a, -b, k);

export function polygonize(prims, h, bounds, opts = {}) {
  const [x0, y0, z0, x1, y1, z1] = bounds;
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1;
  const N = nx * ny * nz;
  const field = new Float32Array(N).fill(1);
  for (const p of prims) {
    const pad = p.k + 2 * h;
    const i0 = Math.max(0, Math.floor((p.bb[0] - pad - x0) / h)), i1 = Math.min(nx - 1, Math.ceil((p.bb[3] + pad - x0) / h));
    const j0 = Math.max(0, Math.floor((p.bb[1] - pad - y0) / h)), j1 = Math.min(ny - 1, Math.ceil((p.bb[4] + pad - y0) / h));
    const k0 = Math.max(0, Math.floor((p.bb[2] - pad - z0) / h)), k1 = Math.min(nz - 1, Math.ceil((p.bb[5] + pad - z0) / h));
    for (let k = k0; k <= k1; k++) {
      const z = z0 + k * h;
      for (let j = j0; j <= j1; j++) {
        const y = y0 + j * h;
        let idx = (k * ny + j) * nx + i0;
        for (let i = i0; i <= i1; i++, idx++) {
          const d = p.f(x0 + i * h, y, z);
          field[idx] = p.op === 's' ? smaxp(field[idx], -d, p.k) : sminp(field[idx], d, p.k);
        }
      }
    }
  }
  if (opts.post) {
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const idx = (k * ny + j) * nx + i;
      field[idx] = opts.post(field[idx], x0 + i * h, y0 + j * h, z0 + k * h);
    }
  }
  // marching cubes com vértices compartilhados
  const edgeId = new Map();
  const pos = [], ind = [];
  const corner = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  const val = new Float32Array(8);
  const vid = new Int32Array(12);
  const F = (i, j, k) => field[(k * ny + j) * nx + i];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let ci = 0;
    for (let c = 0; c < 8; c++) {
      const v = F(i + corner[c][0], j + corner[c][1], k + corner[c][2]);
      val[c] = v; if (v < 0) ci |= 1 << c;
    }
    const em = edgeTable[ci];
    if (em === 0) continue;
    for (let e = 0; e < 12; e++) {
      if (!(em & (1 << e))) continue;
      const [a, b] = edges[e];
      const ca = corner[a], cb = corner[b];
      const ai = i + ca[0], aj = j + ca[1], ak = k + ca[2];
      const axis = cb[0] !== ca[0] ? 0 : cb[1] !== ca[1] ? 1 : 2;
      // chave canônica: canto mínimo + eixo
      const mi = Math.min(ai, i + cb[0]), mj = Math.min(aj, j + cb[1]), mk = Math.min(ak, k + cb[2]);
      const key = ((mk * ny + mj) * nx + mi) * 3 + axis;
      let id = edgeId.get(key);
      if (id === undefined) {
        const t = val[a] / (val[a] - val[b]);
        pos.push(x0 + (ai + (cb[0] - ca[0]) * t) * h, y0 + (aj + (cb[1] - ca[1]) * t) * h, z0 + (ak + (cb[2] - ca[2]) * t) * h);
        id = pos.length / 3 - 1; edgeId.set(key, id);
      }
      vid[e] = id;
    }
    const base = ci << 4;
    for (let t = 0; triTable[base + t] !== -1; t += 3) {
      ind.push(vid[triTable[base + t]], vid[triTable[base + t + 1]], vid[triTable[base + t + 2]]);
    }
  }
  const positions = new Float32Array(pos);
  let indices = new Uint32Array(ind);
  // suavização de Taubin (remove degraus do grid)
  smooth(positions, indices, opts.smooth ?? 3);
  // garantir orientação para fora (volume assinado positivo)
  let vol = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t] * 3, b = indices[t + 1] * 3, c = indices[t + 2] * 3;
    vol += positions[a] * (positions[b + 1] * positions[c + 2] - positions[b + 2] * positions[c + 1])
      - positions[a + 1] * (positions[b] * positions[c + 2] - positions[b + 2] * positions[c])
      + positions[a + 2] * (positions[b] * positions[c + 1] - positions[b + 1] * positions[c]);
  }
  if (vol < 0) for (let t = 0; t < indices.length; t += 3) { const tmp = indices[t + 1]; indices[t + 1] = indices[t + 2]; indices[t + 2] = tmp; }
  return { positions, indices };
}

function smooth(P, I, iters) {
  const n = P.length / 3;
  const sum = new Float32Array(P.length), cnt = new Float32Array(n);
  const pass = (lambda) => {
    sum.fill(0); cnt.fill(0);
    for (let t = 0; t < I.length; t += 3) {
      for (let e = 0; e < 3; e++) {
        const a = I[t + e], b = I[t + (e + 1) % 3];
        sum[a * 3] += P[b * 3]; sum[a * 3 + 1] += P[b * 3 + 1]; sum[a * 3 + 2] += P[b * 3 + 2]; cnt[a]++;
        sum[b * 3] += P[a * 3]; sum[b * 3 + 1] += P[a * 3 + 1]; sum[b * 3 + 2] += P[a * 3 + 2]; cnt[b]++;
      }
    }
    for (let v = 0; v < n; v++) {
      if (!cnt[v]) continue;
      for (let c = 0; c < 3; c++) P[v * 3 + c] += lambda * (sum[v * 3 + c] / cnt[v] - P[v * 3 + c]);
    }
  };
  for (let i = 0; i < iters; i++) { pass(0.5); pass(-0.53); }
}

export function buildBody(h = 0.0055) {
  return polygonize(bodyPrimitives(), h, [-0.36, -0.01, -0.16, 0.36, 1.77, 0.18], {
    post: (d, x, y) => smaxp(d, -(y - 0.002), 0.006), // sola plana
    smooth: 3,
  });
}

// Encéfalo com giros (campo procedural)
export function buildBrain(h = 0.0022) {
  const prims = [];
  for (const s of [1, -1]) prims.push(E([0.029 * s, 1.67, -0.008], [0.034, 0.046, 0.074], 0.012));
  for (const s of [1, -1]) prims.push(E([0.036 * s, 1.645, 0.012], [0.027, 0.026, 0.042], 0.02)); // lobo temporal
  return polygonize(prims, h, [-0.085, 1.6, -0.1, 0.085, 1.73, 0.085], {
    post: (d, x, y, z) => {
      // fissura longitudinal
      d = smaxp(d, -(Math.abs(x) - 0.0018), 0.004);
      // giros e sulcos
      const g = Math.sin(x * 210 + Math.sin(z * 120) * 2.2) * Math.sin(y * 190 + Math.sin(x * 140) * 2.0) * Math.sin(z * 170 + Math.sin(y * 130) * 2.4);
      return d + 0.0024 * g;
    },
    smooth: 1,
  });
}
export function buildCerebellum(h = 0.0022) {
  const prims = [E([0, 1.612, -0.052], [0.046, 0.022, 0.026], 0.01)];
  return polygonize(prims, h, [-0.06, 1.57, -0.1, 0.06, 1.64, -0.025], {
    post: (d, x, y, z) => d + 0.0012 * Math.sin((y + z * 0.4) * 520),
    smooth: 1,
  });
}
