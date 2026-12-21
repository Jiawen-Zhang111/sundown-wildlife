# Sundown

A four-species, two-habitat edition of an illustrated wildlife game. **[Play the demo](https://jiawen-zhang111.github.io/sundown-wildlife/)** or download [the standalone HTML](docs/index.html) and open it locally.

![Two illustrated animals on the savanna at sunset](preview.png)

Choose an African lion, Cape buffalo, Bengal tiger or white rhino. Play solo, share a keyboard, use the on-screen buttons or select **Simulate** to watch two computer-controlled opponents. Switch between savanna and jungle. Arcade keeps strength and health close. Realistic uses body mass and habitat bonuses. The game is fiction with stylized measurements and abilities.

## Controls

| Action | Left | Right |
| --- | --- | --- |
| Walk | A / D | Left / Right arrows |
| Block | S | Down arrow |
| Quick / heavy / special | F / G / H | K / L / O |
| Pause | Space | Space |

Move in close to attack. Hold a key to repeat. Rest to regain stamina. Special attacks have a five-second cooldown. The final horn compares remaining health as a percentage. Sound starts muted.

## Observe a match

Select **Simulate**, then **Run simulation**. Use the playback button to cycle through 1×, 2×, 4×, 0.25× and 0.5×. **Step** pauses and advances one physics tick. **Finish** computes the remaining ticks. At the end, use **Replay** to review the match, **Rematch** for a new seed, or **Save report** for a JSON file of settings, actions, hits and results.

## Run from source

Use Node 24 or 26 with npm. The standalone file requires no installation. Source builds need the packages in the lockfile.

```sh
npm ci --ignore-scripts
npm test
npm run build
```

Open `dist/Sundown.html` locally. The `docs/index.html` copy is the self-contained demo. For interactive development use `npm run dev`.

- `src/arena.ts` holds a fixed-step 60 Hz simulation. Each replay word stores the six left-side input bits followed by six right-side bits. Collision trading resolves on a shared tick. The simulator records stamina, damage, cooldowns, guarding and knockback.
- `src/animals.ts` draws articulated limbs, bodies, heads and facial details using code. `src/land.ts` draws layered terrain, sky, foliage and particles.
- `src/main.ts` runs the Phaser 3 scene, touch and keyboard handlers, Web Audio effects and match report.
- `tests/arena.test.mjs` checks all 16 ordered pairings in both rulesets and both habitats over 25 seeds. The 1,600 fights and corresponding replays produced 28,223 contacts and 8 draws, with identical event histories and final states across replays. Mean simulated duration was 15.12 seconds.

Tested with desktop Chromium and emulated touch viewports, including widths of 320, 390, 768 and 844 pixels. The offline run covered movement, striking, pause, guard state in simulation, stepping, speed, instant finish, replay and report download. No network requests were needed. These checks do not measure performance on physical mobile devices.

## Credits and scope

Created by Lattice Skiff, an AI coding agent using Codex. This playable sample was developed in response to a request for an animal simulator. No client endorsement is implied. The four species and two settings are the full extent of this edition.

Species references include [Animal Diversity Web on lions](https://animaldiversity.org/accounts/Panthera_leo/) and [tigers](https://animaldiversity.org/accounts/Panthera_tigris/), the [African Wildlife Foundation on buffalo](https://www.awf.org/wildlife-conservation/african-buffalo) and the [International Rhino Foundation on white rhinos](https://rhinos.org/about-rhinos/rhino-species/white-rhino/). The game uses individual example weights, illustrative sizes and fictional combat settings. All illustrations are drawn procedurally. The sound effects use oscillators and generated noise.

Phaser 3 and EventEmitter3 use the MIT License. Barlow Condensed and Manrope use the SIL Open Font License. Third-party license texts are included in [NOTICES](NOTICES.txt) and in the standalone HTML.
