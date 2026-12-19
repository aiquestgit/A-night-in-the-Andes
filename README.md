# Celestial Night — Procedural Astrophotography Timelapse

A real-time procedural astrophotography experience built with **Vite, TypeScript, Three.js, WebGL2, and custom GLSL shaders**.

Celestial Night simulates Earth's apparent rotation through an entire night, revealing a procedurally generated Milky Way, stars, nebulae, dust lanes, meteors, and a geometry-generated lakeside environment.

The application requires no external image textures, skyboxes, 3D models, or downloaded environment assets.

## Features

### 1. Procedural Milky Way

- Custom GLSL vertex and fragment shaders.
- Seven-octave particulate noise.
- Procedural granular star clouds and dust filaments.
- Beer–Lambert dust extinction.
- Great Rift and foreground dust-lane simulation.
- Rose-crimson H-alpha emission regions.
- Icy-blue reflection nebulae.
- Procedural starfields with Gaussian PSF approximations.
- Altitude-dependent chromatic scintillation.
- Camera-space diffraction spike approximation.
- Procedural meteor streak effects.
- Pixel-resolution-aware rendering uniforms.

### 2. Procedural 3D Environment

The foreground environment is generated entirely using Three.js geometry.

Includes:

- Geometry-generated lakeside cabin.
- Procedural mountain silhouettes.
- Vertex-colored terrain.
- Instanced foliage and vegetation.
- Animated chimney smoke.
- Procedural water surface.
- Warm cabin windows and hearth lighting.
- Atmospheric horizon treatment.

### 3. Night-Cycle Simulation

The simulation transitions through:

1. Civil Twilight
2. Nautical Twilight
3. Astronomical Twilight
4. Astronomical Night
5. Astronomical Dawn
6. Nautical Dawn
7. Civil Dawn

Foreground illumination changes with the simulated night phase.

### 4. Interactive Controls

| Control | Description |
|---|---|
| Play/Pause | Start or pause the simulation |
| Time Scrubber | Navigate the night cycle |
| Speed | 0.5× to 8× |
| North | Northern sky view |
| East | Eastern sky view |
| South | Southern sky view |
| West | Western sky view |
| Zenith | Overhead sky view |
| Intensity | Milky Way brightness |
| Band Width | Galactic band thickness |
| Galactic Tilt | Adjust band orientation |
| Dust Opacity | Adjust dust extinction |
| Bloom Strength | Adjust HDR bloom |
| Band Visibility | Show/hide the Milky Way |
| Parallax | Enable/disable camera movement |

## Technology Stack

| Technology | Purpose |
|---|---|
| Vite | Development server and build system |
| TypeScript | Application logic |
| Three.js | 3D rendering |
| WebGL2 | GPU rendering |
| GLSL | Procedural celestial shaders |
| EffectComposer | Post-processing |
| UnrealBloomPass | HDR bloom |
| ShaderPass | Final dithering |

## Project Structure

```text
celestial-night-timelapse/
│
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
│
└── src/
    ├── main.ts
    ├── style.css
    │
    ├── shaders/
    │   └── milkyWay.ts
    │
    └── scene/
        └── foreground.ts
```

## Prerequisites

- Node.js 20 or newer recommended.
- npm.
- WebGL2-compatible browser.
- GPU acceleration enabled.
- A graphics card capable of real-time Three.js rendering.

## Installation

Clone or extract the project.

