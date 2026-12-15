import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  V,
  group,
  oval,
  curve,
  form,
  grid,
  bake,
  block,
  rod,
  tau,
  pi,
  random,
  clamp,
} from "./form";
export interface Actor {
  root: T.Group;
  b: Record<string, T.Bone>;
  skin: T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
  face: ReturnType<typeof eyes>;
  rest: Record<string, T.Vector3>;
}
export async function cast(name: string): Promise<Actor> {
  const root = (
    await new GLTFLoader().loadAsync(
      (window as any).embeddedCast?.[name] ?? "./" + name + ".glb",
    )
  ).scene;
  const b: Actor["b"] = {},
    rest: Actor["rest"] = {};
  let skin!: Actor["skin"];
  root.traverse((m: any) => {
    if (m.isBone) {
      b[m.name] = m;
      rest[m.name] = m.position.clone();
    }
    if (m.isSkinnedMesh) {
      skin = m;
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
    }
  });
  const dog = name === "Pip",
    head = rig(b[dog ? "skull" : "head"]);
  if (dog) coat(b, head, skin);
  else {
    dress(b, head);
    // Use undeformed material coordinates to keep contrast stitching sharp in motion.
    skin.material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 cut;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ncut=position;",
        );
      shader.fragmentShader =
        "varying vec3 cut;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 #ifdef USE_COLOR
 float ax=abs(cut.x),h=cut.y;
 vec3 thread=vec3(.93,.596,.211);
 if(ax<.183 && h>.489 && h<.684){
 vec3 dye=mix(vec3(.138,.354,.44),vec3(.022,.107,.236),smoothstep(.584,.587,h));
 dye=mix(dye,vec3(.49,.72,.68),1.-smoothstep(.0008,.0018,abs(h-.578)));
 diffuseColor.rgb=mix(vec3(.71,.26,.103),dye,smoothstep(.548,.552,h));
 }
 if(ax>.137 && h>1.024 && h<1.143){
 vec3 dye=mix(vec3(.012,.32,.27),vec3(.935,.765,.435),smoothstep(1.099,1.101,h));
 dye=mix(dye,thread,1.-smoothstep(.002,.0035,abs(h-1.09)));
 diffuseColor.rgb=mix(vec3(.72,.275,.109),dye,smoothstep(1.053,1.056,h));
 }
 if(ax<.15 && h>.897 && h<.969) diffuseColor.rgb=mix(vec3(.935,.765,.435),diffuseColor.rgb,smoothstep(.933,.969,h));
 #endif`,
        );
    };
  }
  const face = eyes(head, dog);
  return { root, b, skin, face, rest };
}
// Accessories authored in the same bind coordinate space as the original sculptures
function rig(b: T.Object3D) {
  const g = group(b);
  g.position.copy(b.getWorldPosition(V())).negate();
  g.scale.setScalar(0.001);
  return g;
}
function eyes(head: T.Group, dog: boolean) {
  const panels = [-1, 1].map((s) => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshStandardMaterial({
      map: t,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      roughness: 0.61,
    });
    const geo = grid(24, 20, (u, v) => {
      const x = (u - 0.5) * 84,
        y = (0.5 - v) * 84;
      const z = dog
        ? 388 - 0.76 * x - 0.4 * y - 0.004 * x * x - 0.004 * y * y
        : 127 -
          x * 0.168 -
          0.009 * x * x -
          0.015 * y * y +
          Math.max(0, y - 13) * 0.99;
      return [s * ((dog ? 69 : 52) + x), y + (dog ? 562 : 1431), z];
    });
    const m = form(head, geo, mat);
    m.castShadow = false;
    m.renderOrder = 3;
    const ctx = c.getContext("2d")!;
    ctx.scale(256 / 84, 256 / 84);
    ctx.translate(42, 42);
    return { s, t, ctx };
  });
  const lip = group(head, 0, dog ? 464 : 1357, dog ? 473 : 132);
  const mouth = oval(lip, 0x6a2f22, 0, 0, 0, dog ? 37 : 28, 1, dog ? 6 : 3, 28);
  const tongue = oval(
    lip,
    dog ? 0xde766a : 0xb3564c,
    0,
    -2,
    1,
    dog ? 23 : 19,
    1,
    dog ? 7 : 3,
  );
  const corners = [-1, 1].map((s) =>
    curve(
      lip,
      dog ? 0x49271b : 0x813630,
      [
        [0, 0, 1],
        [s * 17, 0, 0],
        [s * 27, 1, -3],
        [s * 34, 2, -7],
      ],
      dog ? 2.5 : 1.7,
    ),
  );
  let prev = "";
  return (blink = 0, gaze = 0, smile = 0, open = 0, brow = 0) => {
    const stamp = [blink, gaze, smile, brow]
      .map((x) => Math.round(x * 24))
      .join("_");
    mouth.scale.y = 1.4 + open * (dog ? 14 : 8);
    tongue.scale.y = Math.max(0.1, open * (dog ? 12 : 3));
    tongue.position.y = -open * (dog ? 11 : 5);
    tongue.visible = open > 0.12;
    corners.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * smile * 0.19));
    if (stamp === prev) return;
    prev = stamp;
    for (const { ctx: c, t, s } of panels) {
      const h = (1 - blink) * (dog ? 18 : 14) * (1 - 0.18 * smile),
        x = gaze * s * 8 - (dog ? 3 : 1.6);
      c.clearRect(-42, -42, 84, 84);
      const dot = (a: number, b: number, r: number, color: string) => {
        c.beginPath();
        c.arc(a, b, r, 0, tau);
        c.fillStyle = color;
        c.fill();
      };
      c.save();
      c.beginPath();
      c.moveTo(-26, 3);
      c.bezierCurveTo(-19, 2 - h * 1.51, 15, -h * 1.67, 26, 0);
      c.bezierCurveTo(21, h * 1.24, -15, 3 + h * 1.18, -26, 3);
      c.fillStyle = dog ? "#41221e" : "#fff4df";
      c.fill();
      c.strokeStyle = dog ? "#42221c" : "#a54930";
      c.lineWidth = 2.2;
      c.stroke();
      c.clip();
      dot(x, 0, dog ? 20 : 15, "#261619");
      dot(x, 1, dog ? 18 : 13, "#8c4721");
      dot(x, 5, dog ? 14 : 10, "#be732c");
      dot(x, -2, dog ? 15 : 10.7, "#25151a");
      dot(x - 5 * s, -7, dog ? 5 : 3.6, "#fffefa");
      dot(x + 5 * s, 5, 1.5, "#ffdeb6");
      c.restore();
      c.beginPath();
      c.moveTo(-26, 3);
      c.bezierCurveTo(-19, 2 - h * 1.51, 15, -h * 1.67, 27, 0);
      c.strokeStyle = "#381718";
      c.lineWidth = dog ? 4 : 3.4;
      c.stroke();
      if (!dog) {
        c.beginPath();
        const k = brow * (s > 0 ? 5 : 3);
        c.moveTo(-26, -26 - k);
        c.quadraticCurveTo(-3, -40 - k, 30, -25 - k);
        c.quadraticCurveTo(5, -31 - k, -23, -19 - k);
        c.fillStyle = "#351b15";
        c.fill();
      }
      t.needsUpdate = true;
    }
  };
}
const red = 0xc7291c,
  gold = 0xffbc4e,
  teal = 0x0e978e,
  dark = 0x462116;
