import * as THREE from "three";
import { clamp, smoothstep } from "../utils/math";

function ridgeGeometry(width: number, depth: number, height: number, seed: number, segments = 120) {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  let seedState = seed;
  const rand = () => { seedState = (seedState * 1664525 + 1013904223) >>> 0; return seedState / 4294967296; };
  const rows = 30;
  for (let z = 0; z <= rows; z++) {
    for (let x = 0; x <= segments; x++) {
      const u = x / segments, v = z / rows;
      const envelope = Math.pow(Math.sin(u * Math.PI), 0.48);
      const peaks = Math.sin(u * 15.5 + seed) * 0.25 + Math.sin(u * 31.0 + seed * 2.0) * 0.11;
      const noise = (rand() - 0.5) * 0.12;
      const y = height * envelope * (0.62 + peaks + noise) * (0.84 + v * 0.16);
      positions.push((u - 0.5) * width, y, -v * depth);
      const snow = clamp((y / height - 0.68) * 2.8, 0, 1);
      colors.push(0.10 + snow * 0.42, 0.13 + snow * 0.43, 0.17 + snow * 0.48);
      if (x < segments && z < rows) {
        const a = z * (segments + 1) + x, b = a + segments + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  return geo;
}

export function buildLandscape() {
  const group = new THREE.Group();
  const ridgeMaterials = [
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }),
    new THREE.MeshStandardMaterial({ color: "#101725", roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: "#080d16", roughness: 1 })
  ];
  [0, 1, 2].forEach((i) => {
    const mesh = new THREE.Mesh(ridgeGeometry(260, 110 + i * 18, 42 - i * 7, 11 + i * 7), ridgeMaterials[i]);
    mesh.position.set(0, -1.0 + i * 0.8, -78 - i * 28);
    mesh.receiveShadow = true; group.add(mesh);
  });

  // Valley floor and a still high-altitude tarn with a live sky reflection.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(300, 220), new THREE.MeshStandardMaterial({
    color: "#101722", roughness: 0.94, metalness: 0.02
  }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -1.1, -55); floor.receiveShadow = true; group.add(floor);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(62, 28), new THREE.MeshPhysicalMaterial({
    color: "#101c2b", roughness: 0.16, metalness: 0.48, clearcoat: 0.8, clearcoatRoughness: 0.12
  }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, -0.94, -35); group.add(water);

  const ambient = new THREE.HemisphereLight("#8ca0c9", "#11131b", 0.22); group.add(ambient);
  const moon = new THREE.DirectionalLight("#9eb8e8", 0.38);
  moon.position.set(-25, 45, -10); moon.castShadow = true; group.add(moon);

  const house = new THREE.Group(); house.position.set(-23, 0, -20); group.add(house);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(7, 4.2, 5.5), new THREE.MeshStandardMaterial({ color: "#28201c", roughness: 0.9 }));
  cabin.position.y = 1.1; cabin.castShadow = true; cabin.receiveShadow = true; house.add(cabin);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.3, 2.8, 4), new THREE.MeshStandardMaterial({ color: "#171719", roughness: 0.95 }));
  roof.rotation.y = Math.PI / 4; roof.position.y = 4.2; roof.castShadow = true; house.add(roof);

  const windowMat = new THREE.MeshStandardMaterial({ color: "#ffb66b", emissive: "#ff7a32", emissiveIntensity: 2.0 });
  const window = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), windowMat);
  window.position.set(0.8, 1.7, 2.77); house.add(window);
  const hearth = new THREE.PointLight("#ff8a42", 3.0, 26, 2);
  hearth.position.set(0.7, 1.8, 3.3); house.add(hearth);

  const chimney = new THREE.Group(); chimney.position.set(-1.9, 5.1, -1.1); house.add(chimney);
  const smokeMat = new THREE.PointsMaterial({ color: "#8793a4", size: 0.52, transparent: true, opacity: 0.17, depthWrite: false });
  const smokePositions = new Float32Array(45 * 3);
  for (let i = 0; i < 45; i++) {
    smokePositions[i * 3] = (Math.random() - 0.5) * 1.1;
    smokePositions[i * 3 + 1] = Math.random() * 8;
    smokePositions[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
  }
  const smokeGeo = new THREE.BufferGeometry(); smokeGeo.setAttribute("position", new THREE.BufferAttribute(smokePositions, 3));
  const smoke = new THREE.Points(smokeGeo, smokeMat); chimney.add(smoke);

  const treeGroup = new THREE.Group(); group.add(treeGroup);
  for (let i = 0; i < 8; i++) {
    const x = -52 + i * 14, z = -8 - (i % 3) * 5;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 8 + (i % 3), 7), new THREE.MeshStandardMaterial({ color: "#171a1b", roughness: 1 }));
    trunk.position.set(x, 3.0, z); trunk.castShadow = true; treeGroup.add(trunk);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7.5, 7), new THREE.MeshStandardMaterial({ color: "#101b1b", roughness: 1 }));
    crown.position.set(x, 8.0, z); crown.castShadow = true; treeGroup.add(crown);
  }

  // Two deliberately defocused near-camera silhouettes add optical depth layers.
  const blurMat = new THREE.MeshBasicMaterial({ color: "#02040a", transparent: true, opacity: 0.82, depthWrite: false });
  const blurA = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8), blurMat);
  blurA.position.set(-18, 8, 11); group.add(blurA);
  const blurB = new THREE.Mesh(new THREE.SphereGeometry(4.0, 12, 8), blurMat.clone());
  blurB.position.set(22, 10, 13); group.add(blurB);

  const mistGeo = new THREE.PlaneGeometry(90, 14, 30, 4);
  const mistMat = new THREE.MeshBasicMaterial({ color: "#9aaac0", transparent: true, opacity: 0.055, side: THREE.DoubleSide, depthWrite: false });
  const mist = new THREE.Mesh(mistGeo, mistMat);
  mist.position.set(0, 1.2, -23); group.add(mist);

  group.userData = { house, windowMat, hearth, smoke, treeGroup, mist, water, parallaxEnabled: true };
  return {
    group,
    update(dt: number, progress: number, minutes: number, elapsed: number) {
      const dusk = 1 - smoothstep(0.12, 0.48, progress);
      const dawn = smoothstep(0.82, 1.0, progress);
      const lightLevel = clamp(dusk * 0.95 + dawn * 0.36, 0, 1);
      windowMat.emissiveIntensity = 0.04 + lightLevel * 2.2;
      hearth.intensity = 0.03 + lightLevel * 3.1;
      // At midnight the cabin is nearly unlit; one ember returns before dawn.
      if (progress > 0.35 && progress < 0.82) { hearth.intensity = 0.015; windowMat.emissiveIntensity = 0.01; }
      else if (progress >= 0.82) { hearth.intensity = 0.65 + dawn * 1.0; windowMat.emissiveIntensity = 0.45 + dawn * 0.8; }
      const smoke = group.userData.smoke as THREE.Points;
      smoke.visible = progress < 0.34 || progress > 0.84;
      smoke.position.y = Math.sin(elapsed * 0.25) * 0.15;
      const trees = group.userData.treeGroup as THREE.Group;
      trees.rotation.z = Math.sin(elapsed * 0.45) * 0.012;
      const fog = group.userData.mist as THREE.Mesh;
      fog.position.x = Math.sin(elapsed * 0.035) * 5;
      fog.position.y = 1.2 + Math.sin(elapsed * 0.16) * 0.2;
      const water = group.userData.water as THREE.Mesh;
      (water.material as THREE.MeshPhysicalMaterial).roughness = 0.14 + Math.sin(elapsed * 0.18) * 0.015;
      group.position.x = group.userData.parallaxEnabled ? Math.sin(progress * Math.PI * 2) * 0.7 : 0;
    }
  };
}
