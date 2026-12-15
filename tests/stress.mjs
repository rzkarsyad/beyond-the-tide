import assert from "node:assert/strict";
import { Game, valid } from "../src/game";
globalThis.localStorage = { setItem: () => {} };
let counter = 0;
for (const hz of [30, 60, 120]) {
  const g = new Game();
  g.page = "play";
  function tick(seconds, keys = []) {
    g.keys = new Set(keys);
    for (let i = 0; i < Math.round(seconds * hz); i++) {
      g.step(1 / hz);
      const f = g.frame();
      assert(valid(g.data()));
      for (let v of [
        f.phase,
        g.oxygen,
        g.air,
        g.speed,
        g.dogSpeed,
        ...g.velocity.toArray(),
        ...f.ankles,
      ])
        assert(Number.isFinite(v));
      assert(g.oxygen >= 0 && g.oxygen <= 1 && g.air >= 0);
      counter++;
    }
  }
  tick(0.5);
  const base = g.p.clone();
  tick(0.5, ["KeyS"]);
  assert(g.p.z > base.z);
  tick(0.5, ["KeyW", "KeyD"]);
  assert(g.p.x > base.x);
  tick(0.75, ["KeyA", "KeyC"]);
  tick(0.5, []);
  g.press("Space");
  tick(0.4);
  assert(g.air > 0.1);
  g.press("KeyR");
  assert(g.task === "Jump");
  tick(1);
  assert(g.air === 0 && g.task === null);
  g.press("KeyF");
  tick(0.05);
  tick(0.3, ["KeyW"]);
  assert(!g.task);
  g.press("KeyX");
  tick(0.35);
  tick(0.2, ["KeyA"]);
  assert(!g.task);
  g.press("KeyG");
  tick(1);
  assert(g.call > 0);
  for (let j = 0; j < 15; j++) {
    g.press("Space");
    tick(0.51, ["KeyW", "ShiftLeft"]);
    tick(0.75, ["KeyS"]);
  }
  for (let i = 0; i < 640; i++) {
    if (i % 9 === 0) g.press("Space");
    tick(
      0.25,
      [
        [
          ["KeyW"],
          ["KeyA", "ShiftLeft"],
          ["KeyS"],
          ["KeyD", "KeyW"],
          [],
          ["KeyD", "KeyC"],
          ["KeyA", "KeyS"],
        ][i % 7],
        ["KeyQ"],
        ["Space"],
      ][i % 3],
    );
  }
  // Point checks for dock and water state changes.
  g.restore({ ...new Game().data(), p: [1.86, 0.59, -1] });
  tick(0.5, ["KeyW"]);
  assert(!g.swimming && g.p.y === 0.59);
  g.p.set(0, 0, -28);
  tick(1.53, ["KeyQ"]);
  assert(g.swimming && g.dive > 1.5);
  tick(52);
  assert(g.dive < 0.4);
  tick(1, ["Space"]);
  assert(g.dive === 0);
  const v = g.data();
  const h = new Game();
  assert(h.restore(v));
  assert(h.dive === g.dive && h.stage === g.stage);
  for (const bad of [
    null,
    {},
    { ...v, p: [1, Infinity, 2] },
    { ...v, dive: 99 },
    { ...v, stage: -1 },
    { ...v, apples: "5" },
    { ...v, wheels: [1, 2, 99] },
    { ...v, v: 2 },
  ])
    assert(!h.restore(bad));
  console.log(hz, "Hz stress passed");
}
console.log(counter, "simulation steps");
