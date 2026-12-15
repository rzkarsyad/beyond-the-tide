import * as T from "three";
import {
  V,
  group,
  grid,
  form,
  block,
  curve,
  rod,
  bake,
  oval,
  random,
  tau,
  pi,
} from "./form";
import {
  Game,
  mark,
  shell,
  temple,
  solution,
  chest,
  reef,
  dist,
  height,
} from "./game";
import { rock } from "./island";
const { sin, cos } = Math;
const amber = 0xffba3d,
  stone = 0x706754;
export const paths = [
  "M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.2 2.2m11.6 11.6L20 20M4 20l2.2-2.2M17.8 6.2L20 4 M18 12A6 6 0 1 1 6 12A6 6 0 1 1 18 12",
  "M1 14Q4 9 8 13T15 13T23 13 M1 19Q4 14 8 18T15 18T23 18 M4 9Q10 -1 18 7Q12 4 12 10",
  "M15 2A10 10 0 1 0 22 15A9 9 0 0 1 15 2Z",
  "M12 1L14.6 9.2L23 12L14.6 14.8L12 23L9.4 14.8L1 12L9.4 9.2Z",
];
function glyph(idx: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const a = c.getContext("2d")!;
  a.scale(5, 5);
  a.translate(0.8, 0.8);
  a.lineWidth = 1.63;
  a.lineCap = "round";
  a.strokeStyle = "#fff1a1";
  a.shadowColor = "#ffe381";
  a.shadowBlur = 9;
  a.stroke(new Path2D(paths[idx]));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({
    map: t,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  });
}
function spiral(p: T.Object3D) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const a = c.getContext("2d")!,
    g = a.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#ffeda8");
  g.addColorStop(0.25, "#fac4508a");
  g.addColorStop(1, "#ffba2300");
  a.fillStyle = g;
  a.fillRect(0, 0, 128, 128);
  const m = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(c),
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  m.position.y = 0.18;
  m.scale.setScalar(1.46);
  p.add(m);
  return m;
}
export function discoveries(scene: T.Scene) {
  const rand = random(318);
  const disc = group(scene, mark.x, height(mark.x, mark.z) + 0.25, mark.z),
    glow = spiral(disc);
  const icons = paths.map((_, i) => glyph(i));
  const sun = form(
    disc,
    new T.CircleGeometry(0.183, 40),
    new T.MeshStandardMaterial({ color: 0x096869, side: T.DoubleSide }),
  );
  form(disc, new T.TorusGeometry(0.19, 0.027, 9, 32), amber);
  form(disc, new T.PlaneGeometry(0.31, 0.31), icons[0], 0, 0, 0.011);
  const conch = group(scene, shell.x, height(shell.x, shell.z) + 0.12, shell.z);
  for (let i = 0; i < 10; i++)
    oval(
      conch,
      0xf69a79,
      0,
      0,
      i * 0.023,
      0.162 - i * 0.013,
      0.125 - i * 0.009,
      0.061,
    );
  spiral(conch);
  const floor = height(reef.x, reef.z);
  const board = group(scene, 0, floor, -29);
  const rockBase = group(board);
  for (let i = 0; i < 3; i++)
    block(
      rockBase,
      0x416767,
      0,
      i * 0.21,
      0,
      3.1 - 0.33 * i,
      0.25,
      2.6 - 0.4 * i,
      0.076,
    );
  block(rockBase, 0x3e6963, 0, 1.08, 0, 2.06, 1.24, 0.5, 0.12);
  block(rockBase, 0x204747, 0, 1.13, 0.26, 1.85, 0.79, 0.08, 0.04);
  for (let s of [-1, 1])
    block(rockBase, 0xd79846, 0, 1.13 + s * 0.381, 0.31, 1.86, 0.037, 0.06);
  bake(rockBase);
  solution.forEach((k, i) =>
    form(
      board,
      new T.PlaneGeometry(0.45, 0.45),
      icons[k],
      (i - 1) * 0.57,
      1.12,
      0.325,
    ),
  );
  const beacon = group(scene, 0, 0, -29);
  for (let i = 0; i < 3; i++) {
    const m = form(
      beacon,
      new T.TorusGeometry(0.43 + i * 0.38, 0.015, 5, 56),
      new T.MeshBasicMaterial({
        color: 0xe6ffcf,
        transparent: true,
        opacity: 0.77,
      }),
    );
    m.rotation.x = pi / 2;
  }
  const bubbles = new T.Group();
  scene.add(bubbles);
  const bubble = new T.MeshBasicMaterial({
    color: 0xccffff,
    transparent: true,
    opacity: 0.63,
  });
  for (let j = 0; j < 34; j++)
    oval(
      bubbles,
      bubble,
      sin(j * 3.3) * 0.56,
      0,
      -29 + cos(j * 1.7) * 0.56,
      0.015 + rand() * 0.04,
      undefined,
      undefined,
      6,
    );
  const coral = group(scene);
  for (let i = 0; i < 122; i++) {
    const a = rand() * tau,
      r = 1.66 + rand() * 9.47,
      x = r * sin(a),
      z = r * cos(a) - 29,
      y = height(x, z);
    const h =
      (0.23 + rand() ** 2 * 1.1) * (z > -29 && Math.abs(x) < 2.2 ? 0.44 : 1);
    rock(coral, x, y, z, h, h * 0.64, h * 0.95, 0x637167, 0);
    const color = [
      0xff724e, 0xe35c75, 0xc64d77, 0xef9e28, 0x9956ba, 0xe55543, 0x139889,
    ][i % 7];
    for (let j = 0; j < 5; j++) {
      const xx = x + h * (rand() - 0.5),
        zz = z + h * (rand() - 0.5),
        yy = y + h * 0.37,
        sz = h * (0.3 + rand() * 0.7);
      if (i % 3 === 0) {
        const m = rod(
          coral,
          color,
          [xx, yy, zz],
          [xx + 0.1, yy + sz, zz],
          0.13 * h,
          0.16 * h,
          8,
        );
        rod(
          coral,
          0x5b2957,
          [xx + 0.1, yy + sz - 0.018, zz],
          [xx + 0.1, yy + sz + 0.011, zz],
          0.098 * h,
          0.105 * h,
          7,
        );
      } else if (i % 3 === 1) {
        const top = [xx + sin(j) * sz * 0.55, yy + sz, zz];
        rod(coral, color, [xx, yy, zz], top, 0.088, 0.036, 6);
        for (let k of [-1, 1])
          rod(
            coral,
            color,
            [(top[0] + xx) * 0.5, yy + sz * 0.5, zz],
            [top[0] + k * 0.168, yy + sz * 1.31, zz + cos(j) * 0.13],
            0.049,
            0.021,
            6,
          );
      } else
        oval(
          coral,
          color,
          xx,
          yy + sz * 0.55,
          zz,
          sz * 0.68,
          0.072,
          sz * 0.71,
          8,
        ).rotation.x = rand() - 0.5;
    }
  }
  bake(coral);
  const fish: T.Group[] = [];
  for (let i = 0; i < 27; i++) {
    const g = group(scene);
    fish.push(g);
    const color = [0xff9728, 0x2b83e2, 0xffda29][i % 3];
    oval(g, color, 0, 0, 0, 0.173, 0.093, 0.05, 9);
    oval(g, 0x232238, 0.08, 0.025, 0.045, 0.015);
    oval(g, 0x232238, 0.08, 0.025, -0.045, 0.015);
    for (let j of [-1, 1])
      oval(g, 0xffefcb, 0.063 * j, 0, 0, 0.018, 0.091, 0.051, 7);
    rod(g, color, [-0.136, 0, 0], [-0.24, 0, 0], 0.018, 0.084, 5).scale.z =
      0.21;
    bake(g);
  }
  const gulls = Array.from({ length: 13 }, (_, i) => {
    const g = group(scene);
    for (const s of [1, -1]) {
      form(
        g,
        grid(2, 8, (u, v) => [
          v * 0.76 * s,
          0.168 * sin(v * pi) - 0.114 * v,
          (u - 0.5) * (0.22 - 0.175 * v) + 0.23 * v * v,
        ]),
        i % 3 ? 0xfff7e5 : 0x344558,
      );
    }
    return g;
  });
  const plinth = group(scene, 0, height(0, temple.z), temple.z);
  const masonry = group(plinth);
  block(masonry, stone, 0, 0.154, 0, 2.85, 0.308, 1.18, 0.08);
  block(masonry, 0x4b5d52, 0, 0.79, 0, 2.43, 1.14, 0.77, 0.082);
  block(masonry, 0x967248, 0, 1.37, 0, 2.58, 0.19, 0.91, 0.08);
  for (let s of [-1, 1]) {
    const x = s * 2.48;
    for (let j = 0; j < 8; j++)
      block(
        masonry,
        j % 3 ? stone : 0x81795a,
        x,
        0.32 + j * 0.564,
        -2.44,
        1.04 + Number(j === 0) * 0.26,
        0.55,
        1.12,
        0.072,
      ).rotation.y = rand() * 0.048;
    block(masonry, 0x907b5a, x, 4.64, -2.44, 1.46, 0.42, 1.42, 0.1);
    for (let i = 0; i < 4; i++)
      block(
        masonry,
        0x367968,
        x,
        1.26 + i * 0.84,
        -1.9,
        0.36,
        0.36,
        0.11,
        0.04,
      ).rotation.z = pi / 4;
  }
  block(masonry, stone, 0, 4.99, -2.44, 7.29, 0.58, 1.43, 0.1);
  for (let s of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const x = s * (0.66 + rand() * 2.89);
      const h = rand() * 1.54;
      const path = [
        [x, 5.24, -1.86],
        [x + 0.19 * s, 4.93, -1.61],
        [x, 4.92 - h, -1.58],
      ];
      curve(masonry, 0x276440, path, 0.025, 5, 6);
      for (let q = 0; q < 4; q++)
        oval(
          masonry,
          q % 2 ? 0x6e9a3e : 0x438258,
          x + 0.14 * cos(q * 3),
          4.9 - q * h * 0.34,
          -1.56,
          0.084,
          0.175,
          0.042,
          6,
        ).rotation.z = sin(q * 4);
    }
  }
  for (let i = 0; i < 8; i++)
    block(
      masonry,
      0xc59848,
      -2.49 + i * 0.71,
      4.995,
      -1.699,
      0.16,
      0.16,
      0.05,
    ).rotation.z = pi / 4;
  bake(masonry);
  const wheels = [-1, 0, 1].map((n) => {
    const g = group(plinth, n * 0.743, 0.84, 0.46);
    rod(g, 0xcc914a, [0, 0, -0.08], [0, 0, 0.068], 0.348, 0.348, 24);
    rod(g, 0x155757, [0, 0, 0.06], [0, 0, 0.085], 0.301, 0.295, 24);
    return form(g, new T.PlaneGeometry(0.438, 0.438), icons[0], 0, 0, 0.09);
  });
  const gate = group(plinth, 0, 0, -2.39);
  for (let i = 0; i < 9; i++)
    block(
      gate,
      i % 2 ? 0x537169 : 0x49615c,
      0,
      0.26 + i * 0.507,
      0,
      3.97,
      0.5,
      0.57,
      0.035,
    );
  for (let i = 0; i < 2; i++)
    block(
      gate,
      0xad7b42,
      0,
      2.15,
      0.29,
      1.69 - i * 0.21,
      1.69 - i * 0.21,
      0.1,
      0.035,
    ).rotation.z = pi / 4;
  bake(gate);
  const treasure = group(scene, 0, height(0, chest.z) + 0.29, chest.z);
  block(treasure, 0x7f3c1b, 0, 0, 0, 1.36, 0.57, 0.82, 0.064);
  for (let i = 0; i < 8; i++)
    block(treasure, 0x562d1b, -0.62 + i * 0.181, 0, 0.41, 0.01, 0.56, 0.015);
  block(treasure, amber, 0, 0.124, 0.431, 0.18, 0.18, 0.024, 0.012);
  oval(treasure, 0x281a19, 0, 0.133, 0.454, 0.026, 0.034, 0.012);
  const lid = group(treasure, 0, 0.29, -0.41);
  block(lid, 0xb9742d, 0, 0.11, 0.41, 1.36, 0.34, 0.82, 0.085);
  for (let s of [-1, 1]) {
    block(treasure, amber, s * 0.46, 0, 0, 0.108, 0.61, 0.88, 0.025);
    block(lid, amber, s * 0.46, 0.125, 0.41, 0.11, 0.37, 0.87, 0.045);
  }
  const prize = group(treasure, 0, 0.64, 0);
  form(prize, new T.TorusGeometry(0.157, 0.035, 8, 32), amber);
  form(prize, new T.PlaneGeometry(0.243, 0.243), icons[3]);
  spiral(prize);
  return (g: Game, t: number, camera: T.Camera) => {
    disc.visible = !g.stage;
    disc.rotation.y = sin(t) * 0.56;
    disc.position.y = height(mark.x, mark.z) + 0.33 + 0.063 * sin(t * 2);
    glow.material.opacity = 0.78 + 0.19 * sin(t * 3);
    conch.visible = !g.shell;
    beacon.visible = g.stage < 4;
    beacon.position.y = 0.12 + 0.04 * sin(t * 1.26);
    beacon.scale.setScalar(1 + 0.15 * sin(t * 2.46));
    bubbles.children.forEach((m, i) => {
      m.position.y = ((t * (0.74 + i * 0.014) + i * 1.56) % 5.31) - 4.86;
    });
    fish.forEach((f, i) => {
      const a = 0.32 * t + i * 2,
        r = 2.8 + (i % 6);
      f.position.set(
        sin(a) * r,
        -1.65 + 0.68 * sin(i + t * 0.5),
        -29 + cos(a) * r,
      );
      f.rotation.y = a + 0.13 * cos(t * 10 + i);
      if (i < 6)
        f.position.set(
          sin(a) * 3.6,
          -0.55 + sin(i + t) * 0.19,
          -5 + cos(a) * 1.6,
        );
      f.visible = camera.position.distanceTo(f.position) < 20;
    });
    gulls.forEach((m, i) => {
      const a = i * 2.73 + t * (0.083 + i * 0.002);
      m.position.set(
        sin(a) * (10 + i * 0.76) - 3,
        7 + i * 0.74 + cos(a * 3) * 1.6,
        -35 + cos(a) * 8,
      );
      m.rotation.y = a;
      m.rotation.z = 0.28 * sin(2 * a);
      m.children.forEach(
        (w, j) =>
          (w.rotation.z = (j ? 1 : -1) * (0.14 + 0.39 * sin(i * 3 + t * 3.2))),
      );
    });
    wheels.forEach((m, i) => (m.material = icons[g.wheels[i]]));
    gate.position.y = -4.76 * g.gate;
    prize.visible = g.stage >= 6;
    lid.rotation.x = g.stage === 6 ? -1.67 : 0;
    coral.visible = board.visible = bubbles.visible = camera.position.z < -8;
  };
}
