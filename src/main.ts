import "./style.css";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { SkyDome } from "./scene/SkyDome";
import { buildLandscape } from "./scene/Landscape";
import { createControls, type AppControls } from "./ui/Controls";
import { phaseForTime, smoothstep, clamp } from "./utils/math";

const LATITUDE = -19.677614;
const LONGITUDE = -69.431183;
const START_MINUTES = 22 * 60;
const END_MINUTES = 27 * 60; // 03:00 next day; unwrapped simulation time.

const app = document.querySelector<HTMLDivElement>("#app")!;
const canvas = document.createElement("canvas");
canvas.id = "scene";
app.appendChild(canvas);

const renderer = new THREE.WebGLRenderer({
  canvas, antialias: false, alpha: false, powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#03050a");
const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 900);
camera.position.set(0, 7.5, 28);
camera.lookAt(0, 5, -10);

const sky = new SkyDome(LATITUDE, LONGITUDE);
scene.add(sky.mesh);

const landscape = buildLandscape();
scene.add(landscape.group);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.46, 0.86, 0.46
);
composer.addPass(bloom);

// A final, very low-amplitude dither pass suppresses banding in the dark sky.
const dither = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, amount: { value: 1 / 255 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float amount; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    void main(){
      vec4 c=texture2D(tDiffuse,vUv);
      float n=(hash(floor(gl_FragCoord.xy))-0.5)*amount;
      gl_FragColor=vec4(c.rgb+n,c.a);
    }`
});
composer.addPass(dither);

const state = {
  minutes: START_MINUTES,
  playing: true,
  speed: 2,
  intensity: 1.15,
  bandWidth: 0.30,
  galacticTilt: 0.0,
  dustOpacity: 1.0,
  bandVisible: true,
  parallax: true,
  bloom: 0.46,
  preset: "south"
};

const controls: AppControls = createControls({
  state,
  onChange: () => applyState()
});

function applyState() {
  sky.setParameters({
    intensity: state.intensity,
    bandWidth: state.bandWidth,
    galacticTilt: state.galacticTilt,
    dustOpacity: state.dustOpacity,
    visible: state.bandVisible
  });
  bloom.strength = state.bloom;
  landscape.group.userData.parallaxEnabled = state.parallax;
  sky.setViewPreset(state.preset);
  controls.updateReadout(phaseForTime(state.minutes), formatClock(state.minutes));
}
applyState();

function formatClock(minutes: number) {
  const m = Math.floor(minutes) % (24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

const clock = new THREE.Clock();
let elapsed = 0;
let frameCount = 0;
let fpsWindow = 0;
let lastFpsUpdate = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  frameCount++;

  if (state.playing) {
    state.minutes += dt * state.speed * 3.4; // ~5-hour story in about 88 seconds at 2x.
    if (state.minutes >= END_MINUTES) state.minutes = START_MINUTES;
    controls.syncTime(state.minutes);
  }

  const progress = clamp((state.minutes - START_MINUTES) / (END_MINUTES - START_MINUTES), 0, 1);
  const phase = phaseForTime(state.minutes);
  sky.update(dt, state.minutes, elapsed);
  landscape.update(dt, progress, state.minutes, elapsed);

  // Dolly is deliberately independent from celestial rotation. Small counter-pan
  // preserves the horizon while foreground/midground layers create parallax.
  const dolly = state.parallax ? Math.sin(progress * Math.PI * 2) * 1.2 : 0;
  camera.position.x += (dolly - camera.position.x * 0.02) * Math.min(dt * 0.45, 1);
  camera.lookAt(dolly * -0.22, 5.2, -10);

  scene.background = new THREE.Color(phase === "Civil Twilight" ? "#171521" : "#02040a");
  composer.render();

  fpsWindow += dt;
  if (fpsWindow > 1) {
    controls.setFps(Math.round(frameCount / fpsWindow));
    frameCount = 0; fpsWindow = 0; lastFpsUpdate = elapsed;
  }
}
animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  sky.setResolution(window.innerWidth, window.innerHeight);
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Space" && !(event.target instanceof HTMLInputElement)) {
    event.preventDefault(); state.playing = !state.playing; controls.setPlaying(state.playing);
  }
});
