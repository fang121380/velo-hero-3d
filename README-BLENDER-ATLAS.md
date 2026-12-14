# Native WebGL Blender scenery integration

Starting point: `fang121380/velo-hero-3d` at `89719dd049ab0542cfae34fb1fde9ca0fc1927f5`. Shared project motion, road surface and elevations, collision subdivision, pickups, traffic, free flight and fixed gallery skylines remain the game’s original code/geometry. The authored map art is a world-space *visual* layer; no triangle is added to collision, the race remains the existing shipped game.

## Build and runtime

- `node build4.cjs` keeps the original native scenery path without an art bank.
- `VELO_ART_DIR=/absolute/path/to/atlas-dir node build4.cjs` requires all five `stage-{0..4}.json.gz` exports. It emits byte-identical `releases/game.html` and `releases/index.html`, each with all files embedded, including original audio clips. A single HTML runs under `file://` and needs no server, worker, asset fetch or external CDN.
- Atlas release data uses compact triangulated Blender geometry, linked section instances and native material approximations. Blender procedural material effects, Cycles exposures and light linking do not become an offline engine dependency; the game uses its original lighting, shadows, weather and time states.
- Runtime lazily decompresses the selected stage and releases the previous stage; standard WebGL 2 plus `DecompressionStream` enable the authored art. If gzip decode or browser support is missing, the unchanged native scenery remains available.
- 64 m tiles are uploaded in chunks, using prewarming for the near stage and mobile budgets with 24-byte packed vertex records. Route plate coordinates retain absolute terrain height; only converted X/Z move with the road origin. The renderer reuses original static 3D lighting and respects the existing gallery and flight clearances for overhead map assets.
- Assets are self-contained in the two equivalent HTML release entry points; use just one HTML for play.

## Audit

`check-blender-atlas.cjs` samples the offline file in a fresh Chromium context. It covers live WebGL draw calls, the transferred near-center path against the original moving road transform, actual game state, GL error flags, screenshots, cached tile bounds, and absence of network access. Use e.g.:

```sh
CHROMIUM_PATH=/usr/bin/chromium node check-blender-atlas.cjs releases/game.html ./proof --all
```

The five native route distances remain 11,730, 12,490, 13,210, 13,860, and 14,650 m.
