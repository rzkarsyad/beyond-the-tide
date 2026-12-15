import { Game, valid } from "../src/game";
import assert from "node:assert/strict";
globalThis.localStorage = { setItem: (k, v) => JSON.parse(v) };
for (const rate of [30, 60, 120]) {
  const g = new Game();
  g.page = "play";
  const step = (sec, ...keys) => {
    g.keys = new Set(keys);
    for (let i = 0; i < sec * rate; i++) g.step(1 / rate);
  };
  function near(z) {
    let i = 0;
    while (g.p.z > z && i++ < rate * 18) step(1 / rate, "KeyW", "ShiftLeft");
    step(0.55);
  }
  const e = () => {
    console.log(
      g.p.toArray().map((n) => n.toFixed(1)),
      g.stage,
      g.prompt,
    );
    g.press("KeyE");
  };
  step(0.15);
  for (let key of ["Space", "KeyF", "KeyB", "KeyR"]) {
    g.press(key);
    step(6);
    assert(!g.task);
  }
  assert.equal(g.apples, 1);
  near(2.26);
  e();
  near(-0.73);
  e();
  assert(g.mounted);
  near(-25.55);
  e();
  assert(g.swimming);
  step(1.38, "KeyQ");
  e();
  assert.equal(g.page, "clue");
  g.page = "play";
  step(2, "Space");
  near(-45.4);
  e();
  assert.equal(g.page, "puzzle");
  [0, 0, 2].forEach((i) => g.dial(i));
  step(0.44, "KeyA", "ShiftLeft");
  near(-50.6);
  step(0.5, "KeyD", "ShiftLeft");
  e();
  assert.equal(g.stage, 6);
  const h = new Game();
  assert(valid(g.data()) && h.restore(g.data()) && h.stage === 6);
  assert(!h.restore({ ...g.data(), stage: 9 }));
  assert(!h.restore({ v: 1 }));
  console.log(rate, "route passed");
}
