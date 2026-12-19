export interface AppControls {
  updateReadout(phase: string, clock: string): void;
  syncTime(minutes: number): void;
  setPlaying(playing: boolean): void;
  setFps(fps: number): void;
}

export function createControls({ state, onChange }: { state: any; onChange: () => void }): AppControls {
  const panel = document.createElement("section");
  panel.className = "panel";
  panel.innerHTML = `
    <header><div><div class="eyebrow">ATACAMA PLATEAU · ${(-19.677614).toFixed(4)}°, ${(-69.431183).toFixed(4)}°</div><h1>A night in the Andes</h1><p class="sub">A procedural celestial timelapse</p></div><button class="collapse" aria-label="Collapse controls">−</button></header>
    <div class="content">
      <div class="clockrow"><div><span class="eyebrow">LOCAL SIMULATION TIME</span><strong id="clock">22:00</strong></div><div class="phase" id="phase">Civil Twilight</div></div>
      <div class="transport"><button id="play">Ⅱ Pause</button><label>Speed <select id="speed"><option>0.5</option><option>1</option><option selected>2</option><option>4</option><option>8</option></select>×</label></div>
      <label class="field">Time scrubber <input id="time" type="range" min="1320" max="1620" step="1" value="1320"></label>
      <div class="section-title">VIEW</div>
      <div class="presets">${["north","south","east","west","zenith"].map(x=>`<button data-preset="${x}" class="${x==="south"?"active":""}">${x}</button>`).join("")}</div>
      <div class="section-title">MILKY WAY</div>
      <label class="field">Intensity <output id="intensityOut">1.15</output><input id="intensity" type="range" min="0" max="2.5" step=".01" value="1.15"></label>
      <label class="field">Band width <output id="widthOut">0.30</output><input id="width" type="range" min=".08" max=".65" step=".01" value=".30"></label>
      <label class="field">Galactic tilt <output id="tiltOut">0.00</output><input id="tilt" type="range" min="-1" max="1" step=".01" value="0"></label>
      <label class="field">Dust opacity <output id="dustOut">1.00</output><input id="dust" type="range" min="0" max="2" step=".01" value="1"></label>
      <div class="section-title">IMAGE & MOTION</div>
      <label class="field">Bloom strength <output id="bloomOut">0.46</output><input id="bloom" type="range" min="0" max="1.2" step=".01" value=".46"></label>
      <label class="check"><input id="bandVisible" type="checkbox" checked> Show galactic band</label>
      <label class="check"><input id="parallax" type="checkbox" checked> Camera / landscape parallax</label>
      <footer><span>WEBGL2 · PROCEDURAL</span><span id="fps">— FPS</span></footer>
    </div>`;
  document.body.appendChild(panel);

  const $ = <T extends HTMLElement>(id: string) => panel.querySelector<T>(`#${id}`)!;
  const bindRange = (id: string, key: string, out: string) => {
    const el = $<HTMLInputElement>(id), output = $<HTMLOutputElement>(out);
    el.addEventListener("input", () => { state[key] = Number(el.value); output.value = Number(el.value).toFixed(2); onChange(); });
  };
  bindRange("intensity","intensity","intensityOut");
  bindRange("width","bandWidth","widthOut");
  bindRange("tilt","galacticTilt","tiltOut");
  bindRange("dust","dustOpacity","dustOut");
  bindRange("bloom","bloom","bloomOut");

  const time = $<HTMLInputElement>("time");
  time.addEventListener("input", () => { state.minutes = Number(time.value); onChange(); });
  $<HTMLSelectElement>("speed").addEventListener("change", e => { state.speed = Number((e.target as HTMLSelectElement).value); });
  const play = $<HTMLButtonElement>("play");
  play.addEventListener("click", () => { state.playing = !state.playing; api.setPlaying(state.playing); });
  panel.querySelectorAll<HTMLButtonElement>("[data-preset]").forEach(button => button.addEventListener("click", () => {
    panel.querySelectorAll("[data-preset]").forEach(b => b.classList.remove("active"));
    button.classList.add("active"); state.preset = button.dataset.preset; onChange();
  }));
  $<HTMLInputElement>("bandVisible").addEventListener("change", e => { state.bandVisible = (e.target as HTMLInputElement).checked; onChange(); });
  $<HTMLInputElement>("parallax").addEventListener("change", e => { state.parallax = (e.target as HTMLInputElement).checked; onChange(); });
  panel.querySelector(".collapse")!.addEventListener("click", () => {
    panel.classList.toggle("closed");
    panel.querySelector(".collapse")!.textContent = panel.classList.contains("closed") ? "+" : "−";
  });

  const api: AppControls = {
    updateReadout(phase, clock) { $("clock").textContent = clock; $("phase").textContent = phase; },
    syncTime(minutes) { time.value = String(Math.round(minutes)); },
    setPlaying(playing) { play.textContent = playing ? "Ⅱ Pause" : "▶ Play"; },
    setFps(fps) { $("fps").textContent = `${fps} FPS`; }
  };
  return api;
}
