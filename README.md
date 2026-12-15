# Beyond the Tide

*Every island hides a story.*

A desktop WebGL 2 adventure. Kai and Pip follow a washed-up sun disc from Seabreeze Island to a submerged message and a lost maritime shrine. This is one playable chapter. See **docs/QA_REPORT.md** for the readiness verdict and limitations.

## Play

Use the hosted game or extract the archive and open **Beyond-the-Tide.html** in a desktop browser with hardware acceleration. Everything the single HTML needs is embedded. If local files are restricted, serve the included built directory with `python3 -m http.server 4173 --directory build` from the extracted package, then open http://localhost:4173/. Browser storage is local to the browser and origin. Use **Settings → Export save** before moving between a preview and a local server. Importing a save replaces the active journey after confirmation if one already exists.

Start **New Adventure**. Enter skips the short opening camera move. Go downhill to the gold disc by the dock. Walk close enough for the prompt and press **E**. Head for the raft, board and steer toward the center of the arch. Look for bubbles. If you pass them, reverse or swim back. Get into the water, dive near the stone and read it. Open your journal if you forget the pattern. On the small beach under the arch, turn the wheels and walk around the plinth to reach the chest. You can keep exploring after the ending.

| Input | Action |
|---|---|
| WASD, arrows | Walk relative to camera. W/S paddle and reverse on the raft. A/D turn. |
| Shift, C | Run, jog |
| Drag, wheel | Orbit, zoom |
| Space | Jump, swim up |
| Q or left Ctrl | Dive. Q avoids browser shortcuts when moving. |
| E | Inspect, pick, board, leave raft or interact |
| G, F, B | Call, pet, feed Pip |
| R, X | Eat a mango, sit or stand |
| J, M, I | Journal, chart, satchel |
| P | Photo mode. WASD pans, H hides controls, Save photo captures the canvas. |
| Escape | Pause or close |
| 1, 2, 3 | Turn individual wheels during the puzzle. Clicking also works. |

Autosaves occur on discoveries, on pause and periodically. A new journey asks before replacing a valid local save. The chapter has a soft oxygen limit. Kai rises automatically instead of taking damage. Light graphics lowers resolution and disables dynamic shadows. The game needs a keyboard and mouse or trackpad.

## Build and restore

The archive contains a source tree under **source/**, a ready-to-serve **build/**, a single-file edition at the top level, **review/** with browser captures and a report, and **history.bundle**. The Git bundle contains source, tests and both runtime sculptures. It excludes generated distributions and captured evidence to keep the history small.

With recent Node 22 or 24 and npm, run these commands from **source/**.

```sh
npm ci
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Use `npm run dev` for edits. Use `npm run offline` with Python 3 to rebuild the single HTML at `dist/Beyond-the-Tide.html`. The normal build uses precomputed GLB files. No internet, account, API keys or package installation are needed for the already built web client. Installing source dependencies needs registry access.

To recover the history in a fresh directory, run the following from the archive root.

```sh
git clone history.bundle restored-tide
cd restored-tide
git log --oneline
npm ci
npm test
npm run build
```

The implementation checkpoint is **0cdce31**. The bundle's main branch adds the documentation. Check out earlier commits in a separate clone to study the original cast, motion changes, or scene. The first few commits are development milestones and do not include a complete island. The archive does not contain private player saves. Verify the archive's internal files with `sha256sum -c SHA256SUMS` before restoring.

## Inspection and automated checks

Open **/?lab** on the game server. The lab is separate from the chapter. Pick an action and angle. Stop playback, scrub time or step through 1/60 of the normalized action. Drag to orbit, scroll to zoom, H toggles the controls. The skeleton, axes, contact markers and joint list are optional. Compare IK, secondary motion, fingers and neutral material. The climbing clip is exploratory and only exists here.

For browser checks, install Python Playwright in a virtual environment and use Chromium. Set BROWSER to your executable. These commands use a running local production server and a fresh browser profile per test. Use HOST with a trailing slash. The scripts write output to OUT.

```sh
python3 -m pip install playwright
export BROWSER=/usr/bin/chromium
export HOST=http://127.0.0.1:4173/
export OUT=./.tests/frames
python3 tests/audit.py
python3 tests/sequence.py
python3 tests/adventure.py
python3 tests/voyage.py
python3 tests/live.py
```

The first four use deterministic evaluation and WebGL readback. The live test uses the ordinary animation loop. The development host has two CPU cores of quota and software rendering. Allow several minutes for full image sweeps. Run the lab only on a trusted local or private preview server. **?test** exposes the deterministic driver and suspends the ordinary loop.

## Asset pipeline

A Python 3.12 environment is needed only to regenerate sculptures. Install `python3 -m pip install -r art/requirements.txt`, then run `python3 art/cast.py` from source. This overwrites both generated GLBs. Preserve the known-good files before editing the sculpture or numerical dependencies. Mesh simplification can differ between library builds. Re-run the lab audits after rebuilding. See **docs/ENGINEERING.md** for the asset manifest, architecture and design tradeoffs.

