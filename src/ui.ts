import {
  Game,
  Page,
  objectives,
  clues,
  settings,
  settingsKey,
  saved,
  valid,
  dist,
  reef,
  solution,
  symbols,
  stateKey,
  dir,
} from "./game";
import { Soundscape } from "./audio";
import { paths } from "./discovery";
import { clamp, pi, V } from "./form";
const drawings: Record<string, string> = {
  compass:
    "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M16.7 7.3L13.6 13.6L7.3 16.7L10.4 10.4Z M10.4 10.4L13.6 13.6",
  gear: "M10 2h4l.62 2.47 2.1.97 2.34-1.23 2.68 3.1-1.53 2.16.52 2.14L23 13l-1.16 3.93-2.61.05-1.55 1.65-.06 2.35L14 22l-1.43-2.09-2.43-.03L8.43 22l-3.36-1.76.3-2.49-1.5-1.85-2.36-.3L1 11.68l2.35-.91.84-2.34L3 6.47l3.07-2.5 2.11 1.35 1.34-.72Z M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0",
  scroll:
    "M6 20a3 3 0 0 1-3-3h13a3 3 0 0 0 3 3H6zM6 17V6a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3h-4m0 14a3 3 0 0 0 2-3V6a2 2 0 0 0-4 0M9 9h7M9 12h6",
  play: "M6 3L21 12L6 21Z",
  bag: "M4 21V10A8 8 0 0 1 20 10V21ZM9 3V1h6v2M7 20v-7h10v7M8 8h8",
  sound: "M2 9h4l6-5v16l-6-5H2z M16 8q4 4 0 8m3-11q7 7 0 14",
  mute: "M2 9h4l6-5v16l-6-5H2z M16 9l6 6m0-6-6 6",
  full: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  close: "M5 5L19 19 M19 5L5 19",
  pause: "M8 4v16M16 4v16",
  book: "M2 4q5-2 10 1 5-3 10-1v16q-5-2-10-1-5-1-10 1z M12 5v14",
  map: "M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17",
  photo: "M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0a4 4 0 1 1 8 0",
  help: "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M9 9a3 3 0 1 1 4 3L12 14 M12 17v.4",
  next: "M4 12h16M14 6l6 6-6 6",
  plus: "M12 4v16M4 12h16",
  home: "M3 11L12 3L21 11M5 10V21H19V10M10 21V14H14V21",
};
export const icon = (key: string | number) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  (typeof key === "number" ? paths[key] : drawings[key]) +
  '"/></svg>';
const crest = `<svg class="crest" viewBox="0 0 210 65" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 46Q33 42 69 47T127 47T209 46M55 53Q67 51 94 55T154 53M86 61Q105 65 125 61"/><path d="M81 43a24 24 0 0 1 48 0Q117 40 104 44T81 43" fill="currentColor"/>${Array.from(
  { length: 15 },
  (_, i) => {
    const a = (i * Math.PI) / 14,
      r = i % 2 ? 35 : 40;
    return (
      '<path d="M' +
      (105 + 29 * Math.cos(a)) +
      " " +
      (43 - 29 * Math.sin(a)) +
      "L" +
      (105 + r * Math.cos(a)) +
      " " +
      (43 - r * Math.sin(a)) +
      '"/>'
    );
  },
).join("")}</svg>`;
const brand =
  '<div class="brand">' +
  crest +
  "<h1><span>Beyond</span><small><i></i>The<i></i></small><strong>Tide</strong></h1><em>Every island hides a story.</em></div>";
const btn = (act: string, label: string, ic = "", style = "") =>
  '<button data-do="' +
  act +
  '" class="' +
  style +
  '" aria-label="' +
  (label || act) +
  '" title="' +
  (label || act) +
  '">' +
  (ic ? icon(ic) : "") +
  (label ? "<span>" + label + "</span>" : "") +
  "</button>";
const panel = (title: string, contents: string, eyebrow = "Beyond the Tide") =>
  '<div class="veil"><section class="panel">' +
  btn("back", "", "close", "close") +
  '<div class="eyebrow">' +
  eyebrow +
  "</div><h2>" +
  title +
  "</h2>" +
  contents +
  "</section></div>";
const key = (k: string) => "<kbd>" + k + "</kbd>";
const control = (k: string, t: string) => "<div>" + key(k) + " " + t + "</div>";
const a11y = (name: string, label: string) =>
  "<label>" +
  label +
  '<input id="' +
  name +
  '" type="checkbox" ' +
  ((settings as any)[name] ? "checked" : "") +
  "></label>";
