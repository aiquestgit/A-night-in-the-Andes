import * as THREE from "three";
import { skyVertex, skyFragment } from "../shaders/milkyWay";

export interface SkyParameters {
  intensity: number; bandWidth: number; galacticTilt: number; dustOpacity: number; visible: boolean;
}

export class SkyDome {
  readonly mesh: THREE.Mesh;
  private material: THREE.ShaderMaterial;
  private latitude: number;
  private presetOffset = 0;

  constructor(latitude: number, longitude: number) {
    this.latitude = latitude;
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }, uClock: { value: 22 * 60 }, uLatitude: { value: THREE.MathUtils.degToRad(latitude) },
        uLongitude: { value: THREE.MathUtils.degToRad(longitude) }, uIntensity: { value: 1.15 },
        uBandWidth: { value: 0.30 }, uTilt: { value: 0.0 }, uDustOpacity: { value: 1.0 },
        uBandVisible: { value: 1.0 }, uResolution: { value: new THREE.Vector2(1920, 1080) },
        uPreset: { value: 0.0 }
      },
      vertexShader: skyVertex, fragmentShader: skyFragment,
      side: THREE.BackSide, depthWrite: false
    });
    const geometry = new THREE.SphereGeometry(400, 48, 32);
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.frustumCulled = false;
  }

  setParameters(p: SkyParameters) {
    this.material.uniforms.uIntensity.value = p.intensity;
    this.material.uniforms.uBandWidth.value = p.bandWidth;
    this.material.uniforms.uTilt.value = p.galacticTilt;
    this.material.uniforms.uDustOpacity.value = p.dustOpacity;
    this.material.uniforms.uBandVisible.value = p.visible ? 1 : 0;
  }

  setViewPreset(preset: string) {
    const values: Record<string, number> = { north: 0, south: 3.14159, east: 1.5708, west: -1.5708, zenith: 0.65 };
    this.presetOffset = values[preset] ?? 0;
    this.material.uniforms.uPreset.value = this.presetOffset;
  }

  setResolution(w: number, h: number) { this.material.uniforms.uResolution.value.set(w, h); }

  update(dt: number, minutes: number, elapsed: number) {
    this.material.uniforms.uTime.value = elapsed;
    this.material.uniforms.uClock.value = minutes;
  }
}