function dress(b: Actor["b"], head: T.Group) {
  const hair = group(head),
    rand = random(48);
  // Flowing crown, overlapping tapered locks along groom curves
  const lock = (pts: number[][], width: number, depth: number, col: number) => {
    const path = new T.CatmullRomCurve3(pts.map((p) => V(...p)));
    const geo = grid(12, 14, (f, t) => {
      const p = path.getPoint(t),
        n = path.getTangent(t),
        out = p
          .clone()
          .sub(V(0, 1460, -9))
          .normalize();
      const a = V().crossVectors(n, out).normalize(),
        o = V().crossVectors(a, n);
      const w = 0.01 + Math.pow(Math.sin(pi * Math.pow(t, 0.73)), 0.68);
      return p
        .addScaledVector(a, Math.sin(f * tau) * width * w)
        .addScaledVector(o, Math.cos(f * tau) * depth * w)
        .toArray();
    });
    form(hair, geo, col);
  };
  form(
    hair,
    grid(48, 20, (f, t) => {
      let a = f * tau,
        h = t * (1.84 - 0.56 * Math.cos(a));
      return [
        143 * Math.sin(a) * Math.sin(h),
        1460 + 175 * Math.cos(h),
        -7 + 151 * Math.cos(a) * Math.sin(h),
      ];
    }),
    0x2c1816,
  );
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32,
      co = Math.cos(a),
      si = Math.sin(a);
    const y = co > 0 ? 1446 + 49 * co : 1412 + 51 * co;
    lock(
      [
        [0, 1590, 0],
        [si * 104, 1595, co * 106 - 16],
        [si * 137, 1534, co * 143 - 13],
        [si * (142 + rand() * 12) + 12, y + rand() * 37, co * 153 - 10],
      ],
      31 + rand() * 16,
      16 + rand() * 16,
      [0x281619, 0x362022, 0x41211b, 0x311718][i % 4],
    );
  }
  for (let i = 0; i < 10; i++) {
    const x = -122 + i * 23;
    lock(
      [
        [x * 0.6 + 81, 1550, 32],
        [x * 0.75 + 41, 1612 + 13 * Math.sin(i * 0.5), 72],
        [x, 1584 + 18 * Math.sin(i * 0.6), 120 - 0.003 * x * x],
        [x - 32, 1496 + rand() * 63, 146 - 0.002 * x * x],
      ],
      29,
      23,
      i % 2 ? 0x41201a : 0x361b16,
    );
  }
  // fabric wrapped on an irregular slant, contrast woven borders
  for (const [a, h, w, col] of [
    [1471, 42, 0, red],
    [1473, 3, 2, 0xff7a39],
    [1506, 3, 2, 0xf34d27],
    [1480, 6, 3, 0xb11b16],
  ]) {
    form(
      hair,
      grid(64, 5, (u, v) => {
        const t = u * tau,
          r = 166 + w + 3 * Math.sin(v * pi);
        return [
          Math.sin(t) * r,
          a + v * h - 19 + 16 * Math.cos(t) + 5 * Math.sin(t * 2),
          Math.cos(t) * (r + 7) - 10,
        ];
      }),
      col,
    );
  }
  for (const s of [-1, 1]) {
    oval(hair, 0x7b3627, s * 10, 1388, 147, 3.6, 2, 3);
    for (let j = 0; j < 8; j++) {
      const x = 35 + rand() * 46,
        y = 1388 + rand() * 16;
      oval(
        hair,
        0xae583b,
        s * x,
        y,
        132 - 0.002 * x * x,
        1 + rand() * 0.8,
        1,
        1.2,
        6,
      );
    }
  }
  oval(hair, red, -108, 1464, -136, 25, 24, 24);
  bake(hair);
  const knot = group(head, -108, 1464, -136);
  knot.name = "ties";
  for (let i = 0; i < 2; i++)
    form(
      knot,
      grid(6, 15, (u, v) => [
        -v * (i ? 192 : 135),
        u * 26 -
          v * (i ? 57 : 123) +
          9 * Math.sin(v * 6) -
          Math.abs(u - 0.5) * 17 * v ** 6,
        -v * 81 + 6 * Math.sin(u * 5 + v * 8),
      ]),
      i ? 0xe23722 : 0xad1b11,
    );
  const belt = rig(b.hips);
  rod(belt, 0x653a20, [0, 860, 0], [0, 901, 0], 151, 148, 40).scale.z = 0.73;
  block(belt, gold, 0, 881, 110, 42, 34, 7, 3);
  block(belt, dark, 0, 881, 115, 31, 24, 6, 2);
  bake(belt);
  const body = rig(b.chest);
  for (let n = 0; n < 3; n++)
    form(
      body,
      grid(56, 8, (u, v) => {
        const a = tau * u,
          r = 87 + 13 * Math.sin(v * pi) + n * 9;
        return [
          r * Math.sin(a),
          1289 -
            19 * n -
            v * 59 -
            (19 + n * 21) * Math.max(0, Math.cos(a)) ** 4 +
            6 * Math.sin(a * 2 + v),
          r * 1.37 * Math.cos(a),
        ];
      }),
      [0xc8261b, 0xef3d21, 0xb51912][n],
    );
  for (const s of [-1, 1]) {
    const path = [
      [s * 100, 916, -101],
      [s * 120, 1165, -110],
      [s * 135, 1240, -32],
      [s * 136, 1240, 51],
      [s * 110, 1138, 95],
      [s * 124, 960, 66],
      [s * 121, 931, -87],
    ];
    curve(body, 0x673420, path, 19, 10, 28);
    block(body, gold, s * 113, 1055, 103, 38, 23, 10, 4);
    block(body, dark, s * 113, 1056, 109, 28, 12, 5, 2);
    const arm = rig(b["wrist" + (s > 0 ? "L" : "R")]);
    [teal, gold, red, 0x373026, teal].forEach((c, i) =>
      rod(
        arm,
        c,
        [s * 230, 687 + i * 6, 0],
        [s * 230, 693 + i * 6, 0],
        31 + (i % 2) * 3,
      ),
    );
    bake(arm);
    const foot = rig(b["ankle" + (s > 0 ? "L" : "R")]);
    const xx = s * 87;
    block(foot, 0x4f3526, xx, 11, 56, 103, 24, 235, 12);
    block(foot, 0x0d6865, xx, 20, 55, 104, 12, 234, 6);
    for (const [height, z] of [
      [79, 89],
      [95, 47],
    ])
      for (let j = -1; j < 2; j++)
        curve(
          foot,
          teal,
          [
            [xx - 44, 23, z + 7 * j],
            [xx - 39, height - 16, z + 7 * j],
            [xx, height, z + 7 * j],
            [xx + 39, height - 16, z + 7 * j],
            [xx + 44, 23, z + 7 * j],
          ],
          5,
        );
    curve(
      foot,
      0x107678,
      [
        [xx - 44, 22, 64],
        [xx - 35, 67, -28],
        [xx, 65, -54],
        [xx + 35, 67, -28],
        [xx + 44, 22, 64],
      ],
      9,
    );
    bake(foot);
  }
  block(body, 0x6b321b, 0, 1045, -145, 291, 340, 162, 51);
  block(body, 0xa35326, 0, 1051, -199, 276, 305, 96, 40);
  block(body, 0xc67432, 0, 1128, -234, 277, 142, 65, 30);
  block(body, 0x82411e, 0, 970, -245, 210, 101, 47, 22);
  for (let i of [-1, 1]) {
    block(body, 0x5b2a18, i * 85, 1103, -267, 26, 199, 12, 6);
    block(body, gold, i * 85, 1064, -276, 35, 36, 10, 4);
    block(body, dark, i * 85, 1064, -283, 25, 24, 5, 2);
    for (let j = 0; j < 6; j++)
      block(body, 0xffc46b, i * 85, 1000 + j * 8, -275, 4, 4, 3);
  }
  oval(body, 0xffcb73, 0, 1134, -270, 30, 30, 7);
  oval(body, 0x176167, 0, 1134, -276, 23, 23, 5);
  block(body, gold, 0, 1134, -281, 19, 19, 4).rotation.z = 0.785;
  rod(body, 0x13aaa1, [-186, 1240, -172], [186, 1240, -172], 60, 60, 28);
  for (const s of [-1, 1]) {
    rod(body, dark, [s * 98, 1240, -172], [s * 122, 1240, -172], 64, 64, 24);
    for (let i = 0; i < 3; i++)
      rod(
        body,
        0x117778,
        [s * 186, 1240, -172],
        [s * 188, 1240, -172],
        49 - i * 17,
        49 - i * 17,
        28,
      ).position.x += s * i * 2;
    curve(
      body,
      0x70e0c2,
      Array.from({ length: 51 }, (_, i) => [
        s * 194,
        1240 + Math.cos(i * 0.32) * i,
        -172 + Math.sin(i * 0.32) * i,
      ]),
      3,
      5,
      56,
    );
  }
  for (let i = 0; i < 4; i++) oval(body, 0x85502d, 0, 960 + 45 * i, 102, 5);
  bake(body);
}
function coat(b: Actor["b"], head: T.Group, skin: Actor["skin"]) {
  const details = group(head),
    ch = rig(b.ruff);
  const nose = block(details, 0x281e20, 0, 519, 490, 82, 55, 48, 24);
  nose.rotation.x = 0.15;
  for (const s of [-1, 1]) {
    oval(details, 0x130f11, 25 * s, 519, 511, 9, 6, 5);
    for (let j = 0; j < 3; j++)
      oval(
        details,
        0x995134,
        s * (28 + j * 7),
        489 - (j % 2) * 7,
        488 - j * 5,
        2.2,
      );
  }
  bake(details);
  const collar = rod(ch, teal, [0, 414, 197], [0, 449, 215], 123, 121, 36);
  collar.scale.x = 1.03;
  oval(ch, gold, 0, 376, 324, 31, 32, 9);
  oval(ch, 0xc27926, 0, 376, 333, 22, 23, 4);
  block(ch, gold, 0, 375, 338, 20, 20, 4).rotation.z = pi / 4;
  bake(ch);
  // Groom short directional tufts in bind space. Roots inherit skin, no transparent shells.
  const geo = skin.geometry,
    a = geo.attributes,
    verts: number[] = [],
    norm: number[] = [],
    col: number[] = [],
    joints: number[] = [],
    weights: number[] = [];
  const rand = random(17);
  for (let i = 0; i < a.position.count; i++) {
    const p = V().fromBufferAttribute(a.position, i),
      n = V().fromBufferAttribute(a.normal, i);
    const ear = Math.abs(p.x) > 0.129 && p.y > 0.415;
    const length =
      (ear ? 0.021 : p.y > 0.48 ? 0.008 : p.y < 0.15 ? 0.005 : 0.018) *
      (0.55 + rand() * 0.6);
    const dir = V(p.x * 0.31, -0.48, p.z > 0.26 ? -0.45 : -0.81);
    if (p.z < -0.32) dir.set(0, 1, -0.34);
    dir.addScaledVector(n, -n.dot(dir)).normalize();
    const w = V()
      .crossVectors(n, dir)
      .multiplyScalar(length * 0.22);
    for (const [offset, k] of [
      [w, 0.94],
      [w.clone().negate(), 0.96],
      [dir.multiplyScalar(length).addScaledVector(n, length * 0.33), 1.19],
    ] as const) {
      verts.push(...offset.clone().add(p).toArray());
      norm.push(...n.toArray());
      col.push(
        ...V().fromBufferAttribute(a.color, i).multiplyScalar(k).toArray(),
      );
      joints.push(
        ...new T.Vector4()
          .fromBufferAttribute(a.skinIndex as T.BufferAttribute, i)
          .toArray(),
      );
      weights.push(
        ...new T.Vector4()
          .fromBufferAttribute(a.skinWeight as T.BufferAttribute, i)
          .toArray(),
      );
    }
  }
  const g = new T.BufferGeometry();
  for (const [k, v, size] of [
    ["position", verts, 3],
    ["normal", norm, 3],
    ["color", col, 3],
    ["skinIndex", joints, 4],
    ["skinWeight", weights, 4],
  ] as const)
    g.setAttribute(k, new T.Float32BufferAttribute(v, size));
  const m = new T.SkinnedMesh(
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 1,
    }),
  );
  m.bind(skin.skeleton, skin.bindMatrix);
  skin.parent!.add(m);
  m.frustumCulled = false;
}