const icons = (a: number[]) =>
  '<div class="glyphs">' +
  a
    .map((i) => "<div>" + icon(i) + "<small>" + symbols[i] + "</small></div>")
    .join("") +
  "</div>";
function chart(g: Game) {
  const island =
    "M22 380Q35 347 85 361T168 359Q202 332 240 352Q270 356 282 378Q295 411 321 434H26Z";
  const x = (x: number) => 200 + x * 4.9,
    y = (z: number) => 354 + z * 5.1;
  return `<svg viewBox="0 0 400 445" class="chart">
 <rect width="400" height="445" fill="#bbdcd2"/>
 <path d="${island}" stroke="#e2f0d7" stroke-width="14" fill="#91b384"/>
 <path d="M116 53Q162 32 189 71 Q218 83 258 47Q285 49 302 81Q293 110 250 120L178 118Q142 133 112 101Z" fill="#9bb483" stroke="#f8ebcb" stroke-width="9"/>
 <path d="M126 92Q198 -24 274 92" fill="none" stroke="#8f785b" stroke-width="19" stroke-linecap="round"/>
 <g fill="none" stroke="#42948b" stroke-width="2" stroke-dasharray="4 6"><ellipse cx="200" cy="206" rx="60" ry="34"/><path d="M200 340Q143 281 199 207T200 111"/></g>
 <g style="font:italic 18px Lora" fill="#174e51" text-anchor="middle"><text x="200" y="403">Seabreeze Island</text><text x="200" y="268">Coral Garden</text><text x="200" y="23">Giant Arch</text><text x="360" y="42">N</text></g>
 <path d="M360 48L349 87L360 77L371 87Z" fill="#216362"/>
 <g fill="#cf7959">${Array.from({ length: 15 }, (_, i) => '<circle cx="' + (200 + 42 * Math.sin(i * 2.45)) + '" cy="' + (205 + 22 * Math.cos(i * 2.8)) + '" r="' + ((i % 6) + 2) + '"/>').join("")}</g>
 <g transform="translate(${x(g.boat.x)} ${y(g.boat.z)})" stroke="#604735" stroke-width="2" fill="#bd8753"><rect x="-9" y="-10" width="18" height="20"/><path d="M-8 -5H8M-8 0H8M-8 5H8"/></g>
 <g transform="translate(${x(g.p.x)} ${y(g.p.z)}) rotate(${180 - (g.yaw * 180) / pi})"><path d="M0 -14L-9 10L0 6L9 10Z" stroke="#fff" stroke-width="3" fill="#dc5129"/></g></svg>`;
}
export function interfaceFor(
  g: Game,
  audio: Soundscape,
  canvas: HTMLCanvasElement,
) {
  const ui = document.querySelector("main")!;
  let muted = 0,
    old = "",
    hide = false,
    drag = false,
    watermark = 0;
  function settingsPage() {
    return panel(
      "Settings",
      `<label>Volume<input id="volume" type="range" min="0" max="1" step=".01" value="${settings.volume}"></label>
 <label>Camera sensitivity<input id="sensitivity" type="range" min=".25" max="2.5" step=".05" value="${settings.sensitivity}"></label>
 <label>Graphics<select id="quality">${["Light", "Balanced", "High"].map((s, i) => '<option value="' + i + '" ' + (settings.quality === i ? "selected" : "") + ">" + s + "</option>").join("")}</select></label>
 ${a11y("hints", "Show guidance")}${a11y("reduced", "Reduce camera motion")}
 <div class="actions">${saved() ? btn("export", "Export save") : ""}${btn("import", "Import save")}</div><input id="file" hidden type="file" accept=".json"><p id="response" role="status"></p>`,
    );
  }
  function html() {
    const p = g.page,
      save = saved();
    if (p === "menu")
      return (
        '<div class="menu"><div class="mainCol">' +
        brand +
        "<nav>" +
        (save ? btn("load", "Continue", "play", "mainbtn") : "") +
        btn("new", "New Adventure", "compass", save ? "" : "mainbtn") +
        btn("settings", "Settings", "gear") +
        btn("credits", "Credits", "scroll") +
        '</nav></div><div class="utilities">' +
        btn("Sound", "", settings.volume ? "sound" : "mute", "circle") +
        btn("Fullscreen", "", "full", "circle") +
        "</div></div>"
      );
    if (p === "opening")
      return (
        '<div class="intro">' +
        brand +
        "</div>" +
        btn("skip", "Skip  ↵", "", "skip")
      );
    if (p === "settings") return settingsPage();
    if (p === "credits")
      return panel(
        "Credits",
        "<p>An original adventure with Kai &amp; Pip, based on your <em>Beyond the Tide</em> game brief.</p><p>Game, character sculptures, animation, shaders and original music created for this project with Codex.</p><p>Built with Three.js, Web Audio and TypeScript. Typeset in Cinzel, Lora and Nunito Sans.</p>" +
          btn("back", "Return", "", "primary"),
        "Seabreeze Island",
      );
    if (p === "reset")
      return panel(
        "Start again?",
        "<p>A new adventure will replace the local journey. Export your save from Settings to keep a copy.</p>" +
          btn("begin", "Start new adventure", "", "primary") +
          btn("back", "Keep my journey"),
      );
    if (p === "pause")
      return panel(
        "Paused",
        '<div class="stack">' +
          btn("play", "Resume", "play", "primary") +
          btn("journal", "Journal", "book") +
          btn("help", "Controls", "help") +
          btn("settings", "Settings", "gear") +
          btn("home", "Save and return to title", "home") +
          "</div>",
        g.loc,
      );
    if (p === "help")
      return panel(
        "Controls",
        '<div class="help">' +
          [
            ["W A S D", "Move or steer"],
            ["Shift", "Run"],
            ["Drag", "Orbit camera"],
            ["Scroll", "Zoom"],
            ["Space", "Jump or surface"],
            ["Ctrl / Q", "Dive"],
            ["E", "Interact or board"],
            ["G", "Call Pip"],
            ["F", "Pet Pip"],
            ["B", "Feed Pip"],
            ["R", "Eat a mango"],
            ["X", "Sit or stand"],
            ["J", "Journal"],
            ["M", "Map"],
            ["I", "Inventory"],
            ["P", "Photo mode"],
            ["Esc", "Pause or return"],
          ]
            .map(([k, v]) => control(k, v))
            .join("") +
          "</div>",
      );
    if (p === "bag")
      return panel(
        "Satchel",
        "<p>" +
          g.apples +
          " ripe mango" +
          (g.apples === 1 ? "" : "es") +
          " · " +
          key("R") +
          " Eat &nbsp; " +
          key("B") +
          " Feed Pip</p>" +
          (g.stage
            ? "<p>Sun disc · Its gold rim is worn smooth by sea crossings.</p>"
            : "") +
          (g.shell ? "<p>Rose conch · A souvenir of the home shore.</p>" : "") +
          (g.stage === 6
            ? "<p>Navigator’s compass · A needle that points home.</p>"
            : "") +
          "<p>Find fresh mangoes on the village path.</p>",
        "Inventory",
      );
    if (p === "journal")
      return panel(
        "Explorer’s journal",
        "<h3>" +
          objectives[g.stage] +
          "</h3><p>" +
          clues[g.stage] +
          "</p><hr><p>At first light, Pip went racing down to the water. By the time I caught up, his paws were gold with sand.</p>" +
          (g.stage
            ? "<p>There’s a sun cut into the disc. I’ve seen it once before, above the old sea gate.</p>"
            : "") +
          (g.stage >= 4
            ? "<p>The marks on the sunken tablet, from left to right.</p>" +
              icons(solution)
            : "") +
          (g.stage === 6
            ? "<p>The islanders set a compass here for anyone who lost the sea road. Even after all these years, the needle still points to our beach.</p>"
            : "") +
          btn("map", "Open map", "map", "primary"),
        "Day one · The sea road",
      );
    if (p === "map")
      return panel(
        "Sapphire Sound",
        chart(g) +
          "<small>Red arrow shows your heading. The brown marker is your raft.</small>",
        "Chart of the crossing",
      );
    if (p === "clue")
      return panel(
        "The reef tablet",
        "<p>Three marks catch the light. Below them a line reads, “The tide keeps the order of the sky.”</p>" +
          icons(solution) +
          "<p>Kai copies the sequence into the journal.</p>" +
          btn("play", "Return to the reef", "", "primary"),
        "Discovery · Coral Garden",
      );
    if (p === "puzzle")
      return panel(
        "The tide gate",
        '<p>Turn each stone to match the tablet, from left to right.</p><div class="dials">' +
          g.wheels
            .map(
              (v, i) =>
                '<button data-do="rotate' +
                i +
                '" aria-label="Turn wheel ' +
                (i + 1) +
                '">' +
                icon(v) +
                "<small>" +
                symbols[v] +
                "</small></button>",
            )
            .join("") +
          "</div><details><summary>Read the journal entry</summary>" +
          icons(solution) +
          "</details><p>Click a wheel or press 1, 2, or 3.</p>",
        "Giant Arch",
      );
    if (p === "ending")
      return panel(
        "The sea road",
        "<p>Inside the chest is a brass compass, and beneath it, a note.</p><blockquote>We built the arches so that even on the longest crossing, our children could find their way home.</blockquote><p>The needle turns toward Seabreeze. Pip is already on his way.</p>" +
          btn("play", "Keep exploring", "compass", "primary"),
        "Treasure found · Chapter complete",
      );
    if (p === "photo")
      return hide
        ? ""
        : '<div class="photo"><b>Photo mode</b> &nbsp; Drag to orbit · Scroll to zoom · WASD to pan · H to hide ' +
            btn("capture", "Save photo", "photo") +
            btn("back", "", "close") +
            "</div>";
    return (
      '<div id="hud"><div class="top"><div><div class="eyebrow">' +
      g.loc +
      '</div><div id="goal"></div></div><div>' +
      btn("map", "", "map", "circle") +
      btn("journal", "", "book", "circle") +
      btn("pause", "", "pause", "circle") +
      '</div></div><div id="notice"></div><div id="prompt"></div><div id="guide"></div><div id="air"></div></div>'
    );
  }
  function refresh() {
    ui.innerHTML = html();
    old = "";
    if (g.page === "play") hud();
  }
  function hud() {
    if (g.page !== "play") return;
    const prompt = g.prompt;
    let hint = "";
    if (g.task) hint = g.task === "Sit" ? control("X", "Stand") : "";
    else if (g.mounted)
      hint = control("W S", "Paddle") + control("A D", "Steer");
    else if (g.swimming)
      hint =
        control("Q / Ctrl", "Dive") +
        control("Space", "Surface") +
        (g.stage === 3 ? control("E", "Read near the stone") : "");
    else if (g.hintTime < 10 && g.stage === 0)
      hint =
        control("W A S D", "Move") +
        control("Drag", "Look") +
        control("Shift", "Run") +
        control("Space", "Jump");
    else if (dist(g.p, g.dog) < 2.35 && g.dry)
      hint =
        control("F", "Pet Pip") +
        control("B", "Feed") +
        control("R", "Eat") +
        control("J", "Journal");
    else
      hint =
        control("G", "Call Pip") +
        control("M", "Map") +
        control("J", "Journal");
    const text = g.notice > 0 ? g.message : "",
      goal =
        g.stage === 3 && dist(g.p, reef) > 6
          ? "Find the bubbles in Coral Garden"
          : objectives[g.stage];
    const cur = [
      hint,
      prompt,
      g.loc,
      text,
      goal,
      g.dive > 0.3 ? Math.round(g.oxygen * 100) : "",
    ].join("");
    if (old === cur) return;
    old = cur;
    const set = (id: string, v: string) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = v;
    };
    set("goal", settings.hints ? goal : "");
    const where = ui.querySelector(".eyebrow");
    if (where) where.textContent = g.loc;
    set("guide", settings.hints ? hint : "");
    set("prompt", prompt ? control("E", prompt) : "");
    set("notice", text);
    set(
      "air",
      g.dive > 0.32
        ? '<small>Oxygen</small> <meter min="0" max="1" value="' +
            g.oxygen +
            '"></meter>'
        : "",
    );
  }
  function to(p: Page) {
    g.back = g.page;
    g.setPage(p);
  }
  function close() {
    if (g.page === "menu") return;
    if (g.page === "opening") {
      g.intro = 0;
      g.step(0.016);
      g.save();
      g.setPage("play");
    } else if (["settings", "credits", "help"].includes(g.page))
      g.setPage(g.back);
    else if (g.page === "reset") g.setPage("menu");
    else if (g.page === "play") {
      g.save();
      to("pause");
    } else g.setPage("play");
  }
  function download(href: string, name: string) {
    const a = document.createElement("a");
    a.href = href;
    a.download = name;
    a.click();
  }
  function act(k: string) {
    audio.unlock();
    audio.fx("tap");
    if (k === "back" || k === "skip") close();
    else if (k === "Sound") {
      if (settings.volume) {
        muted = settings.volume;
        settings.volume = 0;
      } else settings.volume = muted || 0.45;
      persist();
      refresh();
    } else if (k === "Fullscreen") {
      if (document.fullscreenElement) void document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => {});
    } else if (k === "load") {
      if (g.restore(saved())) {
        g.step(0.016);
        g.setPage("play");
      }
    } else if (k === "new" && saved()) to("reset");
    else if (k === "new" || k === "begin") {
      g.restore(new Game().data());
      g.intro = 0;
      g.step(0.016);
      g.save();
      g.setPage(settings.reduced ? "play" : "opening");
    } else if (k === "home") {
      if (g.save()) {
        g.restore(new Game().data());
        g.setPage("menu");
      } else g.setPage("play");
    } else if (k === "export")
      download(
        "data:application/json;charset=utf-8," +
          encodeURIComponent(JSON.stringify(saved(), null, 2)),
        "Beyond-the-Tide.json",
      );
    else if (k === "import") document.getElementById("file")?.click();
    else if (k.startsWith("rotate")) g.dial(+k.slice(-1));
    else if (k === "capture")
      download(canvas.toDataURL("image/png"), "Seabreeze.png");
    else {
      if (k === "pause") g.save();
      to(k as Page);
    }
  }
  function persist() {
    try {
      localStorage.setItem(settingsKey, JSON.stringify(settings));
    } catch {}
  }
  ui.onclick = (e) => {
    const b = (e.target as HTMLElement).closest("button");
    if (b?.dataset.do) act(b.dataset.do);
  };
  ui.oninput = async (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === "file" && el.files?.[0]) {
      try {
        const o = JSON.parse(await el.files[0].text());
        if (!valid(o)) throw Error();
        if (
          !saved() ||
          confirm("Replace your current journey with this save?")
        ) {
          g.restore(o);
          g.save();
          g.setPage("play");
        }
      } catch {
        document.getElementById("response")!.textContent =
          "This save is unreadable or incompatible. Your journey is unchanged.";
      }
    } else if (Object.hasOwn(settings, el.id)) {
      (settings as any)[el.id] =
        el.type === "checkbox" ? el.checked : +el.value;
      persist();
      if (el.id === "quality") dispatchEvent(new Event("resize"));
    }
  };
  onkeydown = (e) => {
    const k = e.code;
    if (k === "Escape") {
      e.preventDefault();
      if (!e.repeat) close();
      return;
    }
    if (g.page === "opening" && (k === "Enter" || k === "Space")) {
      close();
      return;
    }
    if (g.page === "puzzle" && /^Digit[123]$/.test(k) && !e.repeat)
      g.dial(+k.at(-1)! - 1);
    if (g.page === "photo" && k === "KeyH" && !e.repeat) {
      hide = !hide;
      refresh();
    }
    if (e.target instanceof HTMLInputElement) return;
    if (
      g.page === "menu" &&
      k === "Enter" &&
      !(e.target instanceof HTMLButtonElement)
    ) {
      act(saved() ? "load" : "new");
      return;
    }
    const p = (
      { KeyP: "photo", KeyJ: "journal", KeyI: "bag", KeyM: "map" } as Record<
        string,
        Page
      >
    )[k];
    if (p && !e.repeat && (g.page === "play" || g.page === p)) {
      hide = false;
      g.photo.setScalar(0);
      if (g.page === p) close();
      else to(p);
      return;
    }
    if (!["play", "photo"].includes(g.page)) return;
    if (
      k === "Space" ||
      k.startsWith("Arrow") ||
      k.startsWith("Control") ||
      (e.ctrlKey && k.startsWith("Key"))
    )
      e.preventDefault();
    g.keys.add(k);
    if (!e.repeat) g.press(k);
  };
  onkeyup = (e) => g.keys.delete(e.code);
  onblur = () => {
    g.keys.clear();
    drag = false;
    if (g.page === "play") {
      g.save();
      to("pause");
    }
  };
  canvas.onpointerdown = (e) => {
    drag = true;
    canvas.setPointerCapture(e.pointerId);
    audio.unlock();
  };
  canvas.onlostpointercapture = () => (drag = false);
  canvas.onpointermove = (e) => {
    if (!drag || !["play", "photo"].includes(g.page)) return;
    g.orbit -= e.movementX * 0.005 * settings.sensitivity;
    g.elev = clamp(
      g.elev + e.movementY * 0.004 * settings.sensitivity,
      -0.55,
      1.28,
    );
  };
  canvas.onwheel = (e) => {
    if (g.page === "play" || g.page === "photo")
      g.zoom = clamp(
        g.zoom * Math.exp(0.00092 * e.deltaY),
        1.22,
        g.page === "photo" ? 18 : 7,
      );
  };
  g.fx = (n) => audio.fx(n);
  g.ui = refresh;
  refresh();
  return { hud, close, refresh };
}
