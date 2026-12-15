# Engineering and asset manifest

## Milestone

**Seabreeze crossing** is the first desktop-browser vertical slice. Kai, Pip and the chapter are original interpretations of the written prompt. The only supplied file was the text brief. There were no previous game files or image references to compare. The design uses a compact bay to preserve the progression from a sun disc to an inscription and then to the physical gate. The story ends at the compass. A pink conch and mango tree offer optional discoveries.

## Platform and dependencies

The audit found Node 24.22.3, Blender 4.3.2, Python 3.12, FFmpeg, Godot, Chromium, Playwright and no exposed GPU device. Chromium negotiated WebGL 2 with ANGLE SwiftShader and an 8192 pixel maximum texture dimension. The selected stack uses TypeScript, Vite 7, Three.js r180 with GLTFLoader, the Web Audio API and LocalStorage. Python numerical tools generate the offline sculptures. No Godot, Blender scene, retargeting library, cloud API, WebGPU or third-party physics engine is required. The package lock pins the Node dependencies.

## Asset provenance

| Files | Source and use |
|---|---|
| art/cast.py, public/Kai.glb, public/Pip.glb | Original field sculptures and hierarchy. No third-party character, mocap, or copyrighted game asset was imported. |
| src/cast.ts, src/form.ts | Original swept hair, fabric wraps, equipment, sandals, face surfaces, groom triangles and geometry utilities. |
| src/motion.ts | Original key tables for walk, run, jump, crawl, treading and dog trot. No external animation license. |
| src/island.ts, src/discovery.ts, src/sea.ts | Original geometry, seed-based placement, wildlife, symbol artwork and shader source. |
| src/audio.ts | Original oscillator sequence, generated noise and event sounds. No samples. |
| src/ui.ts and src/ui.css | Original map, crest, diagrams and interaction icons. |
| Three.js | MIT, including GLTFLoader, geometry and merge utilities. See licenses/three.txt. |
| Cinzel, Lora, Nunito Sans | SIL Open Font License 1.1 through Fontsource. See licenses for family notices. |
| review/ | Actual renderer captures from the development and production tests. Early defect frames are labeled separately. |

No remote asset downloads occur during gameplay. Build dependencies and mesh processing libraries retain their individual licenses. The project does not assign a blanket redistribution license to the user's concept.

## Character construction

The source field is in millimeters, with +Y up, +Z forward and a meter scale in the exported scene. Overlapping sculpted volumes are smoothly unioned, recessed where needed and sampled at 3 mm. Marching cubes extracts one continuous surface per character. The pipeline simplifies the surface, selects its largest component, checks signed volume and winding, rebuilds normals and assigns region weights. Two rounds of neighbor smoothing precede truncation to four normalized influences. The script emits a glTF binary with explicit inverse binds and vertex color data.

The explorer has 32,502 vertices and 65,000 base triangles. The 54 joints include a central chain, clavicles, arms, wrists, 30 digit joints and mirrored legs with toe joints. There is no separate forearm twist bone. Shirt and shorts share the base mesh. Bind-space fabric boundaries improve the hem and sleeve transitions. Separate accessories attach in bind coordinates. The hair combines a crown surface with layered swept locks. Pip has 19,451 vertices and 38,898 base triangles, with a 29-joint quadruped hierarchy. Short opaque tufts follow regional groom directions and inherit skin weights. This is an economical surface groom, with no individual simulated hairs or wet clumping. The triangular topology lacks hand-built facial loops, corrective muscle shapes and production clothing simulation.

Blinking, iris motion and brows use dynamically painted curved surfaces. The jaw moves and small mouth surfaces change with action state. They do not form a complete oral cavity, dental system, set of blend shapes or anatomically modeled eyelids. Food is a rigid wrist attachment. Its grip, presentation, bite and withdrawal use a timed sequence. A dog-safe piece of mango is implied during feeding.

## Runtime

- **main.ts** runs a 90 Hz accumulated simulation, caps long gaps at 180 ms, handles resize and dispatches to the lab or game. The recorder exposes a manual driver only under the test query.
- **game.ts** owns movement, collisions, context, discovery order, companion steering, breath, storage and input intent. Ground contact uses a sampled height function plus a dock patch and obstacle radii. The player turns to travel. The jump uses anticipation, an integrated vertical velocity and a timed recovery. Steering, drag, sampled buoyancy and locks for both occupants approximate a raft. It is a kinematic system. It cannot supply rigid-body impacts, step climbing, or true paddle forces.
- **motion.ts** resets transforms, samples cubic key tables or action poses, blends locomotion by speed, applies torso compensation, finger patterns and limb correction, and updates the expressive features. Two-link IK uses projected poles and quaternion basis construction in the parent frame with a restricted bend range. The last world pass smooths pose changes and derives the paddle from two hand sites. A dog uses the same interaction clock and a separate skeleton. The game chooses a flatter approach for close interactions. There is no retargeting step because all keys target these bind frames directly.
- **world.ts** owns camera sweeps, character placement, transitions, light, shadows and the paddle. **island.ts** builds seeded batches of shoreline geometry, eroded stacks, palms, huts, dock and raft. **sea.ts** evaluates three waves, a seeded multiscale noise texture, depth-dependent color, Fresnel weighting, procedural glints, crest and object foam, seabed highlights and underwater fog. The sky and cliff reflection are approximations. There is no ray tracing, spectral ocean, screen-space refraction or physically accurate split waterline.
- **discovery.ts** places the disc, conch, reef, fish, birds, gate, wheels and reward. Solving the wheels lowers a visible gate. The interaction state governs when the chest can be opened. Gate collision and coral obstruction are incomplete.
- **ui.ts** manages a versioned JSON export, menus, map, inventory and photo view. Strict type and bounds checks reject incompatible save shapes. Some inconsistent combinations of individually valid fields may still load. Photo mode provides pan, orbit, zoom, control hiding and a PNG download. **audio.ts** synthesizes a short ambient motif, filtered surf and event cues. It does not implement a full spatial mix.
- **lab.ts** provides a separate inspection viewport with stepped poses, camera presets, directional light choices, controlled props, key diagnostic toggles, joint readouts and render statistics. There is no live skin-weight paint tool, interactive pole editing, joint heatmap or complete stage-by-stage isolation.

## Scope boundary

This build has one warm daytime setting. There is no dynamic weather, day cycle, complete settlement simulation, additional islands, drinking, fishing, fetch, full traversal climbing, or additional temple interior. The introduction uses the actual raft and characters with a short camera move. The detailed seated petting performance has not been authored. Petting on land is interactive. Current follow, call, clue seeking, wet movement, feeding and affection behaviors are intentionally limited. They do not constitute the complete animal behavior set from the brief.
