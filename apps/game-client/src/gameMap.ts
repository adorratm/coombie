import * as THREE from 'three';
import { MapBuilder, setMapAnisotropy, setMapMobileBudget, type MapAnchors } from './mapBuilder';
import { MAPS, type MapDef, type MapId } from './mapDefs';
import type { MapBuildResult } from './map';
import { WeatherFx } from './weather';
import { collectSpinners } from './mapLunapark';
import type { InteractSpot } from './interactables';

export interface GameMap extends MapBuildResult {
  def: MapDef;
  bound: number;
  anchors: MapAnchors;
  /** resolves when every prop model is placed (colliders complete) */
  ready: Promise<void>;
  /** shootable explosives and barricades (the arena builds them) */
  interact: InteractSpot[];
  /** everything the map put in the scene */
  root: THREE.Group;
  /** beacon over the evac point (shown by modes) */
  evacMarker: THREE.Group;
  update: (dt: number, t: number, center: THREE.Vector3) => void;
  dispose: () => void;
}

/** Build one of the ten maps into the scene (lighting is applied by the arena). */
export function buildGameMap(scene: THREE.Scene, id: MapId, renderer?: THREE.WebGLRenderer): GameMap {
  const def = MAPS[id] ?? MAPS.city;
  if (renderer) setMapAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  setMapMobileBudget(typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
  const b = new MapBuilder(scene, def.half, def.seed);
  def.build(b);

  // boundary: low concrete wall ring just outside the playable area
  const H = def.half + 6;
  if (id !== 'lab') {
    for (const [x1, z1, x2, z2] of [
      [-H, -H, H, -H],
      [-H, H, H, H],
      [-H, -H, -H, H],
      [H, -H, H, H],
    ] as const)
      b.wall(x1, z1, x2, z2, 1.6, 'concrete_wall_008', 0.8, 0x6a6a6a);
  }

  // objective beacon at the core anchor: a fortified survivor camp
  const c = b.anchors.core;
  for (let k = 0; k < 4; k++) {
    const a0 = (k / 4) * Math.PI * 2 + 0.3;
    const a1 = a0 + 0.95;
    const r = 7.5;
    b.sandbags(c.x + Math.cos(a0) * r, c.z + Math.sin(a0) * r, c.x + Math.cos(a1) * r, c.z + Math.sin(a1) * r);
  }
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 1.1;
    b.clutter(c.x + Math.cos(a) * 4.5, c.z + Math.sin(a) * 4.5, ['milcrate', 'ammo', 'jerrycan', 'crate', 'medbox'], 3, 1.2);
  }
  b.prop('searchlight', c.x + 3, c.z - 3, { rot: -0.8, collide: false });
  b.prop('searchlight', c.x - 3, c.z + 3, { rot: 2.4, collide: false });
  b.lamp(c.x + 5.5, c.z + 5.5, 0xfff1d6, false, false);
  const coreGroup = new THREE.Group();
  coreGroup.position.set(c.x, 0, c.z);
  b.root.add(coreGroup);
  b.prop('generator', c.x, c.z, { rot: 0, scale: 1.4 });
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.35, 0),
    new THREE.MeshStandardMaterial({ color: 0x0f2a1c, emissive: def.accent, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.4 }),
  );
  core.position.y = 2.6;
  // painted perimeter line (muted, not neon)
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(def.accent).lerp(new THREE.Color(0x8a8070), 0.6), transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.6, 3.85, 64), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(5.6, 5.75, 64), ringMat.clone());
  ring2.rotation.x = -Math.PI / 2;
  ring2.position.y = 0.06;
  const coreGlow = new THREE.PointLight(def.accent, 3, 14, 1.8);
  coreGlow.position.y = 2.6;
  const alarm = new THREE.PointLight(0xff3030, 0, 18, 1.8);
  alarm.visible = false;
  alarm.position.y = 4;
  coreGroup.add(core, ring, ring2, coreGlow, alarm);

  // evac marker (flare + smoke column), hidden until a mode needs it
  const e = b.anchors.evac;
  const evacMarker = new THREE.Group();
  evacMarker.position.set(e.x, 0, e.z);
  const evRing = new THREE.Mesh(new THREE.RingGeometry(5.2, 5.6, 64), new THREE.MeshBasicMaterial({ color: 0x5fae6e, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
  evRing.rotation.x = -Math.PI / 2;
  evRing.position.y = 0.07;
  const evLight = new THREE.PointLight(0x3dff9a, 0, 18, 1.6);
  evLight.position.y = 3;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 40, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x3dff9a, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
  );
  beam.position.y = 20;
  evacMarker.add(evRing, beam);
  // keep the light outside the hidden group (intensity 0 until evac): toggling a
  // light's visibility changes the scene light count → all shaders recompile
  evLight.position.set(e.x, 3, e.z);
  b.root.add(evLight);
  evacMarker.visible = false;
  b.root.add(evacMarker);

  // shootable set dressing: explosive drums near cover + barricades in the camp's gaps.
  // Own seeded stream, so the map's own layout (and co-op parity) stays as it was.
  {
    let seed = (def.seed * 7919 + 77) >>> 0;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    let placed = 0;
    for (let tries = 0; tries < 400 && placed < 16; tries++) {
      const x = (rnd() * 2 - 1) * def.half * 0.92;
      const z = (rnd() * 2 - 1) * def.half * 0.92;
      if (!b.isClear(x, z, 1.4) || Math.hypot(x - c.x, z - c.z) < 14) continue;
      const kind = rnd() < 0.7 ? 'barrel' : 'gas';
      b.interact.push({ x, z, rot: rnd() * 6.28, kind });
      // usually a small cluster: chain reactions
      if (rnd() < 0.5 && b.isClear(x + 1.1, z + 0.4, 0.6)) b.interact.push({ x: x + 1.1, z: z + 0.4, rot: rnd() * 6.28, kind: 'barrel' });
      b.clear(x, z, 2);
      placed++;
    }
    for (const k of [0, 2]) {
      // the sandbag arcs leave gaps (two get a plank wall, short enough to walk round) at a0 + 0.95 … a0 + 1.57: plug them with planks
      const a = (k / 4) * Math.PI * 2 + 0.3 + 1.26;
      const r = 7.5;
      b.interact.push({ x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r, rot: -a + Math.PI / 2, kind: 'barricade' });
    }
  }

  const weather = new WeatherFx(scene, def.weather, typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
  const ready = b.finishProps();
  const flick = b.lights.filter((l) => l.userData.flicker);
  const spinners = collectSpinners(b.root);

  return {
    def,
    bound: def.half,
    anchors: b.anchors,
    interact: b.interact,
    ready,
    root: b.root,
    colliders: b.colliders,
    core,
    ring,
    ring2,
    alarm,
    coreGlow,
    sectorMarkers: [],
    evacMarker,
    update: (dt, t, center) => {
      weather.update(dt, center);
      for (const s of spinners) s.o.rotation[s.axis] += s.speed * dt;
      for (let i = 0; i < flick.length; i++) flick[i]!.intensity = 8 + Math.sin(t * 13 + i * 3) * 2 + Math.sin(t * 31 + i) * 1.4;
      if (evacMarker.visible) {
        evRing.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
        evLight.intensity = 6 + Math.sin(t * 5) * 2;
      } else if (evLight.intensity !== 0) evLight.intensity = 0;
    },
    dispose: () => {
      weather.dispose();
      b.dispose();
    },
  };
}
