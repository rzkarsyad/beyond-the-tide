import { paddleProp } from "./world";
import * as T from "three";
import { Actor } from "./cast";
import { V, group, rad, block, rod, oval, clamp } from "./form";
import { actions, Action, pose, pup, duration, Frame } from "./motion";
export function laboratory(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  renderer: T.WebGLRenderer,
  K: Actor,
  D: Actor,
  fruit: T.Group,
  sun: T.DirectionalLight,
) {
  const paddling = paddleProp(scene, K);
  const ui = document.querySelector("main")!;
  scene.background = new T.Color(0x9eafb5);
  const ground = block(scene, 0x8e9ea2, 0, -0.052, 0, 100, 0.1, 100);
  const grid = new T.GridHelper(12, 48, 0x50636b, 0x768b94);
  scene.add(grid);
  const sk = [K, D].map((a) => new T.SkeletonHelper(a.root));
  scene.add(...sk);
  sk.forEach((s) => {
    (s.material as T.Material).depthTest = false;
    s.renderOrder = 8;
  });
  const AX = group(scene);
  for (const a of [K, D])
    for (const b of Object.values(a.b)) {
      const ax = new T.AxesHelper(0.05);
      ax.userData.b = b;
      AX.add(ax);
    }
  const pole = group(scene);
  const bar = group(scene);
  for (let i = 0; i < 8; i++)
    rod(
      bar,
      0x925531,
      [-0.45, 0.26 * i, 0.317],
      [0.45, 0.26 * i, 0.317],
      0.019,
    );
  const deck = block(scene, 0x9d6342, 0, -0.084, 0, 1.8, 0.16, 2.6);
  const pool = block(
    scene,
    new T.MeshPhongMaterial({
      color: 0x23bece,
      transparent: true,
      opacity: 0.32,
    }),
    0,
    -0.016,
    0,
    9,
    0.03,
    9,
  );
  const target = oval(pole, 0xe24126, 0, 0, 0, 0.018);
  const ping = oval(pole, 0xf6df45, 0, 0, 0, 0.013);
  const dots = [0, 1].map(() => oval(pole, 0x007c93, 0, 0, 0, 0.016));
  const views = [
    "Full body",
    "Face",
    "Hair",
    "Hand",
    "Shoulder",
    "Elbow",
    "Foot",
    "Pip",
    "Muzzle",
    "Pair",
    "Contact",
    "Fruit",
    "Wrist",
  ];
  const sel = (id: string, values: string[]) =>
    '<select id="' +
    id +
    '">' +
    values.map((v) => "<option>" + v + "</option>").join("") +
    "</select>";
  ui.innerHTML =
    '<aside id="lab" style="position:absolute;inset:10px auto auto 10px;width:220px;background:#142d35e6;padding:14px;font:13px/1.7 system-ui;max-height:96vh;overflow:auto;color:white"><b>BEYOND THE TIDE · LAB</b><br>' +
    sel("act", [...actions]) +
    sel("angle", views) +
    "<br>" +
    sel("light", ["Studio", "Sun", "Side"]) +
    sel("speed", ["1×", "0.5×", "0.25×", "2×"]) +
    '<br><button id="stop">Play / stop</button><button id="back">−1</button><button id="next">+1</button><br>Time <input type="range" min="0" max="1000" value="0" id="timeline"><br>Orbit <input type="range" min="-180" max="180" value="0" id="yaw"><br>Tilt <input type="range" min="-45" max="89" value="5" id="elev"><br>Smile <input type="range" min="0" max="1" step=".02" value="0" id="smile"><br>Gaze <input type="range" min="-1" max="1" step=".02" value="0" id="gaze"><br>' +
    [
      "Skeleton",
      "Axes",
      "Markers",
      "Disable IK",
      "No fingers",
      "No secondary",
      "Blink",
      "Neutral",
      "Joint list",
    ]
      .map(
        (v, i) =>
          '<label><input type="checkbox" id="c' + i + '">' + v + "</label> ",
      )
      .join("") +
    '<div id="stats"></div><small>H to hide · drag to orbit · wheel to zoom</small></aside>';
  const el = (id: string) => document.getElementById(id) as HTMLInputElement,
    check = (i: number) => el("c" + i).checked;
  let active = true,
    phase = 0,
    zoom = 1,
    last = performance.now(),
    then = last;
  el("stop").onclick = () => (active = !active);
  el("back").onclick = () => {
    active = false;
    phase = (phase + 1 - 1 / 60) % 1;
  };
  el("next").onclick = () => {
    active = false;
    phase = (phase + 1 / 60) % 1;
  };
  el("timeline").oninput = () => {
    active = false;
    phase = +el("timeline").value / 1000;
  };
  el("angle").onchange = () => (zoom = 1);
  onkeydown = (e) => {
    if (e.code === "KeyH") ui.hidden = !ui.hidden;
  };
  renderer.domElement.onwheel = (e) =>
    (zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.25, 3));
  renderer.domElement.onpointermove = (e) => {
    if (e.buttons) {
      el("yaw").value = String(+el("yaw").value + e.movementX * 0.5);
      el("elev").value = String(+el("elev").value + e.movementY * 0.4);
    }
  };
  function apply(A: Action, k: number) {
    const f: Frame = {
      action: A,
      time: k * (duration[A] || 2),
      phase: k,
      ik: !check(3),
      fingers: !check(4),
      secondary: !check(5),
      face: +el("smile").value || undefined,
      gaze: +el("gaze").value,
      blink: check(6) ? 1 : undefined,
    };
    const wet = ["Tread", "Swim", "Dive"].includes(A);
    K.root.position.set(
      A === "Paddle" ? 0.46 : 0,
      A === "Jump" ? Math.max(0, 1.96 * (k - 0.185) * (0.69 - k) * 3.3) : 0,
      0,
    );
    const pet = A === "Pet" || A === "Feed";
    D.root.position.set(
      pet ? 0.245 : -0.75,
      wet ? -0.36 : 0,
      pet ? (A === "Feed" ? 1.055 : 0.88) : 0,
    );
    D.root.rotation.y = pet ? Math.PI : 0;
    K.root.visible = !["Pip", "Muzzle"].includes(el("angle").value);
    D.root.visible =
      pet || ["Pair", "Pip", "Muzzle"].includes(el("angle").value);
    pup(D, f);
    pose(K, D, fruit, f);
    paddling(A);
    return f;
  }
  function render(A: Action, k: number, y = 0, view = "Full body", tilt = 5) {
    el("angle").value = view;
    const f = apply(A, k);
    sk.forEach((m, i) => (m.visible = check(0) && (!i || D.root.visible)));
    AX.visible = check(1);
    pole.visible = check(2);
    if (AX.visible)
      AX.children.forEach((o) => {
        const b = o.userData.b;
        b.getWorldPosition(o.position);
        b.getWorldQuaternion(o.quaternion);
      });
    bar.visible = A === "Climb";
    deck.visible = ["Sit", "Paddle"].includes(A);
    pool.visible = ["Swim", "Dive", "Tread"].includes(A);
    ground.visible = grid.visible = !pool.visible && !deck.visible;
    for (const a of [K, D]) {
      if (a.skin.material.vertexColors === check(7)) {
        a.skin.material.vertexColors = !check(7);
        a.skin.material.needsUpdate = true;
      }
    }
    const b = K.b,
      W = b.wristL;
    const at = (bone: string, x = 0, y = 0, z = 0) =>
      b[bone].localToWorld(V(x, y, z));
    const locations: Record<string, [T.Vector3, number]> = {
      "Full body": [
        V(0, pool.visible ? -0.32 : deck.visible ? 0.45 : 0.88, 0),
        A === "Jump" ? 4.1 : 3.42,
      ],
      Face: [at("head", 0, 0.12, 0.035), 0.89],
      Hair: [at("head", 0, 0.2, 0), 0.84],
      Hand: [at("wristL", 0, -0.076), 0.49],
      Wrist: [at("wristL"), 0.56],
      Shoulder: [at("armL"), 0.85],
      Elbow: [at("elbowL"), 0.62],
      Foot: [at("ankleL", 0, 0, 0.06), 0.73],
      Pip: [D.root.localToWorld(V(0, 0.36, 0)), 2.04],
      Muzzle: [D.b.skull.localToWorld(V(0, 0.035, 0.035)), 0.94],
      Pair: [V(-0.14, 0.74, 0.24), 3.55],
      Contact: [at("wristL", 0, -0.066, 0), 1.1],
      Fruit: [fruit.getWorldPosition(V()), 0.7],
    };
    const [focus, l] = locations[view];
    target.position.copy(at("wristL", -0.02, -0.069));
    ping.position.copy(D.b.skull.localToWorld(V(0, 0.16, 0.016)));
    dots.forEach((m, i) =>
      m.position.copy(at("ankle" + (i ? "R" : "L"), 0, -0.085, 0.01)),
    );
    camera.position
      .copy(
        V(0, 0, l * zoom).applyEuler(
          new T.Euler(-tilt * rad, y * rad, 0, "YXZ"),
        ),
      )
      .add(focus);
    camera.lookAt(focus);
    sun.position.set(
      ...((el("light").value === "Side"
        ? [6, 1, 0]
        : el("light").value === "Sun"
          ? [-3, 5, -2]
          : [4, 6, 4]) as [number, number, number]),
    );
    renderer.render(scene, camera);
    const bones = [...Object.values(K.b), ...Object.values(D.b)];
    const viewSpeed = A === "Run" ? 4.02 : A === "Walk" ? 1.16 : 0;
    const foot = at("ankleL", 0, -0.085).y;
    const text =
      "\nStride weight " +
      (f.move ?? +(viewSpeed > 0)) +
      " · " +
      viewSpeed +
      " m/s\nLeft heel " +
      (foot * 1000).toFixed(1) +
      " mm · " +
      (f.ik ? "IK on" : "Authored only");
    el("stats").innerText =
      A +
      "  " +
      k.toFixed(3) +
      " · " +
      bones.length +
      " joints\n" +
      renderer.info.render.triangles +
      " triangles · " +
      renderer.info.render.calls +
      " calls" +
      text +
      "\nKnee 0–144° · elbow 0–147°" +
      (check(8)
        ? "\n" +
          bones
            .map(
              (b) =>
                b.name + " " + (b.position.length() * 1000).toFixed(1) + " mm",
            )
            .join("\n")
        : "");
  }
  function tick(t: number) {
    const A = el("act").value as Action;
    if (active)
      phase =
        (phase +
          (Math.min(0.1, (t - last) / 1000) * parseFloat(el("speed").value)) /
            (duration[A] || 3)) %
        1;
    last = t;
    el("timeline").value = "" + phase * 1000;
    render(A, phase, +el("yaw").value, el("angle").value, +el("elev").value);
    if (!location.search.includes("test")) requestAnimationFrame(tick);
  }
  tick(last);
  Object.assign(window, { ready: true, render, apply, K, D, fruit });
}
