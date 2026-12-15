import "./ui.css";
import * as T from "three";
import { inject } from "@vercel/analytics";
import { cast } from "./cast";
import { snack } from "./motion";
import { laboratory } from "./lab";
import { Game, settings } from "./game";
import { world } from "./world";
import { Soundscape } from "./audio";
import { interfaceFor } from "./ui";
import { V } from "./form";

// Initialize Vercel Web Analytics
inject();

async function start() {
  const args = new URLSearchParams(location.search),
    lab = args.has("lab"),
    test = args.has("test");
  const R = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, innerWidth / innerHeight, 0.019, 250);
  document.body.prepend(R.domElement);
  const adjust = () => {
    const limit = lab
      ? 1
      : Math.min([0.68, 1, 1.6][settings.quality], devicePixelRatio);
    R.setPixelRatio(limit);
    R.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    if (!lab) R.shadowMap.enabled = settings.quality > 0;
  };
  adjust();
  addEventListener("resize", adjust);
  const sun = new T.DirectionalLight(0xffedd6, 2.1);
  sun.position.set(4, 6, 4);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xc5bbbc, 1.81));
  const [K, D] = await Promise.all([cast("Kai"), cast("Pip")]);
  scene.add(K.root, D.root);
  const fruit = snack(K);
  if (lab) {
    document.getElementById("load")?.remove();
    laboratory(scene, camera, R, K, D, fruit, sun);
    return;
  }
  const g = new Game(),
    audio = new Soundscape();
  const render = world(scene, camera, R, g, K, D, fruit, sun);
  adjust();
  const ui = interfaceFor(g, audio, R.domElement);
  let last = performance.now(),
    acc = 0,
    save = 0,
    titleTime = 1,
    previous = "",
    wasMounted = false;
  function draw(dt: number, force = false) {
    const page = g.page;
    if (page === "play") {
      acc += dt;
      while (acc >= 1 / 90) {
        g.step(1 / 90);
        acc -= 1 / 90;
      }
      save += dt;
      if (save > 6) {
        save = 0;
        g.save();
      }
      ui.hud();
    } else if (page === "opening") {
      g.intro += dt;
      if (g.intro >= 5.5) ui.close();
    } else if (page === "photo") {
      const x = +g.keys.has("KeyD") - +g.keys.has("KeyA"),
        z = +g.keys.has("KeyW") - +g.keys.has("KeyS");
      g.photo
        .addScaledVector(V(x, 0, -z).applyAxisAngle(V(0, 1), g.orbit), dt * 3.4)
        .clampLength(0, 10);
    }
    if (page === "menu" && !settings.reduced) titleTime += dt;
    const time =
      page === "menu" ||
      page === "opening" ||
      page === "reset" ||
      (g.back === "menu" && ["settings", "credits"].includes(page))
        ? titleTime + g.intro
        : g.time;
    if (
      force ||
      previous !== page ||
      ["menu", "play", "opening", "photo"].includes(page)
    )
      render(time, dt, force || previous !== page || wasMounted !== g.mounted);
    previous = page;
    wasMounted = g.mounted;
    audio.update(g);
  }
  function loop(now: number) {
    if (document.hidden) {
      last = now;
      requestAnimationFrame(loop);
      return;
    }
    const dt = Math.max(0, Math.min(0.18, (now - last) * 0.001));
    last = now;
    draw(dt);
    requestAnimationFrame(loop);
  }
  draw(0, true);
  if (!test) requestAnimationFrame(loop);
  else
    Object.assign(window, {
      g,
      draw: () => draw(0, true),
      renderer: R,
      camera,
      ui,
      audio,
      simulate: (s: number) => {
        for (let i = 0; i < Math.round(s * 90); i++)
          if (g.page === "play") g.step(1 / 90);
        draw(0, true);
      },
    });
  document.getElementById("load")?.remove();
  Object.assign(window, { ready: true });
  onpagehide = () => {
    if (g.page === "play") g.save();
  };
}
start().catch((err) => {
  console.error(err);
  document.getElementById("load")!.textContent =
    "Could not start the adventure. Please enable WebGL 2 and reload.";
});
