import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  pi = Math.PI,
  tau = pi * 2,
  rad = pi / 180,
  clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function group(p: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}
export function grid(
  w: number,
  h: number,
  f: (x: number, y: number) => number[],
) {
  const g = new T.PlaneGeometry(1, 1, w, h),
    a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const [x, y, z] = f((i % (w + 1)) / w, Math.floor(i / (w + 1)) / h);
    a.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}
export type Mat = number | T.Material;
const paints = new Map<number, T.MeshStandardMaterial>();
export function paint(c: Mat) {
  if (typeof c != "number") return c;
  if (!paints.has(c))
    paints.set(
      c,
      new T.MeshStandardMaterial({
        color: c,
        roughness: 0.79,
        side: T.DoubleSide,
      }),
    );
  return paints.get(c)!;
}
export function form(
  p: T.Object3D,
  g: T.BufferGeometry,
  c: Mat,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(g, paint(c));
  m.position.set(x, y, z);
  p.add(m);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function block(
  p: T.Object3D,
  c: Mat,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  return form(
    p,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
  );
}
export function oval(
  p: T.Object3D,
  c: Mat,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
  n = 16,
) {
  const m = form(p, new T.SphereGeometry(1, n, Math.max(6, n / 2)), c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function rod(
  p: T.Object3D,
  c: Mat,
  a: number[],
  b: number[],
  r: number,
  r2 = r,
  n = 12,
) {
  const from = V(...a),
    to = V(...b),
    axis = to.clone().sub(from);
  const m = form(p, new T.CylinderGeometry(r2, r, axis.length(), n), c);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), axis.normalize());
  m.position.lerpVectors(from, to, 0.5);
  return m;
}
export function curve(
  p: T.Object3D,
  c: Mat,
  points: number[][],
  r: number,
  n = 6,
  segs = 16,
) {
  return form(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((v) => V(...v))),
      segs,
      r,
      n,
      false,
    ),
    c,
  );
}
export function bake(p: T.Object3D) {
  const list: T.BufferGeometry[] = [];
  p.updateWorldMatrix(true, true);
  const inv = p.matrixWorld.clone().invert();
  p.traverse((m: any) => {
    if (!m.isMesh) return;
    const g: T.BufferGeometry = m.geometry.index
      ? m.geometry.toNonIndexed()
      : m.geometry.clone();
    g.applyMatrix4(inv.clone().multiply(m.matrixWorld));
    for (let a in g.attributes)
      if (!["position", "normal", "color"].includes(a)) g.deleteAttribute(a);
    if (!g.attributes.color) {
      const col = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < col.length; i += 3) m.material.color.toArray(col, i);
      g.setAttribute("color", new T.BufferAttribute(col, 3));
    }
    list.push(g);
  });
  if (!list.length) return;
  p.clear();
  return form(
    p,
    mergeGeometries(list),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      side: T.DoubleSide,
    }),
  );
}
