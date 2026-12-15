import * as T from "three";
import {
  V,
  grid,
  group,
  curve,
  oval,
  form,
  rod,
  block,
  random,
  bake,
  pi,
  tau,
  clamp,
  mix,
  smooth,
} from "./form";
import { height } from "./game";
const { sin, cos, pow, abs } = Math;
const rand = random(1427),
  pick = <T>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const foliage = [
  0x177555, 0x43922f, 0x1a8752, 0x7bb23c, 0x3a9b45, 0x2b6c32, 0x6eaa24,
];
const stone = [0xb39271, 0xb89b7a, 0xa78563, 0x776858, 0xc6aa83, 0x8d775f];
function paintGeo(
  g: T.BufferGeometry,
  fun: (x: number, y: number, z: number, index: number) => T.Color,
) {
  const a = g.attributes.position,
    c = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++)
    fun(a.getX(i), a.getY(i), a.getZ(i), i).toArray(c, i * 3);
  g.setAttribute("color", new T.BufferAttribute(c, 3));
}
const signpow = (n: number, p: number) => Math.sign(n) * pow(abs(n), p);
export function rock(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c = pick(stone),
  detail = 1,
) {
  const a = rand() * 7,
    b = rand(),
    n = detail ? 17 : 9;
  const g = grid(n, detail ? 10 : 5, (u, v) => {
    const theta = u * tau,
      t = (v - 0.5) * pi;
    const noise =
      1 +
      0.083 * sin(5 * theta + a + v * 0.8) +
      0.042 * sin(theta * 9 - a + v * 5) +
      0.065 * sin(theta * 3 + v * 3) +
      0.042 * sin(v * 21 + a);
    const r = pow(Math.max(0, cos(t)), 0.56) * noise;
    const yy = signpow(sin(t), 0.66);
    return [
      w * (signpow(sin(theta), 0.78) * r + yy * (b - 0.4) * 0.34),
      h * (yy + r * 0.075 * sin(3 * theta + a) + 0.06 * sin(5 * v + theta) * r),
      d * (signpow(cos(theta), 0.77) * r + yy * 0.1),
    ];
  });
  paintGeo(g, (xx, yy, zz, i) => {
    const tint =
      0.65 +
      0.2 * (yy / h) +
      0.11 * sin(yy * 6 + a) +
      0.09 * cos(13 * yy + xx * 0.42) +
      rand() * 0.092;
    return new T.Color(c)
      .multiplyScalar(tint + 0.14)
      .lerp(new T.Color(0x718535), smooth(0.57, 1, yy / h) * 0.44);
  });
  const m = form(p, g, c, x, y, z);
  m.rotation.y = (b - 0.5) * 0.86;
  return m;
}
function fronds(p: T.Object3D, scale: number, n: number) {
  for (let i = 0; i < n; i++) {
    const leaf = group(p);
    leaf.rotation.y = i * 2.4 + rand() * 0.26;
    const len = scale * (0.74 + rand() * 0.49),
      peak = scale * (0.22 + rand() * 0.61),
      drop = scale * (0.15 + rand() * 0.78);
    leaf.rotation.x = (i / n - 0.52) * 0.79;
    const base = (v: number) => peak * Math.sin(v * 2.38) - v * v * drop;
    const N = 16;
    const g = grid(2, N * 3, (u, v) => {
      const j = Math.round(v * N * 3),
        edge = j % 3 === 1 ? 0.24 : 1,
        x = u * 2 - 1;
      const width = pow(Math.max(0, sin(pi * v)), 0.64) * len * 0.14;
      return [
        width * x * (1 + rand() * 0.11) * edge + sin(v * 2.95) * len * 0.051,
        base(v) - width * abs(x) * 0.51 + 0.026 * len * sin(v * 17) * abs(x),
        v * len + abs(x) * width * 0.74 * edge,
      ];
    });
    const c = new T.Color(pick(foliage));
    paintGeo(g, (x, y, z, j) =>
      c
        .clone()
        .multiplyScalar(
          (0.51 + (0.6 * z) / len + rand() * 0.19) * (j % 3 === 1 ? 1.6 : 1),
        ),
    );
    form(leaf, g, 0xffffff);
  }
}
export function palm(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  h: number,
  angle: number,
  count = 13,
) {
  const tree = group(p, x, y - 0.12, z);
  tree.rotation.y = angle;
  const lean = (rand() * 0.18 + 0.19) * h;
  const point = (t: number) => [
    lean * (1 - cos(t * 1.9)) * 0.75,
    h * t,
    0.35 * sin(t * 2.4),
  ];
  const n = Math.floor(h * 3.3);
  for (let i = 0; i < n; i++) {
    const a = i / n,
      t = (i + 1) / n,
      r = h * 0.034 * (1 - a * 0.54) * (i === 0 ? 1.42 : 1);
    rod(
      tree,
      pick([0x855433, 0xa26945, 0x996641, 0x785033]),
      point(a),
      point(t + 0.004),
      r * 1.12,
      r * 0.93,
      8,
    );
  }
  const crown = group(tree, ...(point(1) as [number, number, number]));
  for (let i = 0; i < 6; i++)
    oval(
      crown,
      0x876522,
      sin(i) * 0.19,
      -0.07 + rand() * 0.19,
      cos(i) * 0.19,
      0.13,
      0.188,
      0.135,
      7,
    );
  fronds(crown, h * 0.54, count);
}
function tuft(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  h: number,
  bloom = false,
) {
  const root = group(p, x, y, z);
  for (let i = 0; i < 11; i++) {
    const w = h * (0.28 + 0.5 * rand()),
      a = i * 2.4,
      L = h * (0.62 + rand() * 0.57);
    const g = grid(2, 6, (u, v) => {
      const width = w * pow(Math.max(0, sin(pi * v)), 0.63) * (u - 0.5),
        reach = v * v * L * 0.73;
      return [
        width * cos(a) + reach * sin(a),
        L * v * (1.5 - i * 0.062) - reach * 0.54 - abs(width) * 0.38,
        -width * sin(a) + reach * cos(a),
      ];
    });
    form(root, g, pick(foliage));
  }
  if (bloom) {
    for (let j = 0; j < 4; j++) {
      const xx = (rand() - 0.5) * h,
        yy = h * (0.44 + rand() * 0.5),
        zz = (rand() - 0.5) * h;
      const flower = group(root, xx, yy, zz);
      flower.rotation.set(-rand(), rand() * tau, 0);
      for (let i = 0; i < 5; i++)
        oval(
          flower,
          0xff5336,
          0.11 * h * cos((tau * i) / 5),
          0.11 * h * sin((tau * i) / 5),
          0,
          0.113 * h,
          0.083 * h,
          0.035 * h,
          7,
        ).rotation.z = (tau * i) / 5;
      oval(flower, 0xffcb3c, 0, 0, 0.027 * h, 0.067 * h, 0.06 * h, 0.06 * h, 6);
    }
  }
}
function canopy(p: T.Object3D, x: number, y: number, z: number, size: number) {
  for (let i = 0; i < 7; i++) {
    const a = rand() * tau,
      r = rand() * size;
    const g = new T.IcosahedronGeometry(size * (0.46 + 0.48 * rand()), 1);
    const c = new T.Color(pick(foliage));
    paintGeo(g, (_, yy) =>
      c.clone().multiplyScalar(0.74 + (0.46 * yy) / size + rand() * 0.26),
    );
    form(
      p,
      g,
      0,
      x + sin(a) * r,
      y + size * rand() * 0.62,
      z + cos(a) * r,
    ).scale.y = 0.77;
  }
}
function hut(p: T.Object3D, x: number, z: number, rot: number) {
  const g = group(p, x, height(x, z), z);
  g.rotation.y = rot;
  for (let i = -2; i <= 2; i += 4)
    for (let j = -1.7; j <= 1.7; j += 3.4)
      rod(g, 0x63361e, [i, -1, j], [i, 3, j], 0.124);
  for (let i = 0; i < 18; i++) {
    block(g, 0xa76537, -2.19 + i * 0.26, 0.51, 0, 0.25, 0.16, 4.65);
    if (abs(i - 8) > 2)
      block(
        g,
        pick([0x92603e, 0xb17b48, 0x975735]),
        -2.08 + i * 0.245,
        1.59,
        1.06,
        0.239,
        2,
        0.12,
      );
  }
  for (let s of [-1, 1]) {
    block(g, 0x734028, 2.05 * s, 1.52, -0.3, 0.12, 2, 2.8);
    for (let i = 0; i < 6; i++) {
      const m = block(
        g,
        pick([0xce9342, 0xd9a255, 0xb87935]),
        0,
        3.95 - i * 0.29,
        (0.31 + i * 0.435) * s,
        5.24 + i * 0.14,
        0.21,
        0.94,
      );
      m.rotation.x = s * 0.55;
      for (let j = 0; j < 15; j++)
        block(
          g,
          0xd89a45,
          (rand() - 0.5) * 5.15,
          m.position.y - 0.07,
          m.position.z + 0.27 * s,
          0.14,
          0.09,
          0.78,
        ).rotation.x = s * (0.51 + rand() * 0.35);
    }
  }
  block(g, 0x613c28, 0, 1.5, -1.64, 4.1, 2, 0.15);
  block(g, 0x146f78, 0, 2.42, 1.43, 2.4, 0.13, 0.84).rotation.x = 0.29;
}
export function island(scene: T.Scene) {
  const cliff = group(scene);
  // Piers flare at the waterline. The soffit follows a broken arch, leaving a real opening.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const y = 1 + i * 3.53,
        span = 7.4 - 0.41 * i,
        x = 14.7 - 0.56 * i;
      rock(cliff, s * x, y, -51, span, 3.7 + rand(), 6.1 + rand());
      for (let j = 0; j < 4; j++) {
        const xx = x + (rand() - 0.5) * span * 1.45;
        rock(
          cliff,
          s * xx,
          y + rand() * 1.65,
          -45.9 + rand() * 2.2,
          1.3 + rand() * 2.1,
          2.2 + rand() * 2.5,
          1.9,
        );
      }
    }
    for (let j = 0; j < 12; j++) {
      const x = s * (13 + rand() * 12),
        h = 1 + rand() * 7;
      rock(cliff, x, h * 0.33, -46 + rand() * 6, 2.7 + rand() * 2, h, 3.4);
      canopy(cliff, x, h * 1.29, -45, 1.3 + rand() * 1.2);
    }
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 2.65,
      y = 19 - 4 * (i / 4) ** 2;
    rock(cliff, x, y, -50, 4.6, 3.4 + rand(), 5.2);
    rock(cliff, x, y + 1.4, -46.6, 2.8, 2.65 + rand(), 2.9);
    canopy(cliff, x, y + 3.86, -47, 1.85 + rand());
    if (i % 2 === 0)
      palm(cliff, x, y + 4.23, -47.32, 3.5 + rand() * 2, rand() * 6, 7);
  }
  for (let i = 0; i < 30; i++) {
    const x = (rand() - 0.5) * 36;
    canopy(cliff, x, 20.5 + rand() * 2.1, -49 + rand() * 5, 1.85 + rand());
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24,
      x = sin(a) * 76,
      z = cos(a) * 78 - 20;
    const h = 2 + rand() * 11;
    for (let j = 0; j < 4; j++)
      rock(
        cliff,
        x + rand() * 13,
        -3,
        z + rand() * 12,
        3 + rand() * 9,
        h * rand() + 3,
        10,
        0x24596b,
        0,
      );
  }
  for (let i = 0; i < 48; i++) {
    const x = (i % 2 === 0 ? 1 : -1) * (9.75 + rand() * 11),
      z = -42 + rand() * 3.4,
      y = rand() * 6.1;
    canopy(cliff, x, y, z, 1.09 + rand() * 0.88);
    if (i % 6 === 0) palm(cliff, x, y, z, 3 + rand() * 3, rand() * tau, 7);
  }
  for (let i = 0; i < 140; i++) {
    const x = (rand() - 0.5) * 33,
      y = 20.55 + rand() * 3 - Math.abs(x) * 0.161;
    const r = 0.14 + rand() * 0.36,
      h = 1.1 + rand() * 1.83;
    const vine = pick(foliage),
      z = -44.3 + rand() * 1.8;
    const g = grid(4, 7, (u, v) => [
      x + r * cos(u * tau) * Math.pow(v, 0.55) + 0.13 * sin(11 * v + x),
      y - h + v * (h + 3.42),
      z - 2.8 * v * v + r * sin(u * tau),
    ]);
    form(cliff, g, vine);
  }
  const cliffs = bake(cliff)!;
  cliffs.scale.y = 0.768;
  cliffs.castShadow = false;
  cliffs.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 worldP;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nworldP=position;",
      );
    shader.fragmentShader =
      "varying vec3 worldP;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec3 p=worldP;
 float strata=.068*sin(14.*p.y+.35*p.x+sin(.8*p.x+p.y))+.105*sin(p.y*2.9+sin(p.x*.54+p.z)+sin(p.z*.75));
 diffuseColor.rgb*=.97+strata+.06*cos(38.*p.x+sin(p.y*11.))+.17*sin(1.2*p.x+.8*p.z);
 float k=sin(p.x*1.47+p.y*.89)+cos(p.y*3.+p.z*1.7)+sin(p.z*3.7+sin(p.x*8.5)+p.y*7.)*.56;
 diffuseColor.rgb*=.9+.19*k+.098*sin(19.*p.y+sin(p.x*12.+p.z)+k);
 diffuseColor.rgb*=mix(vec3(.45,.74,.84),vec3(1.18,1.,.93),smoothstep(3.,17.,p.y));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.04,.23,.075),smoothstep(1.87,2.51,k)*.53);
 diffuseColor.rgb*=mix(vec3(.14,.4,.43),vec3(1.),smoothstep(.1,2.25,p.y));`,
      );
  };
  const beach = group(scene);
  hut(beach, -9, 11, 2.72);
  hut(beach, 7, 13, 3.8);
  for (let i = 0; i < 16; i++) {
    const a = 0.7 + rand() * 4.83,
      x = -4 + sin(a) * 15,
      z = 15 - cos(a) * 10;
    palm(beach, x, height(x, z), z, 4 + rand() * 3, rand() * 6, 8);
    canopy(beach, x, height(x, z) + 1.13, z + 1.8, 1.75);
  }
  for (const [x, z, h, a] of [
    [-6, 2.22, 6, 0.4],
    [5.7, 3.6, 6.6, 3.45],
    [-12, 4, 5.6, 1.4],
    [-15, 6, 7, 4],
    [11, 8, 6, 4],
    [8, 5, 5, 3.2],
    [-12, 7, 6.2, 0],
    [-15, 4.7, 4.4, -1.4],
    [-12.1, -43, 6.7, 2],
    [12, -43, 6.2, -1.9],
    [14.5, -43, 5, -0.2],
  ])
    palm(beach, x, height(x, z), z, h, a);
  for (let i = 0; i < 78; i++) {
    const x = -20 + rand() * 34,
      z = 1.7 + rand() * 14,
      h = height(x, z);
    if (h > 0.22 && abs(x + 1) > 2.6)
      tuft(beach, x, h - 0.06, z, 0.41 + rand() * 0.79, i % 4 === 1);
  }
  for (let j = 0; j < 42; j++) {
    const x = (rand() < 0.5 ? -1 : 1) * (5 + rand() * 14),
      z = rand() * 4.5,
      h = height(x, z);
    rock(
      beach,
      x,
      h - 0.14,
      z,
      0.35 + rand() * 1.2,
      0.17 + rand() * 0.91,
      0.7 + rand() * 0.49,
      pick(stone),
      0,
    );
  }
  for (let j = 0; j < 218; j++) {
    const x = rand() * 27 - 17,
      z = rand() * 7,
      h = height(x, z);
    if (h > 0)
      oval(
        beach,
        pick([0xf7d29d, 0xc28454, 0xecad83, 0xf6e0bd]),
        x,
        h + 0.004,
        z,
        0.018 + rand() * 0.06,
        0.014 + rand() * 0.02,
        0.043,
        5,
      );
  }
  rod(beach, 0x704127, [-5, 1, 7], [-5.35, 4.9, 6.9], 0.24, 0.18);
  canopy(beach, -5.3, 4.91, 6.9, 1.26);
  for (let i = 0; i < 20; i++)
    oval(
      beach,
      0xff9425,
      -5.35 + sin(i) * 1.19,
      4.45 + rand() * 0.7,
      6.9 + cos(i) * 1.19,
      0.092,
      0.135,
      0.094,
      8,
    );
  for (let i = 0; i < 22; i++)
    block(
      beach,
      pick([0xa6653e, 0x935a35, 0xc68550]),
      1.86,
      0.515,
      2.47 - i * 0.331,
      1.8 + rand() * 0.14,
      0.158,
      0.314,
    );
  for (let s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = 1.86 + s * 0.936,
        z = 2 - i * 1.57;
      rod(beach, 0x7c4628, [x, -2.8, z], [x, 0.97, z], 0.097, 0.095, 9);
      for (let n = 0; n < 3; n++)
        rod(
          beach,
          0xeab672,
          [x, 0.67 + n * 0.055, z],
          [x, 0.716 + n * 0.055, z],
          0.112,
        );
    }
  bake(beach);
}
export function raft(scene: T.Scene) {
  const boat = group(scene),
    deck = group(boat),
    woods = [0xbc7742, 0xb06532, 0xc48853, 0xce9053, 0xac6130];
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.235;
    rod(
      deck,
      pick(woods),
      [x, -0.145, -1.68 - rand() * 0.14],
      [x, -0.145, 1.72 + rand() * 0.06],
      0.128,
      0.131,
    );
    for (const s of [-1, 1])
      rod(deck, 0xe6ad72, [x, -0.145, s * 1.68], [x, -0.145, s * 1.83], 0.092);
  }
  for (let i = -7; i <= 7; i++) {
    const c = pick(woods),
      w = 2.18 + rand() * 0.13;
    block(deck, c, 0, -0.032, i * 0.196, w, 0.071, 0.189, 0.012);
    for (let j = 0; j < 4; j++) {
      const x = rand() - 0.5;
      block(
        deck,
        0x884324,
        x,
        -0.0001,
        i * 0.196 + (rand() - 0.5) * 0.145,
        rand() * 0.86,
        0.008,
        0.004,
      );
    }
    for (let s of [-1, 1])
      oval(deck, 0x563420, s * 0.92, 0.003, i * 0.196, 0.014, 0.008, 0.014, 5);
  }
  for (let s of [-1, 1]) {
    rod(
      deck,
      0x714325,
      [s * 1.03, 0.035, -1.59],
      [s * 1.03, 0.035, 1.59],
      0.083,
    );
    for (let j of [-1, 0, 1])
      for (let k = 0; k < 5; k++) {
        const z = j * 1.31 + k * 0.032;
        const m = form(
          deck,
          new T.TorusGeometry(0.161, 0.021, 5, 14),
          0xe6bb79,
          s * 1.02,
          -0.064,
          z,
        );
        m.scale.y = 1.24;
      }
  }
  bake(deck);
  return boat;
}
export function foreground(p: T.Object3D) {
  const g = group(p);
  fronds(group(g, -4.1, 2.95, -3.8), 2.58, 20);
  fronds(group(g, 3.89, 2.8, -4.1), 2.42, 17);
  tuft(g, -2.83, -1.94, -3.2, 1.24, true);
  tuft(g, -1.96, -2.18, -3.49, 0.83, true);
  tuft(g, 2.99, -2.21, -3.21, 1.11, true);
  return bake(g)!;
}