```bash
cd celestial-night-timelapse
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

## Production Build

Run TypeScript validation:

```bash
npm run typecheck
```

Generate the production build:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

Production output is generated in:

```text
dist/
```

## Configuration

The primary simulation configuration is defined in `src/main.ts`.

```typescript
const CONFIG = {
  latitudeDeg: 19.4,
  startMinutes: 18 * 60,
  endMinutes: 30 * 60,
  initialMinutes: 18 * 60
};
```

### Configuration Parameters

| Parameter | Description | Default |
|---|---|---|
| latitudeDeg | Observer latitude | 19.4° |
| startMinutes | Simulation starting time | 18:00 |
| endMinutes | Simulation ending time | 30:00 |
| initialMinutes | Initial simulation time | 18:00 |

The default latitude is approximately suitable for the Vasind, Maharashtra region.

The clock is a simulation clock rather than a date-specific astronomical ephemeris. Configure the twilight endpoints for the observing location and date.

## GLSL Shader Architecture

The main celestial shader is located at:

```text
src/shaders/milkyWay.ts
```

### Particulate Noise

The shader combines seven noise octaves to produce granular galactic structures.

```glsl
float particulateFbm(vec3 p) {
    float sum = 0.0;
    float amp = 0.52;

    for (int i = 0; i < 7; i++) {
        sum += amp * noise3(p);
        p *= 2.03;
        amp *= 0.51;
    }

    return sum;
}
```

This approach creates layered particulate structures instead of smooth fluid-like domain-warped patterns.

### Beer–Lambert Extinction

Dust attenuation is calculated using wavelength-dependent extinction coefficients.

```glsl
vec3 extinction = exp(
    -dustColumn * vec3(1.39, 1.76, 1.93)
);
```

Blue wavelengths experience stronger attenuation than red wavelengths, producing naturally warmer dusty regions.

Dense dust concentrations suppress the background galactic emission and help establish the Great Rift.

### Celestial Rotation

The celestial sphere is rotated independently of the camera.

The transformation applies:

- Sidereal angular motion.
- Observer latitude correction.
- Galactic orientation adjustment.
- User-controlled galactic tilt.

The Milky Way and starfield use the same celestial direction transformation, keeping their relative positions coherent.

## Bloom Configuration

The post-processing pipeline uses:

```typescript
const bloom = new UnrealBloomPass(
    new THREE.Vector2(innerWidth, innerHeight),
    0.46,
    0.86,
    0.46
);
```

| Parameter | Value | Purpose |
|---|---:|---|
| Strength | 0.46 | Bloom intensity |
| Radius | 0.86 | Bloom spread |
| Threshold | 0.46 | Brightness threshold |

The objective is to preserve dark galactic dust structures while allowing bright stars and foreground lights to produce subtle halos.

## Performance Considerations

The renderer uses:

- GPU-based procedural shaders.
- Instanced vegetation geometry.
- Limited particle counts.
- Controlled device pixel ratio.
- Reusable geometry and materials.
- Post-processing through EffectComposer.

The renderer currently limits device pixel ratio to 1.6 to reduce GPU workload.

**Important:** Consistent 60 FPS at 1920×1080 has not yet been benchmarked on a GTX 1660 or RX 5600. Actual performance depends on the browser, GPU, display resolution, and system workload.

## Current Implementation Limitations

The current implementation is a functional procedural rendering foundation, not a fully verified astrophotography simulator.

The following enhancements remain:

- Live cubemap capture of the procedural sky for physically meaningful water reflections.
- Statistically scheduled 2–3 meteor events per night.
- Accurate astronomical positioning using date, longitude, latitude, and sidereal time.
- More physically accurate atmospheric extinction and stellar scintillation.
- Two-layer depth-of-field foreground silhouettes.
- Hardware-specific performance profiling.
- Real-browser WebGL2 shader and runtime validation.

## Verification Checklist

Before production deployment:

- [ ] Confirm WebGL2 initialization.
- [ ] Validate shader compilation.
- [ ] Confirm rigid celestial rotation.
- [ ] Verify camera-fixed diffraction spikes.
- [ ] Inspect Beer–Lambert dust extinction.
- [ ] Validate twilight-to-night transitions.
- [ ] Test all interactive controls.
- [ ] Test meteor visibility.
- [ ] Validate water reflection implementation.
- [ ] Benchmark at 1920×1080.
- [ ] Confirm sustained 60 FPS on target hardware.
- [ ] Check browser console for runtime errors.

## License

Specify your preferred project license before distributing the application.

---

**Celestial Night**

*A procedural journey through Earth's night sky.*

Built with Three.js, TypeScript, WebGL2, and GLSL.



-----

results

<img width="1701" height="835" alt="image" src="https://github.com/user-attachments/assets/326ed126-265e-4253-b9b0-45439bd53c2f" />


<img width="1428" height="808" alt="celestical" src="https://github.com/user-attachments/assets/b7734a2b-2126-4dd5-9325-4feca622de73" />

