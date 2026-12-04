# Air Craft ✈️

A mobile-first, server-backed aviation simulator that turns everyday people into people who understand flight — with formal downloadable certificates, an AI copilot, and a shared global airspace.

> **Vision:** If both pilots are incapacitated mid-air, could a passenger land the plane? Air Craft prepares people — from curious children to aspiring pilots — through a physics-accurate simulation over the *real* world.

## Architecture

```
aircraft/
├── apps/
│   ├── web/        # React + Three.js front-end (also the Capacitor mobile shell)
│   │   ├── src/
│   │   │   ├── components/         # Hangar, Cockpit, Academy, RoutePlanner, instruments, map
│   │   │   ├── render/             # Three.js FlightScene
│   │   │   ├── workers/            # physics.worker.ts (6-DOF off the main thread)
│   │   │   ├── store/              # auth + simulation Zustand stores
│   │   │   └── lib/                # firebase, certificate client
│   ├── mobile/     # Capacitor Android/iOS wrapper (shares apps/web bundle)
│   └── server/     # Node/Express + Socket.io: multiplayer rooms, PDF cert mint + verify
├── packages/
│   ├── physics/    # 6-DOF flight dynamics, ISA atmosphere, aircraft catalog
│   ├── avdb/       # aviation infra DB (JFK/LGA/HAP), great-circle routing, landing/range rules
│   ├── terrain/    # real-world terrain: Google Map tiles + procedural elevation + 3D Tiles adapter
│   ├── copilot/    # AI ATC copilot: startle detection + URP reset + emergency callouts
│   ├── registry/   # year-by-year historical fleet (1903 Wright Flyer → modern/eVTOL)
│   └── shared/     # shared types: certificates, careers, multiplayer events
```

## The "RAGE" — Air Craft's own real-world data pipeline

Air Craft does not rely on a game engine's built-in worlds. It builds its own
**Digital Twin Data Pipeline** from open geospatial + aviation sources:

| Layer | Source | Used for |
|-------|--------|----------|
| Terrain / buildings | AWS Open Topography (SRTM) + Google Photorealistic 3D Tiles | flyable real landscapes |
| Real-world imagery | Google Map/Satellite/Hybrid tiles (`@aircraft/terrain`) | fly over the actual world |
| Procedural fallback | Seeded value-noise fBm heightfield (`@aircraft/terrain`) | offline / no-key flight |
| Aviation infrastructure | DAFIF / OpenFlight (parsed into `@aircraft/avdb`) | real runways, weight limits, ILS cones |
| Routing | Great-circle math (`avdb/great-circle`) | true flight paths, not flat-map lines |
| Physical honesty | `avdb/rules` rule engine | a 437t widebody is *never* cleared onto a 5,906 ft regional field |

### The "non-magical" guarantee

`@aircraft/avdb` ships with JFK, LaGuardia, and Albany Regional and proves the
point: JFK→Albany is only **125 nm (231 km)** by great-circle — a short hop — yet a
747-class widebody needs **~24,000 ft** of runway and exceeds Albany's **75 t**
limit, so the engine refuses it and offers a diversion. No miracles.

## Getting started

```bash
npm install
npm run dev:web      # simulator + planner at :5173
npm run dev:server   # multiplayer + PDF certificates at :8787
npm test             # physics + avdb + terrain unit tests (vitest)
```

To enable live Google sign-in + Firestore, copy `apps/web/.env.example` to
`apps/web/.env` and fill in your Firebase Console config. To stream the
real-world Google Map/Satellite tiles under the aircraft, add
`VITE_GOOGLE_MAPS_API_KEY=...` (Maps JavaScript API key) — without it the
simulator runs on procedural terrain, so it still works fully offline.

## Tech stack

- **Rendering** — Three.js (WebGL2, WebGPU-ready) via @react-three/fiber
- **Physics** — custom 6-DOF equations of motion in a Web Worker (JSBSim/WASM swap planned)
- **Maps** — real-world great-circle routing + DAFIF/OpenFlight infrastructure; Google 3D Tiles next
- **Mobile** — Capacitor → Android APK/AAB (and iOS)
- **Auth/DB** — Firebase (Auth + Firestore)
- **Multiplayer** — Socket.io shared airspace + co-piloting
- **Certificates** — dynamic PDF generation with QR verification codes

## Build the Android app (Capacitor)

A debug APK is built and verified at
`apps/web/android/app/build/outputs/apk/debug/app-debug.apk` (~5 MB, valid APK).

```bash
# Rebuild + sync after code changes:
cd C:\Users\USER\aircraft\apps\web
npm run cap:build:apk

# Install on a phone over USB (or copy the .apk to the device):
adb install -r .\android\app\build\outputs\apk\debug\app-debug.apk
```

For a Google Play release (Universal Company™) and Firebase wiring, see
[`docs/android-build-and-publish.md`](docs/android-build-and-publish.md) and
[`docs/firebase-setup.md`](docs/firebase-setup.md).

## Status

Solid foundation across the whole stack — all packages type-check clean, **27/27 tests green**:

- **physics** — 6-DOF flight model + ISA atmosphere (6 tests)
- **avdb** — real-world airports + great-circle routing + "non-magical" landing/range rules (7 tests)
- **terrain** — Google map tiles + procedural elevation + 3D Tiles adapter (6 tests)
- **copilot** — startle detection + NLR URP reset + emergency callouts (8 tests)
- **registry** — **398 flyable aircraft** with per-aircraft dossiers + 9 unique high-detail hero models + parametric 3D fallback
- **web** — Hangar, Cockpit (3D + instruments + copilot + scenarios + live multiplayer peers in the sky), Fleet Timeline (Research Dossier tab), Route Planner, Academy/PDF certs
- **web** — Hangar, Cockpit (3D + instruments + copilot + scenarios + Shared World), Fleet Timeline, Route Planner, Academy/PDF certs
- **server** — multiplayer airspace + co-pilot control forwarding + PDF certificate mint/verify (live-tested)
- **mobile** — Capacitor Android shell with Universal Company™ branding + APK build guide

Next up: stream Google Photorealistic 3D Tiles buildings, wire real certificate minting to Firestore, and expand the shared-world fleet.
