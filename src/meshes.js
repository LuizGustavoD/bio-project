import b64 from './meshes.bin.gz';
import meta from './meshes_meta.json';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export async function loadMeshes(THREE) {
  const bin = atob(b64); const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buf = await new Response(stream).arrayBuffer();
  const out = {};
  for (const m of meta) {
    const q = new Int16Array(buf, m.o, m.v * 3); const pos = new Float32Array(m.v * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = q[i] / 10000;
    const ql = m.v * 6; const io = m.o + ql + ((4 - (ql % 4)) % 4);
    const idx = m.b ? new Uint32Array(buf, io, m.f * 3) : new Uint16Array(buf, io, m.f * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(m.b ? new Uint32Array(idx) : new Uint16Array(idx), 1));
    const gm = mergeVertices(g, 1e-5); gm.computeVertexNormals(); gm.computeBoundingBox(); gm.computeBoundingSphere();
    out[m.n] = gm;
  }
  return out;
}
