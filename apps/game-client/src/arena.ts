import { mountTouchControls, wantsTouchControls } from './touchControls';
import { buildMilitaryTruck, rollTruckWheels } from './vehicleModels';
import { pushOutOfTruck } from './truckNav';
import * as THREE from 'three';
import { ensureWeaponEnvironment } from './weaponAssets';
import { castAbility, createAbilityRuntime } from './abilities';
import {
  alignGunToAim,
  attachVrmToOperative,
  bumpOperativeAnim,
  beginZombieVrmAttachBudget,
  disposeZombieVrm,
  requestZombieVrm,
  preloadAvatars,
  createVrmAvatar,
  operativeAction,
  poolZombieAvatar,
} from './avatars';
import { ZOMBIE_LOOKS } from './zombieLook';
import { PowerUps, POWER_DEFS, type IndicatorSrc } from './powerups';
import { createHookerModel, tickHooks, clearHooks } from './hooker';
import { allAvatarUrls } from './roster';
import { rosterById } from './roster';
import { currentRunLoadout, weaponGear, weaponSkin, type RunLoadout } from './loadout';
import { createHeroAbilityRuntime, type HeroAbilityRuntime, type HeroBuffs, type HeroSlot } from './heroAbilities';
import { BOSS_VARIANT_IDS, BOSS_VARIANTS, pickBossVariant, type BossVariant, type BossVariantDef } from './bossVariants';
import { giantBossCap, giantBossInterval, pickGiantBoss, rollSpawnType, TIER_XP, ZOMBIE_TYPES, zombieTypeIndex, type ZombieTypeDef } from './zombieTypes';
import { resetTraitQueue, tickTraitQueue, tickZombieTraits, traitDamageMul, typeOf, zombieTraitDeath } from './zombieTraits';
import { MELEE_STYLES, meleeStyleOf } from './meleeStyles';
import { WEAPONS as ALL_WEAPONS, weaponByVariant, weaponIndexOfVariant, weaponVariantId, type WeaponFxDef } from './weapons';
import { createGameAudio, type AudioBusId, type AudioBusLevels } from './audio';
import { waveKindForLevel } from '@protocol-z/shared';
import { buildSpawnField } from './spawnField';
import type { NetSession } from './netSession';
import { coopDifficulty, PICKUP_RADIUS, PICKUP_SECONDS, tickDowned } from './coopRules';
import { NET_MAX_MARKS, type NetHero, type NetMark, type NetObjective } from '@protocol-z/shared';
import {
  HORDE_WARN_SECONDS,
  aliveSlack,
  aliveTarget as directorAliveTarget,
  hordeSpeedMul,
  initialSpawnCount,
  ambientRate,
  earlyDamageMul,
  isHordeWave,
  zombieHpMul,
  lateHpMul,
  lateDamageMul,
  lateSpeedMul,
  PressureTuner,
  spawnRate,
  waveBudget,
} from './spawnDirector';
import {
  animateOperative,
  animateZombieWalk,
  beginReload,
  createOperative,
  createZombie,
  flashZombieHurt,
  setOperativeWeapon,
  tickReload,
  updateZombieHurtFlash,
  type OperativeVisual,
  type ZombieVisual,
} from './characters';
import { SpatialHash2D } from './spatialHash';
import { advanceReactionClock, applyStatus, freezeZombie, rollStatusOnHit, setReactionHandler, statusTint, tickZombieStatuses, type ReactionId } from './statusEffects';
import { beginZombieLodFrame, setZombieLodScale, zombieVrmLod } from './vrmLod';
import {
  deathBurstScale,
  deathDecalScale,
  engageRangeFor,
  hitRadiusFor,
  moanChanceFor,
  NET_ZOMBIE_KINDS,
  pickWaveSpawnKind,
} from './zombieKinds';
import { nearbyBoxes, resolveCircleAabbs } from './collision';
import { billboardHealthBars, createCombatFx, type HealthBar } from './fx';
import { createInput } from './input';
import { faceToward, sanitizeObject3D } from './look';
import { createInventory, addItem, consumeItem, type InventoryState } from './inventory';
import {
  createWorldItem,
  buildSampleModel,
  rollItemDrop,
  updateWorldItem,
  ITEM_DEFS,
  type ItemId,
  type WorldItem,
} from './items';
import { bloodMap, disposeMaterialTextures } from './materials';
import { buildGameMap } from './gameMap';
import { MAPS } from './mapDefs';
import { DIFFICULTIES, ModeRuntime, type MissionSelection, type RunOutcome } from './gameModes';
import type { RunStats } from './achievements';
import { ALLY_TEMPLATES } from './rescue';
import { applyMetaRunBonuses, loadMetaSave, type RunSummary } from './metaSave';
import {
  createMissionRuntime,
  tickMission,
  type MissionHudState,
} from './mission';
import {
  banishUpgrade,
  createProgressState,
  gainProgressXp,
  getActiveClass,
  listUnlockedWeaponDefs,
  lockdownUpgrade,
  rerollUpgrades,
  selectUpgrade,
  setActiveClassForWeapon,
  skipUpgrade,
  startAbilityCooldown,
  tickProgressTimers,
  weaponDisplayName,
  weaponUnlockLabel,
  type UpgradeCardDef, type CardStatContext, exportRunProgress, importRunProgress, type SavedRunProgress } from './progression';
import {
  MAX_SQUAD_SIZE,
  createRescueSlots,
  getRescueHud,
  tickRescueSystem,
  type RescueHudInfo,
} from './rescue';
import {
  SKILL_NODES,
  activateRage,
  applySkillPassiveMods,
  canUnlock,
  createSkillTreeState,
  effectivePickupRadius,
  grantSkillPoint,
  isRaging,
  tickSkillTree,
  unlockSkill,
  type SkillId,
  type SkillTreeState,
} from './skilltree';
import type { WeaponId } from './weapons';
import {
  beginZombieAttack,
  bloaterExplode,
  tickZombiePassive,
  zombieDeathEffects,
  hookTelegraph,
  breakGrab,
  chooseZombieSkill,
  fireRateDebuffMul,
  frenzyMul,
  operativePinned,
  rangedSkillFor,
  telegraphZombieSkill,
  tickAcidSpits,
  tickOperativeSlow,
  tickZombieAttack,
  ZombieHazards,
  ZOMBIE_SKILL_IDS,
  type AcidSpit,
  type ZombieCombatCtx,
} from './zombieCombat';
import { SkillFx } from './skillFx';
import { createRunSkillState, HERO_START_SKILL, RUN_SKILLS, RunSkillRuntime, SKILL_MAX, type RunSkillId } from './runSkills';
import { ALLY_XP_SHARE, HeroXpLedger, loadHeroProgress, treeTotals } from './heroProgress';
import { applyModDeltas, applyWeaponStep } from './progression';
import { recomputeSkillDerived } from './skilltree';
import { CoopMirror, packKit } from './coopMirror';
import { applyGear, equippedAttachments } from './attachments';
import { SeeThrough, type SeeTarget } from './seeThrough';
import { NavField } from './navField';
import { applyTypeDeco, updateTypeDeco } from './zombieDeco';
import { createPostFx } from './postFx';
import { Interactables } from './interactables';
import { Atmosphere } from './atmosphere';
import { Gibs } from './gibs';
import { buzz, GyroAim } from './mobileFeel';
import { dailyEffects } from './daily';
import { emptyRunStats, mvpCards, packStats, unpackStats, type MvpCard, type PlayerRunStats } from './mvp';
import type { OperativeId } from './roster';
import { queueZombieAnim, setOperativeDead, spawnZombieCorpse, tickZombieCorpses, type ZombieCorpse } from './avatars';

export interface ArenaHudState {
  heroId: string;
  /** end of run: one card per player (co-op: what team mates reported) */
  mvp?: MvpCard[];
  meId?: string;
  /** recent loot pickups (newest last) — name + what it does */
  pickups?: Array<{ name: string; desc: string; age: number }>;
  /** off-screen / on-screen markers for important things */
  /** owned radio fire-support (H key) */
  support?: { icon: string; name: string; cd: number; max: number } | null;
  /** radio chatter subtitles */
  subtitle?: { text: string; who: 'me' | 'radio' } | null;
  /** co-op guest: how far behind the host the world is drawn / how unevenly packets arrive */
  net?: { delayMs: number; jitterMs: number } | null;
  indicators?: Array<{ x: number; y: number; ang: number; on: boolean; color: string; icon: string; label: string; timer?: number; urgent?: boolean; dist: number; named?: boolean; progress?: number }>;
  /** active timed power-ups */
  buffs?: Array<{ icon: string; name: string; left: number; color: string }>;
  heroAbilities: Array<{ slot: string; name: string; icon: string; color: number; cooldown: number; maxCooldown: number; level: number }>;
  /** set when the mission is won / lost (sim is frozen) */
  runOver?: RunOutcome | null;
  revivesLeft?: number;
  runStats?: RunStats;
  /** YAZS run skills + passives (optional for older HUD consumers) */
  runSkills?: Array<{ id: string; icon: string; name: string; level: number; evo: boolean; passive: boolean }>;
  weaponSlots: Array<{ name: string; active: boolean; tier: number; variant: string; locked?: boolean; unlockAt?: number; level?: number }>;
  /** persistent operative level (0-75) */
  heroLevel?: number;
  weapon: string;
  weaponId: WeaponId;
  className: string;
  abilityName: string;
  abilityReady: boolean;
  abilityCooldown: number;
  abilityMaxCooldown: number;
  hp: number;
  maxHp: number;
  xp: number;
  xpToLevel: number;
  level: number;
  kills: number;
  wave: number;
  combo: number;
  alive: boolean;
  pausedForUpgrade: boolean;
  /** Player Esc pause (sim frozen; not upgrade draft). */
  paused: boolean;
  /** co-op: seconds left on the shared 3-2-1 resume countdown (0 = none) */
  pauseCountdown: number;
  /** co-op: who paused the shared game */
  pausedBy: string;
  choices: UpgradeCardDef[];
  unlockedWeapons: Array<{ id: WeaponId; label: string }>;
  modsSummary: string[];
  /** current stats, so upgrade cards show "now >> after" */
  cardCtx?: CardStatContext;
  /** how many times each upgrade card was taken this run */
  pickCounts?: Record<string, number>;
  overdrive: boolean;
  pierceShots: number;
      squad: Array<{
        name: string;
        hp: number;
        maxHp: number;
        alive: boolean;
        icon?: string;
        classId?: string;
      }>;
  rescue: RescueHudInfo[];
  runTimeSec: number;
  inventory: Array<{ id: ItemId; name: string; count: number }>;
  scrap: number;
  shield: number;
  shieldMax: number;
  skillPoints: number;
  skills: Array<{
    id: SkillId;
    name: string;
    description: string;
    rank: number;
    maxRank: number;
    cost: number;
    canUnlock: boolean;
    column: number;
    row: number;
  }>;
  showSkillTree: boolean;
  showInventory: boolean;
  raging: boolean;
  pickupRadius: number;
  ammo: number;
  magSize: number;
  reloading: boolean;
  reloadProgress: number;
  mission: MissionHudState;
  maxSquad: number;
  rerolls: number;
  lockdowns: number;
  banishes: number;
  lockedChoiceIndex: number | null;
  moveSpeedMult: number;
  xpMult: number;
  armorFlat: number;
  critChance: number;
  dangerLevel: number;
}

export interface ArenaHandle {
  scene: THREE.Scene;
  devGoto: (label: string) => boolean;
  devHurtPlayer: (amount: number) => void;
  /** dev: the player's root (camera rigs in tests) */
  devPlayerRoot: () => THREE.Object3D;
  devSpawn: (n: number) => number;
  devGainXp: (amount: number) => void;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  dispose: () => void;
  setSize: (w: number, h: number) => void;
  animate: (t: number) => void;
  getWeaponName: () => string;
  getHudState: () => ArenaHudState;
  getRunSummary: () => RunSummary;
  selectUpgrade: (index: number) => void;
  rerollUpgrades: () => void;
  lockdownUpgrade: (index: number) => void;
  banishUpgrade: (index: number) => void;
  skipUpgrade: () => void;
  activateAbility: () => void;
  unlockSkillNode: (id: SkillId) => void;
  useItem: (id: ItemId) => void;
  toggleSkillTree: () => void;
  toggleInventory: () => void;
  setPaused: (paused: boolean) => void;
  togglePause: () => boolean;
  /** true while this client simulates a co-op world other players are in (it must not stop with the tab) */
  hostsLiveWorld: () => boolean;
  devNetStats: () => { kills: number; reverts: number; delayMs: number; jitterMs: number; hostProtocol: number; pending: number };
  getAudioBusLevels: () => AudioBusLevels;
  setAudioBusLevel: (bus: AudioBusId, value: number) => void;
  /** kamera uzaklığı (0.55 yakın … 1.85 uzak); cihazda saklanır */
  getCamZoom: () => number;
  setCamZoom: (z: number) => void;
  /** grafik: 'auto' ya da sabit kademe 0 (yüksek) … 3 (çok düşük) */
  getGraphics: () => { auto: boolean; tier: number };
  setGraphics: (g: { auto: boolean; tier?: number }) => void;
}

type Decal = { mesh: THREE.Mesh; life: number };
type Gem = { mesh: THREE.Object3D; life: number; xp: number };
type MuzzleFlash = { mesh: THREE.Mesh; life: number };
type Bullet = {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  owner: OperativeVisual;
  pierce: number;
  fx?: WeaponFxDef;
};

const PLAYER_RADIUS = 0.55;
const ZOMBIE_RADIUS = 0.5;
/** Soft cap — raised with spatial hash + VRM LOD; still far below design aspirational counts. */
/** alive cap: phones keep the old budget, desktops can show bigger late-game hordes */
/** beyond this distance from my hero a team mate cannot be on screen (top-down camera) */
const OFFSCREEN_ALLY_R2 = 30 * 30;
const MAX_ZOMBIES_BASE = 48;
const MAX_ZOMBIES_DESKTOP = 64;
const ZOMBIE_HIT_QUERY_R = 1.5;
const CAM_ZOOM_MIN = 0.55;
const CAM_ZOOM_MAX = 1.85;

/** dev: ?god=1 — player takes 2 % damage (testing) */
const DEV_GOD = typeof location !== 'undefined' && new URLSearchParams(location.search).get('god') === '1';

/** Co-op guest progress that survives a drop-out (keyed by the match ticket). */
export interface RunResume {
  key: string;
  /** coming back into a match already under way */
  rejoin: boolean;
}

const RESUME_PREFIX = 'coombie:coop-run:';

export function createArena(container: HTMLElement, opts: { loadout?: RunLoadout; net?: NetSession | null; resume?: RunResume | null } = {}): ArenaHandle {
  const loadout = opts.loadout ?? currentRunLoadout();
  /**
   * Co-op: the host's arena runs the world; a guest's arena draws the host's snapshots and
   * only simulates its own hero. Other players appear as squad members driven by the network.
   */
  const net = opts.net ?? null;
  const resume = net && opts.resume ? opts.resume : null;
  const netPlay = !!net;
  const isGuest = net?.role === 'guest';
  const isHost = net?.role === 'host';
  const mission: MissionSelection = loadout.mission ?? { map: 'city', mode: 'survival', difficulty: 'normal' };
  const mapDef = MAPS[mission.map] ?? MAPS.city;
  const diff = DIFFICULTIES[mission.difficulty] ?? DIFFICULTIES.normal;
  /** günlük görev twists (all 1 / off outside the daily) */
  const dmod = dailyEffects(mission.mods);
  /**
   * Co-op is harder than solo: every extra player adds zombie health, numbers and a
   * little bite, so a squad still has to work for it (and one strong build can't carry).
   */
  const coopScaleCache = { n: -1, v: { hp: 1, count: 1, dmg: 1 } };
  let coopCapMul = 1;
  /** humans in the match (kept in step with the co-op allies) */
  let coopPlayers = 1;
  const coopScale = () => {
    const n = coopPlayers;
    if (coopScaleCache.n !== n) {
      coopScaleCache.v = coopDifficulty(n);
      coopCapMul = Math.min(1.55, 1 + 0.05 * Math.max(0, n - 1));
    }
    coopScaleCache.n = n;
    return coopScaleCache.v;
  };
  const LT = mapDef.lighting;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(LT.bg);
  scene.fog = new THREE.FogExp2(LT.fog, LT.fogDensity * 0.6);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 500);
  camera.position.set(0, 22, 16);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  ensureWeaponEnvironment(renderer);
  // ---- adaptive quality: 0 high · 1 medium · 2 low · 3 very low --------------
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  let quality = (() => {
    try {
      // v2: eski sürüm telefonları kalıcı olarak "düşük"e (0.9x) kilitlemişti — sıfırla
      const raw = localStorage.getItem('protocol-z-quality-v2');
      const q = raw === null ? NaN : Number(raw);
      if (Number.isFinite(q) && q >= 0 && q <= 3) return q;
    } catch {
      /* ignore */
    }
    return 1;
  })();
  // Çizim çözünürlüğü (cihaz piksel oranı üst sınırı). Telefonlar 3x yoğunlukta: önceki 0.9x
  // sahneyi ekranın üçte biri çözünürlükte çizip büyütüyordu → uzaktaki her şey pikselli.
  let autoQuality = (() => {
    try {
      return localStorage.getItem('protocol-z-quality-auto') !== '0';
    } catch {
      return true;
    }
  })();
  // Telefon orta kalite 2.0 → 1.8: ~%20 daha az piksel (her pikselde PBR + ışıklar + bloom);
  // küçük ekranda keskinlik farkı görünmez.
  const QUALITY_DPR = coarse ? [2.4, 1.8, 1.5, 1.2] : [2, 1.5, 1.15, 0.9];
  /** per tier: full skeleton updates a frame, and how far out zombies keep their skinned model */
  const QUALITY_POSES = [14, 12, 9, 6];
  const QUALITY_LOD = [1, 1, 0.85, 0.72];
  setZombieLodScale(QUALITY_LOD[quality]!);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY_DPR[quality]!));
  renderer.shadowMap.enabled = true;
  // high: shadow map every frame · lower tiers refresh it on a cadence (see animate)
  renderer.shadowMap.autoUpdate = quality < 1;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = LT.exposure;
  container.appendChild(renderer.domElement);
  renderer.domElement.tabIndex = 0;
  renderer.domElement.style.outline = 'none';
  renderer.domElement.focus();

  // Dramatic apocalyptic lighting: Cool ambient fill, warm harsh directional key light, and rim kick
  const ambientLight = new THREE.AmbientLight(LT.ambient[0], LT.ambient[1] * 1.6);
  const hemiLight = new THREE.HemisphereLight(LT.hemi[0], LT.hemi[1], LT.hemi[2] * 1.5);
  scene.add(ambientLight, hemiLight);

  const sun = new THREE.DirectionalLight(LT.sun[0], LT.sun[1] * 1.25);
  const sunOff = new THREE.Vector3(...LT.sunDir);
  sun.position.copy(sunOff);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(quality === 0 ? 2048 : 1024);
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.04;
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 130;
  sun.shadow.camera.left = -32;
  sun.shadow.camera.right = 32;
  sun.shadow.camera.top = 32;
  sun.shadow.camera.bottom = -32;
  scene.add(sun);
  scene.add(sun.target);

  // Cinematic blue rim backlight
  const rimLight = new THREE.DirectionalLight(LT.rim[0], LT.rim[1]);
  rimLight.position.set(-25, 20, -18);
  scene.add(rimLight);
  renderer.shadowMap.needsUpdate = true;

  const postFx = createPostFx(renderer, scene, camera, coarse);
  {
    // night maps glow more; bright day maps keep a high threshold so sunlit ground doesn't bloom
    const bgL = new THREE.Color(LT.bg).getHSL({ h: 0, s: 0, l: 0 }).l;
    const night = bgL < 0.045;
    postFx.setLook({ bloom: night ? 0.72 : 0.48, threshold: night ? 0.8 : 1.05, vignette: night ? 0.42 : 0.32 });
  }
  postFx.setTier(quality);
  const map = buildGameMap(scene, mission.map, renderer);
  const atmosphere = new Atmosphere({
    scene,
    renderer,
    ambient: ambientLight,
    hemi: hemiLight,
    sun,
    rim: rimLight,
    base: LT,
    weather: map.def.weather,
    mul: { ambient: 1.6, hemi: 1.5, sun: 1.25 },
    onFlash: (a) => postFx.flash(a),
    onThunder: (delay, big) => setTimeout(() => audio.playThunder(big), delay * 1000),
  });
  const ARENA_BOUND = map.bound;
  const colliders = map.colliders;
  const audio = createGameAudio();
  audio.startScape({ map: mission.map, weather: map.def.weather, night: new THREE.Color(LT.bg).getHSL({ h: 0, s: 0, l: 0 }).l < 0.045 });
  let threatT = 0;
  const fx = createCombatFx(scene);
  const skillFx = new SkillFx(scene);
  const powerUps = new PowerUps(scene, skillFx);
  skillFx.setCamera(camera);
  const abilityRuntime = createAbilityRuntime(scene);
  const bloodTex = bloodMap();
  const healthBars: HealthBar[] = [];
  const progress = createProgressState('assaulter');
  const metaAtBoot = loadMetaSave();

  // Solo start — allies join only via rescue events
  const hero = rosterById(loadout.heroId);
  const player = createOperative({
    color: hero.accent,
    scale: hero.scale,
    isPlayer: true,
    moveSpeed: hero.speed,
    weaponIndex: hero.weaponIndex,
    name: hero.name,
    maxHp: Math.round(hero.hp * dmod.pHp),
    gender: hero.gender,
    avatarUrl: hero.avatarUrl,
    rosterId: hero.id,
    classId: hero.classId,
  });
  player.root.userData.cosmetics = {
    costume: loadout.costume,
    accessories: loadout.accessories,
    backpack: loadout.backpack,
  };
  // Hide neon proxy until VRM arrives — avoids placeholder flash on boot
  player.proxy.visible = false;
  player.root.position.copy(map.anchors.spawn);
  if (net?.roster) {
    // spread the team around the spawn so nobody starts inside a team mate
    const idx = Math.max(0, net.roster.players.findIndex((p) => p.playerId === net.playerId));
    if (idx > 0) {
      const a = (idx / 8) * Math.PI * 2;
      player.root.position.x += Math.cos(a) * 2.6;
      player.root.position.z += Math.sin(a) * 2.6;
    }
  }
  scene.add(player.root);
  healthBars.push(player.healthBar);
  const squad: OperativeVisual[] = [player];

  const rescueSlots = createRescueSlots();
  const inventory: InventoryState = createInventory();
  const skills: SkillTreeState = createSkillTreeState();
  // persistent operative tree (lobby) → run-start bonuses
  const heroProg = loadHeroProgress(hero.id);
  const tree = treeTotals(heroProg);
  applyModDeltas(progress.mods, tree.mods);
  skills.bonusShield = tree.shield;
  skills.bonusPickup = tree.pickup;
  recomputeSkillDerived(skills);
  skills.shield = skills.shieldMax;
  progress.rerolls += tree.draftTools;
  progress.lockdowns += tree.draftTools;
  progress.banishes += tree.draftTools;
  const xpLedger = new HeroXpLedger();
  const worldItems: WorldItem[] = [];
  let showSkillTree = false;
  let showInventory = false;

  // Loadout slots (1–5 + backpack). Every family counts as unlocked so level-up
  // "unlock weapon" cards never fight the armory loadout.
  const weaponSlots = loadout.weaponSlots.length ? [...loadout.weaponSlots] : ['rifle'];
  let activeSlot = 0;
  // Run starts with the first loadout weapon only; the rest open with run level.
  const SLOT_UNLOCK_LEVELS = [1, 5, 12, 20, 30, 40, 50, 60];
  const slotUnlockLevel = (i: number) => (i === 1 && tree.earlySlot ? 1 : SLOT_UNLOCK_LEVELS[i] ?? 60 + i * 10);
  let unlockedSlots = 0;
  const syncWeaponSlots = (announce: boolean) => {
    while (unlockedSlots < weaponSlots.length && progress.level >= slotUnlockLevel(unlockedSlots)) {
      const def = weaponByVariant(weaponSlots[unlockedSlots]!);
      if (!progress.slotWeapons.has(def.id)) {
        progress.slotWeapons.set(def.id, def.name);
        for (let k = 0; k < tree.weaponHeadStart; k++) applyWeaponStep(progress, def.id);
      }
      unlockedSlots += 1;
      if (announce) {
        notePickup(`Yeni silah: ${def.name}`, `${unlockedSlots}. slot açıldı · [${unlockedSlots}] ile kuşan, kartlarla geliştir`);
        missionRuntime.banner = `YENİ SİLAH: ${def.name.toUpperCase()}`;
        missionRuntime.bannerUntil = simTime + 2.6;
      }
    }
  };
  // armory gear: base power + attachments (stats and the models on the gun)
  player.gear = (w) => {
    const g = weaponGear(weaponVariantId(w));
    return { weapon: applyGear(w, g), attachments: equippedAttachments(g, w), skin: weaponSkin(weaponVariantId(w)) };
  };
  setOperativeWeapon(player, weaponIndexOfVariant(weaponSlots[0]!));
  setActiveClassForWeapon(progress, player.weapon.id);
  progress.activeClassId = hero.classId;
  for (const w of ALL_WEAPONS) progress.unlockedWeapons.add(w.id);
  let heroRt: HeroAbilityRuntime | null = null;
  /** co-op: team mates' abilities and skills drawn on this screen */
  let coopMirror: CoopMirror | null = null;
  const NO_BUFF: HeroBuffs = { damage: 1, fireRate: 1, move: 1, armor: 0, crit: 0 };
  const heroBuffs = (op: OperativeVisual): HeroBuffs => {
    let b = heroRt ? heroRt.buffsFor(op, simTime) : NO_BUFF;
    if (!op.isPlayer) return b;
    if (coopMirror) b = coopMirror.buffsFor(op, simTime, b);
    const pu = powerUps;
    const dmg = pu.isActive('damage', simTime) ? 1.6 : 1;
    const fr = pu.isActive('firerate', simTime) ? 1.5 : 1;
    const mv = pu.isActive('speed', simTime) ? 1.45 : 1;
    if (dmg === 1 && fr === 1 && mv === 1) return b;
    return { ...b, damage: b.damage * dmg, fireRate: b.fireRate * fr, move: b.move * mv };
  };
  let magnetAllUntil = 0;
  let subtitle: { text: string; who: 'me' | 'radio'; until: number } | null = null;
  applyMetaRunBonuses(progress, player, metaAtBoot);
  void (async () => {
    await preloadAvatars();
    const avatar = await attachVrmToOperative(player, hero.gender);
    if (!avatar) player.proxy.visible = true;
  })();

  let kills = 0;
  let wave = 1;
  let combo = 0;
  let comboTimer = 0;
  let shake = 0;
  let waveTimer = 0;
  const missionRuntime = createMissionRuntime();
  let pendingMissionKill = false;
  let pendingMissionRescue = false;
  let spawnBudget = 0;
  let spawnAcc = 0;
  let simTime = 0;
  let missionHud = tickMission({
    runtime: missionRuntime,
    wave: 1,
    dt: 0,
    simTime: 0,
    playerX: 0,
    playerZ: 0,
    squadSize: 1,
    justKilled: false,
    justRescued: false,
  });

  const MAX_ZOMBIES_SOLO = Math.round((coarse ? MAX_ZOMBIES_BASE : MAX_ZOMBIES_DESKTOP) * Math.min(1.35, diff.count));
  /** büyük takımda (12'ye kadar) daha kalabalık sürü: kişi başı +%5, en fazla +%55 */
  const maxZombies = () => Math.round(MAX_ZOMBIES_SOLO * coopCapMul * dmod.capMul);
  // walkable area connected to the player: spawns never land outside the map or in sealed pockets
  const MIN_FIELD_CELLS = 60;
  let spawnField = buildSpawnField(ARENA_BOUND, colliders, player.root.position.x, player.root.position.z, ZOMBIE_RADIUS, 1.5);
  /** roofs / tree crowns / walls go see-through over heroes and nearby zombies */
  const seeThrough = new SeeThrough();
  seeThrough.patch(map.root);
  const seeTargets: SeeTarget[] = [];
  const seePool: SeeTarget[] = Array.from({ length: 16 }, () => ({ pos: new THREE.Vector3(), radius: 1 }));
  const seeZ: { z: ZombieVisual; d: number }[] = [];
  const updateSeeThrough = () => {
    seeTargets.length = 0;
    let k = 0;
    const push = (x: number, y: number, z: number, r: number) => {
      const t = seePool[k++];
      if (!t) return;
      t.pos.set(x, y, z);
      t.radius = r;
      seeTargets.push(t);
    };
    const P = player.root.position;
    push(P.x, 1.1, P.z, 2.2);
    for (const op of squad) if (op !== player && op.root.visible) push(op.root.position.x, 1.1, op.root.position.z, 1.8);
    seeZ.length = 0;
    for (const z of zombies) {
      if (z.hp <= 0) continue;
      const d = (z.root.position.x - P.x) ** 2 + (z.root.position.z - P.z) ** 2;
      if (d < 34 * 34) seeZ.push({ z, d });
    }
    seeZ.sort((a, b) => a.d - b.d);
    for (const { z } of seeZ) {
      if (k >= seePool.length) break;
      const big = z.root.scale.x > 1.4;
      push(z.root.position.x, big ? 1.8 : 1.0, z.root.position.z, big ? 2.2 : 1.3);
    }
    seeThrough.update(camera, renderer, seeTargets);
  };
  /** zombie navigation field (host / solo): built once the props are in */
  let nav: NavField | null = null;
  let navT = 0;
  const navSteer = { x: 0, z: 0 };
  void map.ready.then(() => {
    seeThrough.patch(map.root);
    if (!isGuest) {
      try {
        nav = new NavField(ARENA_BOUND + 4, colliders);
      } catch (err) {
        console.warn('[arena] nav field failed — straight chase', err);
      }
    }
    // props finish loading asynchronously → colliders are only complete now
    spawnField = buildSpawnField(ARENA_BOUND, colliders, player.root.position.x, player.root.position.z, ZOMBIE_RADIUS, 1.5);
  });
  let netZombieSeq = 0;
  let lastBossVariant: BossVariant | null = null;
  /** late game: keeps zombies a match for the heroes' growing power */
  const pressure = new PressureTuner();
  let giantT = 0;
  let lastGiant: string | null = null;
  /** a horde wave is draining its budget: faster zombies, all from one side */
  let hordeActive = false;
  let hordeAngle = 0;
  let hordeWarned = false;
  const zombies: ZombieVisual[] = [];
  const zombieHash = new SpatialHash2D<ZombieVisual>(4);
  const zombieQuery: ZombieVisual[] = [];
  let lodFrame = 0;
  const shieldMat = new THREE.MeshStandardMaterial({ color: 0x2a3036, roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.72 });
  const shieldRimMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.7 });
  const shieldGeo = new THREE.BoxGeometry(0.75, 1.15, 0.05);
  const shieldRimGeo = new THREE.BoxGeometry(0.8, 0.1, 0.08);
  const addRiotShield = (z: ZombieVisual) => {
    const g = new THREE.Group();
    const plate = new THREE.Mesh(shieldGeo, shieldMat);
    plate.castShadow = true;
    const top = new THREE.Mesh(shieldRimGeo, shieldRimMat);
    top.position.y = 0.58;
    const bot = top.clone();
    bot.position.y = -0.58;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.09, 0.055), new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.6 }));
    band.position.set(0, 0.25, 0.01);
    g.add(plate, top, bot, band);
    g.position.set(0.12, 1.05, 0.55);
    g.rotation.y = -0.15;
    z.root.add(g);
    z.root.userData.shield = g;
  };
  /** Give a freshly created boss its variant: stats, size, ground aura and arrival banner. */
  const applyBossVariant = (z: ZombieVisual): void => {
    // dev: ?boss=kovan forces a variant
    const forced = new URLSearchParams(location.search).get('boss') as BossVariant | null;
    const def = BOSS_VARIANTS[forced && forced in BOSS_VARIANTS ? forced : pickBossVariant(wave, lastBossVariant)];
    lastBossVariant = def.id;
    z.root.userData.bossVariant = def.id;
    z.maxHp = Math.ceil(z.maxHp * def.hpMul);
    z.hp = z.maxHp;
    z.attackDamage = Math.max(1, Math.ceil(z.attackDamage * def.damageMul));
    z.speed *= def.speedMul;
    applyBossLook(z, def);
    missionRuntime.banner = `☠ ${def.name.toLocaleUpperCase('tr')} — ${def.intro}`;
    missionRuntime.bannerUntil = simTime + 4;
  };
  /** Stats, size, ground marker and (first sighting / boss) banner of a zombie type. */
  const seenTypes = new Set<string>();
  const applyZombieType = (z: ZombieVisual, def: ZombieTypeDef): void => {
    z.maxHp = Math.ceil(z.maxHp * def.hpMul);
    z.hp = z.maxHp;
    z.attackDamage = Math.max(1, Math.ceil(z.attackDamage * def.dmgMul));
    z.speed *= def.speedMul;
    applyTypeLook(z, def);
    if (def.tier === 'boss') {
      missionRuntime.banner = `☠ ${def.name.toLocaleUpperCase('tr')} — ${def.intro}`;
      missionRuntime.bannerUntil = simTime + 4.5;
      shake = Math.max(shake, 0.5);
      audio.playAbility();
    } else if (!seenTypes.has(def.id)) {
      seenTypes.add(def.id);
      missionRuntime.banner = `${def.tier === 'elite' ? '◆ ELİT' : '◇ YENİ TÜR'}: ${def.name.toLocaleUpperCase('tr')} — ${def.intro}`;
      missionRuntime.bannerUntil = simTime + 3.2;
    }
  };
  /** Size + coloured ground marker (shared with co-op replicas). */
  const typeRingGeo = new THREE.RingGeometry(0.82, 1, 40);
  const typeAuraMats = new Map<number, THREE.MeshBasicMaterial>();
  const applyTypeLook = (z: ZombieVisual, def: ZombieTypeDef): void => {
    z.root.userData.ztype = def.id;
    z.root.scale.multiplyScalar(def.scaleMul);
    let mat = typeAuraMats.get(def.color);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      typeAuraMats.set(def.color, mat);
    }
    const ring = new THREE.Mesh(typeRingGeo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    ring.scale.setScalar(def.tier === 'boss' ? 2 : def.tier === 'elite' ? 1.25 : 0.75);
    ring.name = 'bossAura';
    z.root.add(ring);
    applyTypeDeco(z, def);
  };
  /** Size and ground aura of a boss variant (also used for co-op replicas). */
  const applyBossLook = (z: ZombieVisual, def: BossVariantDef): void => {
    z.root.userData.bossVariant = def.id;
    z.root.scale.multiplyScalar(def.scaleMul);
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.9, 40),
      new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.06;
    aura.name = 'bossAura';
    z.root.add(aura);
  };
  /** mode hooks wired once the mode runtime exists (spawns can come first) */
  const modeHooks: { spawned?: (z: ZombieVisual) => void } = {};
  const spawnZombie = (
    kind: ZombieVisual['kind'] = 'grunt',
    nearPlayer = true,
    at?: { x: number; z: number; emerge?: boolean },
    typeDef?: ZombieTypeDef | null,
  ) => {
    if (isGuest) return null; // guests only draw what the host spawned
    const runMin = simTime / 60;
    // ordinary director spawns may roll a special / elite type (later in the run)
    let def = typeDef ?? null;
    if (typeDef === undefined && !at && kind !== 'boss' && kind !== 'hooker') def = rollSpawnType(runMin + dmod.typeBoost);
    if (def) kind = def.base;
    if (zombies.length >= maxZombies() && kind !== 'boss' && def?.tier !== 'boss') return null;
    const z = createZombie(kind);
    z.root.userData.netId = ++netZombieSeq;
    z.proxy.visible = true;
    const waveMul = zombieHpMul(wave) * lateHpMul(runMin) * pressure.hpMul;
    z.maxHp = Math.ceil(z.maxHp * waveMul * diff.hp * coopScale().hp * dmod.zHp);
    z.hp = z.maxHp;
    z.attackDamage = Math.max(1, Math.ceil(z.attackDamage * (1 + (wave - 1) * 0.06) * diff.dmg * earlyDamageMul(simTime) * lateDamageMul(runMin) * pressure.dmgMul * coopScale().dmg));
    z.speed *= diff.speed * lateSpeedMul(runMin) * dmod.zSpeed;
    z.attackDamage = Math.max(1, Math.ceil(z.attackDamage * dmod.zDmg));
    if (def) applyZombieType(z, def);
    else if (kind === 'boss') applyBossVariant(z);
    if (hordeActive && kind !== 'boss' && !at) z.speed *= hordeSpeedMul(wave);
    z.baseSpeed = z.speed;
    // later waves are worth more XP so long runs can climb toward the Lv 200 cap
    z.xpValue = Math.max(1, Math.round(z.xpValue * (1 + (wave - 1) * 0.08) * (def ? TIER_XP[def.tier] : 1)));
    z.healthBar.setRatio(1);

    const ang = Math.random() * Math.PI * 2;
    const dist = nearPlayer ? 20 + Math.random() * 26 : 50 + Math.random() * 70;
    const cx = nearPlayer ? player.root.position.x : 0;
    const cz = nearPlayer ? player.root.position.z : 0;
    const fieldOk = spawnField.size >= MIN_FIELD_CELLS;
    const picked =
      !at && fieldOk
        ? hordeActive && nearPlayer
          ? spawnField.pick(cx, cz, 24, 36, Math.random, { angle: hordeAngle, spread: 0.7 })
          : spawnField.pick(cx, cz, nearPlayer ? 20 : 50, nearPlayer ? 46 : 120)
        : null;
    const x = THREE.MathUtils.clamp(at ? at.x : picked ? picked.x : cx + Math.cos(ang) * dist, -ARENA_BOUND, ARENA_BOUND);
    const zz = THREE.MathUtils.clamp(at ? at.z : picked ? picked.z : cz + Math.sin(ang) * dist, -ARENA_BOUND, ARENA_BOUND);
    let resolved = resolveCircleAabbs(x, zz, ZOMBIE_RADIUS, colliders);
    // collider push-out can leave the map or enter a sealed pocket → pull back to walkable ground
    if (fieldOk && !spawnField.reachable(resolved.x, resolved.z)) resolved = spawnField.snap(resolved.x, resolved.z);
    z.root.position.set(resolved.x, 0, resolved.z);
    scene.add(z.root);
    zombies.push(z);
    healthBars.push(z.healthBar);
    // some of the horde claws its way out of the ground
    if (kind === 'riot') addRiotShield(z);
    const emerge = kind !== 'hooker' && def?.tier !== 'boss' && (at?.emerge ?? (z.kind !== 'boss' && z.kind !== 'crawler' && Math.random() < 0.35));
    if (emerge) {
      z.root.userData.spawnUntil = simTime + 2.1;
      queueZombieAnim(z, { kind: 'spawn', dur: 2.1 });
      fx.spawnBloodBurst(z.root.position, 0.8, 0x3b2a1a);
    }
    modeHooks.spawned?.(z);
    return z;
  };

  if (new URLSearchParams(location.search).get('pu') === '1') {
    powerUps.spawn('speed', player.root.position.x + 26, player.root.position.z + 4);
    powerUps.spawn('damage', player.root.position.x - 6, player.root.position.z + 5);
  }
  // dev: ?zk=hooker,riot spawns those kinds near the player
  for (const k of (new URLSearchParams(location.search).get('zk') ?? '').split(',').filter(Boolean)) {
    const a = Math.random() * Math.PI * 2;
    spawnZombie(k as ZombieVisual['kind'], true, { x: player.root.position.x + Math.cos(a) * 9, z: player.root.position.z + Math.sin(a) * 9, emerge: false });
  }
  // dev: ?zt=dev,saman spawns those zombie types near the player
  for (const id of (new URLSearchParams(location.search).get('zt') ?? '').split(',').filter(Boolean)) {
    const def = ZOMBIE_TYPES.find((d) => d.id === id);
    if (!def) continue;
    const a = Math.random() * Math.PI * 2;
    spawnZombie(def.base, true, { x: player.root.position.x + Math.cos(a) * 10, z: player.root.position.z + Math.sin(a) * 10, emerge: false }, def);
  }
  // opening pressure stays low; the director below ramps it up over the first minutes
  for (let i = 0; i < initialSpawnCount(diff.count); i++) {
    spawnZombie(i % 6 === 0 ? 'acid' : i % 4 === 0 ? 'runner' : 'grunt', true);
  }

  // Kamera: telefonda varsayılan daha yakın (küçük ekranda karakter/zombiler küçük kalıyordu)
  let camZoom = (() => {
    try {
      const v = Number(localStorage.getItem('protocol-z-cam-zoom'));
      if (Number.isFinite(v) && v >= CAM_ZOOM_MIN && v <= CAM_ZOOM_MAX && v > 0) return v;
    } catch {
      /* ignore */
    }
    return coarse ? 0.7 : 1;
  })();
  let camZoomSaveAt = 0;
  const saveCamZoom = () => {
    try {
      localStorage.setItem('protocol-z-cam-zoom', camZoom.toFixed(3));
    } catch {
      /* ignore */
    }
  };
  // İki parmakla yakınlaştır/uzaklaştır (kontrol düğmelerinin dışında, sahnede)
  let pinchD = 0;
  const pinchDist = (t: TouchList) => Math.hypot(t[0]!.clientX - t[1]!.clientX, t[0]!.clientY - t[1]!.clientY);
  const onPinchStart = (e: TouchEvent) => {
    if (e.touches.length === 2) pinchD = pinchDist(e.touches);
  };
  const onPinchMove = (e: TouchEvent) => {
    if (e.touches.length !== 2 || !pinchD) return;
    const d = pinchDist(e.touches);
    camZoom = THREE.MathUtils.clamp(camZoom * (pinchD / d), CAM_ZOOM_MIN, CAM_ZOOM_MAX);
    pinchD = d;
    camZoomSaveAt = performance.now() + 600;
  };
  const onPinchEnd = (e: TouchEvent) => {
    if (e.touches.length < 2) pinchD = 0;
  };
  window.addEventListener('touchstart', onPinchStart, { passive: true, capture: true });
  window.addEventListener('touchmove', onPinchMove, { passive: true, capture: true });
  window.addEventListener('touchend', onPinchEnd, { passive: true, capture: true });

  const bloodDecals: Decal[] = [];
  const gems: Gem[] = [];
  const flashes: MuzzleFlash[] = [];
  const bullets: Bullet[] = [];
  const acidSpits: AcidSpit[] = [];
  const hazards = new ZombieHazards(scene);
  hazards.vfx = skillFx;
  // gore: heads / limbs / dropped gear on heavy kills
  const gibs = new Gibs(scene, (x, z, sc) => spawnBloodDecal(x, z, sc));
  let lastKillHit: { crit: boolean; dir: THREE.Vector3; blast: boolean } | null = null;
  const goreKill = (z: ZombieVisual) => {
    const big = z.kind === 'boss' || z.kind === 'hooker' || typeOf(z)?.tier === 'boss';
    const hit = lastKillHit;
    lastKillHit = null;
    const dir = hit?.dir ?? new THREE.Vector3();
    // riot shields always fall
    const shield = z.root.userData.shield as THREE.Object3D | undefined;
    if (shield) {
      gibs.drop(shield, z.root.position, dir);
      delete z.root.userData.shield;
    }
    const chance = big ? 1 : hit?.blast ? 0.85 : hit?.crit ? 0.6 : 0.2;
    if (Math.random() > chance) return;
    const head = !big && Math.random() < (hit?.crit ? 0.75 : 0.45);
    if (head) z.root.userData.headless = true;
    const skin = z.kind === 'acid' ? 0x6a8a3a : z.kind === 'boss' || z.kind === 'tank' ? 0x7a4a3a : z.kind === 'volt' ? 0x5a6a80 : 0x6a705a;
    gibs.burst(z.root.position, dir, z.root.scale.x, skin, head, big ? 2 : hit?.blast ? 1.5 : 1);
  };
  // shootable explosives / barricades from the map
  const interact = new Interactables(scene, map.interact, colliders, {
    explode: (at, r, kind, local) => {
      skillFx.explosion(at.clone(), r * 0.75, kind === 'gas' ? 0xffd080 : 0xff7a30);
      spawnFlash(at.clone().setY(1), 0xffa050, r * 1.6);
      audio.playSlam(kind === 'gas');
      audio.playGunshot('shotgun', Math.max(-1, Math.min(1, (at.x - player.root.position.x) / 24)));
      shake = Math.max(shake, Math.max(0, 0.55 - player.root.position.distanceTo(at) * 0.02));
      postFx.flash(Math.max(0, 0.35 - player.root.position.distanceTo(at) * 0.01));
      hazards.fire(at.x, at.z, r * 0.45, 4, 3);
      // my own hero always reacts to a blast it stands in (whoever set it off)
      const pd = player.root.position.distanceTo(at);
      if (pd < 18) buzz(pd < 8 ? [60, 30, 30] : 25, 0);
      if (player.alive && pd < r) damageOperative(player, (kind === 'gas' ? 22 : 15) * (1 - pd / r), at);
      if (!local) return;
      zombieHash.query(at.x, at.z, r, zombieQuery);
      for (const o of [...zombieQuery]) {
        if (o.hp <= 0) continue;
        const d = Math.hypot(o.root.position.x - at.x, o.root.position.z - at.z);
        if (d > r) continue;
        const big = o.kind === 'boss' || o.kind === 'hooker' || typeOf(o)?.tier === 'boss';
        const amount = Math.max(18, o.maxHp * (big ? 0.07 : kind === 'gas' ? 0.8 : 0.6)) * (1 - (d / r) * 0.5);
        const kd = o.root.position.clone().sub(at).setY(0).normalize();
        damageZombie(o, amount, o.root.position.clone().setY(1.1), kd, { fromPlayer: true, forward: true, raw: true });
        if (!isGuest) o.root.position.addScaledVector(kd, big ? 0.3 : 1.4);
      }
    },
    splinter: (at) => {
      skillFx.debris(at.clone(), 16, 1.6);
      audio.playHit('melee');
    },
    announce: (i) => net?.send({ k: 'boom', i }),
  });
  const corpses: ZombieCorpse[] = [];
  let nowSec = performance.now() / 1000;
  const zombieCtx: ZombieCombatCtx = {
    scene,
    vfx: skillFx,
    squad,
    zombies,
    spits: acidSpits,
    hazards,
    fx,
    nowSec,
    damageOperative: (op, amount, from) => damageOperative(op, amount, from),
    damageZombie: (z, amount, from) => {
      const dir = z.root.position.clone().sub(from).setY(0).normalize();
      damageZombie(z, amount, z.root.position.clone().setY(1.2), dir, { fromPlayer: false });
    },
    spawnZombieAt: (kind, x, zz) => spawnZombie(kind, true, { x, z: zz, emerge: true }),
    move: (obj, dx, dz, r) => applyMoveWithCollision(obj, dx, dz, r),
    shake: (v) => {
      shake = Math.max(shake, v);
    },
    playSfx: (z, ev) => audio.playZombie(z.kind, ev),
    announce: (text) => {
      missionRuntime.banner = text;
      missionRuntime.bannerUntil = simTime + 3.5;
    },
  };

  // ---- per-player numbers for the MVP cards (mine + what team mates report) ----
  const myStats: PlayerRunStats = emptyRunStats(net?.playerId ?? 'me', net?.roster?.players.find((p) => p.playerId === net?.playerId)?.displayName || 'Sen', hero.name);
  const teamStats = new Map<string, PlayerRunStats>();
  let statsSendT = 0;
  // ---- game mode / objectives -------------------------------------------
  const runStats: RunStats = {
    map: mission.map,
    mode: mission.mode,
    difficulty: mission.difficulty,
    won: false,
    kills: 0,
    kindKills: {},
    level: 1,
    maxCombo: 0,
    evolutions: 0,
    skills: 0,
    timeSec: 0,
    downs: 0,
    rescued: 0,
    fuel: 0,
    coreHp: 100,
  };
  const recruitAt = (pos: THREE.Vector3) => {
    runStats.rescued += 1;
    if (squad.length >= MAX_SQUAD_SIZE) return;
    const used = new Set(squad.map((o) => o.root.userData.rosterId));
    const t = ALLY_TEMPLATES.find((a) => !used.has(a.id)) ?? ALLY_TEMPLATES[0]!;
    const ally = createOperative({
      color: t.accent,
      scale: t.scale,
      isPlayer: false,
      moveSpeed: t.speed,
      weaponIndex: t.weaponIndex,
      name: t.name,
      maxHp: t.hp,
      gender: t.gender,
      avatarUrl: t.avatarUrl,
      rosterId: t.id,
      classId: t.classId,
    });
    ally.root.userData.rosterId = t.id;
    ally.root.position.copy(pos);
    scene.add(ally.root);
    healthBars.push(ally.healthBar);
    squad.push(ally);
    fx.spawnHitRing(pos, 0x38bdf8);
    void attachVrmToOperative(ally, t.gender).then((avatar) => {
      if (!avatar) ally.proxy.visible = true;
    });
  };
  const modeRt = new ModeRuntime(mission, {
    hurtLocal: (amount) => {
      if (!player.alive || amount <= 0) return;
      player.hp = Math.max(0, player.hp - amount);
      player.healthBar.setRatio(player.hp / player.maxHp);
      if (player.hp <= 0) damageOperative(player, 1, player.root.position.clone());
    },
    healLocal: (amount) => {
      if (!player.alive) return;
      player.hp = Math.min(player.maxHp, player.hp + amount);
      player.healthBar.setRatio(player.hp / player.maxHp);
    },
    scene,
    map,
    player,
    squad,
    zombies,
    spawnZombieAt: (kind, x, zz) => spawnZombie(kind, true, { x, z: zz, emerge: false }) ?? null,
    recruitAt,
    warn: (pos, r, color, dur) => fx.spawnWarnRing(pos, r, color, dur),
    sfx: (kind) => {
      if (kind === 'pickup') audio.playLevelUp();
      else if (kind === 'alarm') audio.playAbility();
      else audio.playLevelUp();
    },
  });
  modeHooks.spawned = (z) => modeRt.onZombieSpawned(z);
  if (isGuest) modeRt.goRemote();
  if (Number.isFinite(modeRt.revivesLeft)) modeRt.revivesLeft += tree.revives;
  if (dmod.noRevives) modeRt.revivesLeft = 0;
  let runOver: RunOutcome | null = null;
  const snapshotRunStats = (): RunStats => {
    runStats.kills = kills;
    runStats.level = progress.level;
    runStats.maxCombo = Math.max(runStats.maxCombo, combo);
    runStats.evolutions = progress.runSkills.evolved.size;
    runStats.fusions = progress.runSkills.fusions?.size ?? 0;
    if (coopMirror && progress.runSkills.team) coopMirror.teamSkills(progress.runSkills.team);
    runStats.skills = progress.runSkills.skills.size;
    runStats.timeSec = simTime;
    runStats.coreHp = modeRt.coreHp;
    runStats.fuel = modeRt.fuelTaken;
    return { ...runStats, kindKills: { ...runStats.kindKills } };
  };

  const bloodMat = new THREE.MeshBasicMaterial({
    map: bloodTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffe29a,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const bulletGeo = new THREE.SphereGeometry(0.06, 6, 6);
  const bulletMatCache = new Map<number, THREE.MeshBasicMaterial>();
  const bulletMat = (color: number) => {
    let m = bulletMatCache.get(color);
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color });
      bulletMatCache.set(color, m);
    }
    return m;
  };

  const applyMoveWithCollision = (obj: THREE.Object3D, dx: number, dz: number, radius: number) => {
    let nx = THREE.MathUtils.clamp(obj.position.x + dx, -ARENA_BOUND, ARENA_BOUND);
    let nz = THREE.MathUtils.clamp(obj.position.z + dz, -ARENA_BOUND, ARENA_BOUND);
    const resolved = resolveCircleAabbs(nx, nz, radius, colliders);
    obj.position.x = resolved.x;
    obj.position.z = resolved.z;
  };

  const bloodDecalGeo = new THREE.CircleGeometry(1, 12);
  const spawnBloodDecal = (x: number, z: number, size = 1) => {
    const mesh = new THREE.Mesh(bloodDecalGeo, bloodMat.clone());
    mesh.scale.setScalar((0.3 + Math.random() * 0.5) * size);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI;
    mesh.position.set(x, 0.035, z);
    scene.add(mesh);
    bloodDecals.push({ mesh, life: 10 + Math.random() * 5 });
    if (bloodDecals.length > 36) {
      const old = bloodDecals.shift();
      if (old) {
        scene.remove(old.mesh);
        (old.mesh.material as THREE.Material).dispose();
      }
    }
  };

  // pickup feed shown in the HUD so every drop explains itself
  const pickupLog: { name: string; desc: string; at: number }[] = [];
  let sampleHintShown = false;
  const notePickup = (name: string, desc: string) => {
    const now = performance.now();
    const same = pickupLog.find((p) => p.name === name && now - p.at < 3500);
    if (same) same.at = now;
    else pickupLog.push({ name, desc, at: now });
    while (pickupLog.length > 4) pickupLog.shift();
  };
  /** Uncollected samples / items vanish after this long (piles of them cost frame rate late in a run). */
  const GROUND_LOOT_LIFE = 30;
  /** last seconds on the ground: blink so the player sees it is about to go */
  const LOOT_BLINK = 4;
  /** Each sample model is up to ~11 meshes (draw calls); cap how many lie around. */
  const MAX_GEMS = 60;
  const spawnGem = (x: number, z: number, value: number) => {
    if (gems.length >= MAX_GEMS) {
      // merge the XP into the nearest sample on the ground instead of adding another model
      let best = gems[0]!;
      let bd = Infinity;
      for (const g of gems) {
        const dx = g.mesh.position.x - x;
        const dz = g.mesh.position.z - z;
        const d = dx * dx + dz * dz;
        if (d < bd) {
          bd = d;
          best = g;
        }
      }
      best.xp += value;
      best.life = Math.max(best.life, 10);
      best.mesh.visible = true;
      return;
    }
    const mesh = buildSampleModel(value);
    mesh.position.set(x + (Math.random() - 0.5) * 0.4, 0.3, z + (Math.random() - 0.5) * 0.4);
    mesh.rotation.y = Math.random() * Math.PI * 2;
    scene.add(mesh);
    gems.push({ mesh, life: GROUND_LOOT_LIFE, xp: value });
  };

  const flashGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const flashMatPool: THREE.MeshBasicMaterial[] = [];
  const spawnFlash = (origin: THREE.Vector3, color = 0xffe29a, scale = 1) => {
    const m = flashMatPool.pop() ?? flashMat.clone();
    m.opacity = 1;
    m.color.setHex(color);
    const mesh = new THREE.Mesh(flashGeo, m);
    mesh.scale.setScalar(Math.max(0.2, scale));
    mesh.userData.base = Math.max(0.2, scale);
    mesh.position.copy(origin);
    scene.add(mesh);
    flashes.push({ mesh, life: 0.07 });
  };

  /** Dragon's Breath: burning pellets fanning out of the muzzle, ember trail and a lick of smoke. */
  const spawnFlameCone = (origin: THREE.Vector3, dir: THREE.Vector3, range: number, spread: number) => {
    const fx3 = dir.x;
    const fz3 = dir.z;
    const reach = Math.min(range, 12);
    const n = 26;
    for (let i = 0; i < n; i++) {
      const yaw = (Math.random() - 0.5) * spread * 2.2;
      const c = Math.cos(yaw);
      const sn = Math.sin(yaw);
      const dx = fx3 * c - fz3 * sn;
      const dz = fx3 * sn + fz3 * c;
      const sp = reach * (0.5 + Math.random() * 2.6);
      const life = 0.18 + Math.random() * 0.22;
      skillFx.emit('fire', origin.x + dx * 0.15, origin.y + (Math.random() - 0.5) * 0.08, origin.z + dz * 0.15, {
        vx: dx * sp,
        vz: dz * sp,
        vy: 0.4 + Math.random() * 1.4,
        life,
        s0: 0.18,
        s1: 0.55 + Math.random() * 0.6,
        color: i % 3 === 0 ? 0xffe0a0 : i % 3 === 1 ? 0xff7a1f : 0xff4a12,
        drag: 2.4,
        a: 0.95,
      });
    }
    for (let i = 0; i < 6; i++) {
      skillFx.emit('spark', origin.x, origin.y, origin.z, {
        vx: (fx3 + (Math.random() - 0.5) * spread * 2) * reach * 2.4,
        vz: (fz3 + (Math.random() - 0.5) * spread * 2) * reach * 2.4,
        vy: 0.5 + Math.random() * 1.5,
        life: 0.35 + Math.random() * 0.25,
        s0: 0.06,
        s1: 0.03,
        color: 0xffc060,
      });
    }
    skillFx.emit('smoke', origin.x + fx3 * 0.6, origin.y + 0.1, origin.z + fz3 * 0.6, {
      vx: fx3 * 1.2,
      vz: fz3 * 1.2,
      vy: 0.6,
      life: 0.8,
      s0: 0.3,
      s1: 1.1,
      color: 0x3a3330,
      a: 0.45,
    });
  };

  const refreshPlayerMaxHp = () => {
    const ratio = player.hp / Math.max(1, player.maxHp);
    const base = 130;
    player.maxHp = Math.round(base * runtimeMods().maxHpMult * dmod.pHp);
    player.hp = Math.min(player.maxHp, Math.max(1, player.maxHp * ratio));
    player.healthBar.setRatio(player.hp / player.maxHp);
  };

  const runtimeMods = () => {
    const mods = { ...progress.mods };
    applySkillPassiveMods(skills, mods);
    return mods;
  };

  const gainXp = (amount: number) => {
    const rm = runtimeMods();
    const before = progress.totalXp;
    const levels = gainProgressXp(
      progress,
      amount * (rm.xpMult / Math.max(0.001, progress.mods.xpMult)),
    );
    // every collected point also feeds the persistent operatives (saved continuously)
    const got = progress.totalXp - before;
    for (const op of squad) {
      const id = op.rosterId ?? (op.root.userData.rosterId as typeof hero.id | undefined);
      if (!id) continue;
      xpLedger.add(id, op.isPlayer ? got : got * ALLY_XP_SHARE);
    }
    if (levels > 0) {
      audio.playLevelUp();
      grantSkillPoint(skills, levels);
      refreshPlayerMaxHp();
      syncWeaponSlots(true);
      for (const op of squad) {
        if (!op.alive) continue;
        op.hp = Math.min(op.maxHp, op.hp + op.maxHp * (0.15 + tree.levelHeal));
        op.healthBar.setRatio(op.hp / op.maxHp);
      }
      shake = Math.max(shake, 0.35);
      // Don't auto-open skill tree on level-up — upgrade cards first (avoids “frozen” feel)
    }
  };

  const getCombatStats = (weaponId: WeaponId) => {
    const mods = runtimeMods();
    const mastery = progress.masteries.find((m) => m.weaponId === weaponId);
    let damageMult = mods.damageMult * (1 + (mastery?.damage ?? 0));
    let fireRateMult = mods.fireRateMult * (1 + (mastery?.fireRate ?? 0));
    if (progress.overdriveUntil > simTime) {
      fireRateMult *= 1 + getActiveClass(progress).ability.power * progress.abilityPowerMult;
    }
    if (isRaging(skills, simTime)) {
      damageMult *= 1 + skills.ragePower;
      fireRateMult *= 1 + skills.ragePower * 0.45;
    }
    return { damageMult, fireRateMult, critChance: mods.critChance + (mastery?.crit ?? 0), mods };
  };

  // ---- game feel: hit-stop, slow motion, streak sounds (time warps are solo only) ----
  const feel = { slowUntil: 0, slowScale: 1, stopUntil: 0 };
  const recentKills: number[] = [];
  const warp = (scale: number, wallSec: number) => {
    if (netPlay) return;
    const now = performance.now() / 1000;
    if (scale < feel.slowScale || feel.slowUntil < now) feel.slowScale = scale;
    feel.slowUntil = Math.max(feel.slowUntil, now + wallSec);
  };
  const feelScale = (): number => {
    const now = performance.now() / 1000;
    if (feel.stopUntil > now) return 0.04;
    if (feel.slowUntil > now) {
      // ease back to full speed over the last third
      const left = feel.slowUntil - now;
      return left < 0.15 ? feel.slowScale + (1 - feel.slowScale) * (1 - left / 0.15) : feel.slowScale;
    }
    return 1;
  };
  const killFeel = (z: ZombieVisual) => {
    const now = performance.now() / 1000;
    recentKills.push(now);
    while (recentKills.length && now - recentKills[0]! > 0.45) recentKills.shift();
    audio.playStreak(combo);
    const tier = typeOf(z)?.tier;
    if (z.kind === 'boss' || z.kind === 'hooker' || tier === 'boss') {
      buzz([80, 40, 120], 0);
      warp(0.22, 1.1);
      audio.playSlam(true);
      shake = Math.max(shake, 0.8);
      postFx.flash(0.9);
    } else if (tier === 'elite' || z.kind === 'tank') {
      buzz(35);
      if (!netPlay) feel.stopUntil = Math.max(feel.stopUntil, now + 0.07);
      audio.playSlam(false);
      postFx.flash(0.25);
    } else if (recentKills.length >= 6) {
      recentKills.length = 0;
      warp(0.45, 0.4);
      postFx.flash(0.2);
    }
  };
  const killZombie = (z: ZombieVisual, replica = false) => {
    const pos = z.root.position;
    if (replica) {
      // guest: the host already resolved this death — only the visuals remain
      fx.spawnBloodBurst(pos, deathBurstScale(z.kind));
      spawnBloodDecal(pos.x, pos.z, deathDecalScale(z.kind));
      audio.playZombie(z.kind, 'death');
      goreKill(z);
      const bi = healthBars.indexOf(z.healthBar);
      if (bi >= 0) healthBars.splice(bi, 1);
      z.healthBar.dispose();
      if (!spawnZombieCorpse(z, scene, corpses)) disposeZombieVrm(z);
      scene.remove(z.root);
      const zi = zombies.indexOf(z);
      if (zi >= 0) zombies.splice(zi, 1);
      return;
    }
    // co-op: team mates get their own samples and drops where this one fell
    if (isHost && netLootOut.length < 400) netLootOut.push(Math.round(pos.x * 10) / 10, Math.round(pos.z * 10) / 10, z.xpValue, z.kind);
    fx.spawnBloodBurst(pos, deathBurstScale(z.kind));
    fx.spawnHitRing(
      pos,
      z.kind === 'acid'
        ? 0x84cc16
        : z.kind === 'screamer'
          ? 0xd946ef
          : z.kind === 'runner'
            ? 0x0e7490
            : z.kind === 'tank'
              ? 0xb45309
              : 0x8b1018,
    );
    spawnBloodDecal(pos.x, pos.z, deathDecalScale(z.kind));
    spawnGem(pos.x, pos.z, z.xpValue);
    const drop = rollItemDrop(z.kind);
    if (drop) {
      const item = createWorldItem(drop, pos.clone());
      scene.add(item.mesh);
      worldItems.push(item);
    }
    audio.playZombie(z.kind, 'death');
    audio.playKill();
    kills += 1;
    runStats.kindKills[z.kind] = (runStats.kindKills[z.kind] ?? 0) + 1;
    modeRt.onZombieKilled(z);
    combo += 1;
    comboTimer = 2.5;
    pendingMissionKill = true;
    if (z.kind === 'boss' || z.kind === 'tank') shake = Math.max(shake, z.kind === 'boss' ? 0.55 : 0.35);
    const barIdx = healthBars.indexOf(z.healthBar);
    if (barIdx >= 0) healthBars.splice(barIdx, 1);
    z.healthBar.dispose();
    if (z.kind === 'bloater') bloaterExplode(z, zombieCtx, 0.8);
    z.root.getObjectByName('bossAura')?.removeFromParent();
    zombieDeathEffects(z, zombieCtx);
    zombieTraitDeath(z, zombieCtx);
    if (typeOf(z)?.tier === 'boss') shake = Math.max(shake, 0.7);
    killFeel(z);
    goreKill(z);
    z.hurtFlash = 0.001;
    updateZombieHurtFlash(z, 1);
    if (!spawnZombieCorpse(z, scene, corpses)) disposeZombieVrm(z);
    if (z.roleMarker) {
      z.roleMarker.geometry.dispose();
      (z.roleMarker.material as THREE.Material).dispose();
      z.roleMarker = null;
    }
    scene.remove(z.root);
    const idx = zombies.indexOf(z);
    if (idx >= 0) zombies.splice(idx, 1);
  };

  const damageZombie = (
    z: ZombieVisual,
    rawDamage: number,
    hitPos: THREE.Vector3,
    knockDir: THREE.Vector3,
    opts?: {
      weaponId?: WeaponId;
      fromPlayer?: boolean;
      /** guest: ability damage, reported to the host */ forward?: boolean;
      /** the number is final: no stat multipliers, no crit roll */ raw?: boolean;
      /** only draw the hit (a shot fired here on behalf of a player who decides their own hits) */ cosmetic?: boolean;
      /** from a guest that already applied armour / shields it could see: only host-side protection is left */ mitigated?: boolean;
    },
  ) => {
    if (isGuest || opts?.cosmetic) {
      // The host owns zombie health. My own hits are decided here, shown at once and reported to
      // the host (old hosts re-simulate gun shots themselves, so only ability damage is sent to those).
      const mine = isGuest && (opts?.forward || (guestOwnsHits() && opts?.fromPlayer !== false));
      if (!mine) {
        flashZombieHurt(z);
        fx.spawnBloodBurst(hitPos, 0.85);
        fx.spawnHitRing(hitPos, 0xb91c1c, 0.12);
        if (isGuest) audio.playHit('flesh');
        return;
      }
      const weaponId = opts?.weaponId ?? player.weapon.id;
      const stats = getCombatStats(weaponId);
      const hb = heroBuffs(player);
      const crit = !opts?.raw && Math.random() < stats.critChance + hb.crit;
      let final = opts?.raw ? rawDamage : rawDamage * stats.damageMult * hb.damage * (crit ? 2.1 : 1) * (1 + Math.min(2, combo) * 0.04) * dmod.pDmg;
      if (guestOwnsHits()) {
        // armour I can see from here; the host only adds what it alone knows (aegis, phasing)
        if (z.kind === 'riot' && z.root.userData.shield && knockDir.lengthSq() > 0.01) {
          const fy = z.root.rotation.y;
          if (knockDir.x * Math.sin(fy) + knockDir.z * Math.cos(fy) < -0.3) {
            final *= 0.2;
            skillFx.sparks(hitPos, 4, 0xfff0c0, 3);
          }
        }
        final *= traitDamageMul(z, zombieCtx.nowSec, knockDir, 'static');
      }
      if (final > 0 && z.hp > 0) {
        myStats.dmg += Math.min(final, z.hp);
        if (final >= z.hp) {
          myStats.kills += 1;
          if (z.kind === 'boss' || z.kind === 'hooker') myStats.bossKills += 1;
        }
      }
      const id = z.root.userData.netId as number | undefined;
      if (id && final > 0) {
        netHitOut.set(id, (netHitOut.get(id) ?? 0) + final);
        predictHit(z, id, final);
      }
      flashZombieHurt(z);
      fx.spawnBloodBurst(hitPos, crit ? 1.6 : 0.85);
      fx.spawnDamageNumber(hitPos, final, { crit, style: crit ? 'crit' : 'enemy' });
      fx.spawnHitRing(hitPos, crit ? 0xffef5a : 0xb91c1c, 0.12);
      audio.playHit(opts?.weaponId && ['knife', 'bat', 'axe'].includes(opts.weaponId) ? 'melee' : crit ? 'crit' : 'flesh');
      if (crit) shake = Math.max(shake, 0.22);
      if (guestOwnsHits()) {
        const ls = stats.mods.lifesteal + dmod.lifesteal;
        if (ls > 0 && player.alive) {
          player.hp = Math.min(player.maxHp, player.hp + final * ls);
          player.healthBar.setRatio(player.hp / player.maxHp);
        }
        const evo = progress.evolutions.get(weaponId);
        const rolled = rollStatusOnHit(
          {
            burn: stats.mods.burnChance + (evo?.status === 'burn' ? evo.statusChance : 0),
            toxin: stats.mods.toxinChance + (evo?.status === 'toxin' ? evo.statusChance : 0),
            chill: stats.mods.chillChance + (evo?.status === 'chill' ? evo.statusChance : 0),
          },
          Math.max(0.8, final * 0.35) * stats.mods.statusPower,
        );
        if (rolled) {
          weaponStatus(z, rolled.id, rolled.power, player);
          fx.spawnHitRing(hitPos, statusTint(rolled.id), 0.2);
        }
      }
      return;
    }
    const weaponId = opts?.weaponId ?? player.weapon.id;
    const fromPlayer = opts?.fromPlayer ?? true;
    const stats = getCombatStats(weaponId);
    const hb = fromPlayer ? heroBuffs(player) : NO_BUFF;
    const crit = !opts?.raw && Math.random() < stats.critChance + hb.crit;
    let dmg = opts?.raw ? rawDamage : rawDamage * stats.damageMult * hb.damage * (crit ? 2.1 : 1) * (1 + Math.min(2, combo) * 0.04) * (fromPlayer ? dmod.pDmg : 1);
    // riot shield: hits from the front are mostly stopped
    if (!opts?.mitigated && z.kind === 'riot' && z.root.userData.shield && knockDir.lengthSq() > 0.01) {
      const fy = z.root.rotation.y;
      const facing = knockDir.x * Math.sin(fy) + knockDir.z * Math.cos(fy);
      if (facing < -0.3) {
        dmg *= 0.2;
        skillFx.sparks(hitPos, 4, 0xfff0c0, 3);
      }
    }
    // type traits: armour plating, phasing
    const tm = traitDamageMul(z, zombieCtx.nowSec, knockDir, opts?.mitigated ? 'dynamic' : 'all');
    if (tm < 1) {
      dmg *= tm;
      if (Math.random() < 0.3) skillFx.sparks(hitPos, 3, tm === 0 ? 0xe8e8ff : 0xfff0c0, 3);
    }
    const hpBefore = z.hp;
    z.hp -= dmg;
    if (fromPlayer && hpBefore > 0) {
      myStats.dmg += Math.min(dmg, hpBefore);
      if (z.hp <= 0) {
        myStats.kills += 1;
        if (z.kind === 'boss' || z.kind === 'hooker') myStats.bossKills += 1;
      }
    }
    z.healthBar.setRatio(z.hp / z.maxHp);
    z.healthBar.setVisible(true);
    flashZombieHurt(z);
    fx.spawnBloodBurst(hitPos, crit ? 1.6 : 0.85);
    fx.spawnDamageNumber(hitPos, dmg, { crit, style: crit ? 'crit' : 'enemy' });
    fx.spawnHitRing(hitPos, crit ? 0xffef5a : 0xb91c1c, 0.12);
    spawnBloodDecal(z.root.position.x, z.root.position.z, crit ? 1.3 : 0.7);
    z.root.position.add(knockDir.clone().multiplyScalar(crit ? 0.55 : 0.3));
    const hitKind =
      opts?.weaponId && ['knife', 'bat', 'axe'].includes(opts.weaponId)
        ? 'melee'
        : crit
          ? 'crit'
          : 'flesh';
    audio.playHit(hitKind);
    audio.playZombie(z.kind, 'hurt', Math.max(-1, Math.min(1, (z.root.position.x - player.root.position.x) / 24)));
    if (crit) shake = Math.max(shake, 0.22);

    const ls = stats.mods.lifesteal + dmod.lifesteal;
    if (fromPlayer && ls > 0 && player.alive) {
      player.hp = Math.min(player.maxHp, player.hp + dmg * ls);
      player.healthBar.setRatio(player.hp / player.maxHp);
    }

    if (fromPlayer && z.hp > 0) {
      const evo = progress.evolutions.get(weaponId);
      const chances = {
        burn: stats.mods.burnChance + (evo?.status === 'burn' ? evo.statusChance : 0),
        toxin: stats.mods.toxinChance + (evo?.status === 'toxin' ? evo.statusChance : 0),
        chill: stats.mods.chillChance + (evo?.status === 'chill' ? evo.statusChance : 0),
      };
      const rolled = rollStatusOnHit(chances, Math.max(0.8, dmg * 0.35) * stats.mods.statusPower);
      if (rolled) {
        applyStatus(z, rolled.id, rolled.power);
        fx.spawnHitRing(hitPos, statusTint(rolled.id), 0.2);
      }
    }

    if (z.hp <= 0) {
      lastKillHit = { crit, dir: knockDir.clone(), blast: !!opts?.raw };
      killZombie(z);
    }
  };

  const damageOperative = (op: OperativeVisual, amount: number, from: THREE.Vector3, dot = false): boolean => {
    const remoteId = op.root.userData.netPlayer as string | undefined;
    if (remoteId) {
      // another player's hero: its owner applies the damage (armor, shields, death)
      if (isHost && op.alive) {
        const acc = netDmgOut.get(remoteId);
        if (acc) acc.amount += amount;
        else netDmgOut.set(remoteId, { amount, fx: from.x, fz: from.z });
      }
      return isHost && op.alive;
    }
    if (!op.alive || (op.invuln > 0 && !dot)) return false;
    if (DEV_GOD && op.isPlayer) amount *= 0.02;
    const armor = op.isPlayer ? runtimeMods().armorFlat : 0;
    let reduced = Math.max(1, amount * (1 - Math.min(0.55, armor / 120)) * (1 - heroBuffs(op).armor));
    if (op.isPlayer && skills.shield > 0) {
      const absorbed = Math.min(skills.shield, reduced);
      skills.shield -= absorbed;
      reduced -= absorbed;
      fx.spawnHitRing(op.root.position, 0x38bdf8);
      if (reduced <= 0) {
        op.invuln = 0.25;
        return true;
      }
    }
    op.hp -= reduced;
    if (op.isPlayer) {
      myStats.taken += reduced;
      buzz(reduced > 20 ? [40, 30, 40] : 30, 140);
    }
    if (dot) {
      op.healthBar.setRatio(Math.max(0, op.hp) / Math.max(1, op.maxHp));
      op.healthBar.setVisible(true);
      fx.spawnDamageNumber(op.root.position, reduced, { style: 'player' });
      if (op.hp <= 0) {
        op.hp = 0;
        op.alive = false;
        setOperativeDead(op, true);
        op.healthBar.setVisible(false);
      }
      return true;
    }
    op.invuln = 0.7;
    bumpOperativeAnim(op, 'hit');
    const maxHp = Math.max(1, op.maxHp);
    op.healthBar.setRatio(Math.max(0, op.hp) / maxHp);
    op.healthBar.setVisible(true);
    fx.spawnHitRing(op.root.position, 0xff6644);
    fx.spawnDamageNumber(op.root.position, reduced, { style: 'player' });
    if (op.isPlayer) shake = Math.max(shake, Math.min(0.42, 0.12 + reduced * 0.012));

    // Knock away from attacker; if overlapping, use a fixed escape vector
    let kx = op.root.position.x - from.x;
    let kz = op.root.position.z - from.z;
    let kLenSq = kx * kx + kz * kz;
    if (kLenSq < 0.01) {
      kx = Math.cos(op.root.rotation.y + Math.PI);
      kz = Math.sin(op.root.rotation.y + Math.PI);
      kLenSq = 1;
    }
    const inv = 1.15 / Math.sqrt(kLenSq);
    applyMoveWithCollision(op.root, kx * inv, kz * inv, PLAYER_RADIUS);
    sanitizeObject3D(op.root);

    if (op.isPlayer) {
      audio.playPlayerHurt();
      shake = Math.max(shake, 0.35);
      combo = 0;
    }
    if (op.hp <= 0) {
      op.hp = 0;
      op.alive = false;
      setOperativeDead(op, true);
      breakGrab(op);
      if (op.isPlayer) runStats.downs += 1;
      op.healthBar.setVisible(false);
    }
    return true;
  };

  const useInventoryItem = (id: ItemId) => {
    if (!consumeItem(inventory, id, 1)) return;
    if (id === 'medkit') {
      player.hp = Math.min(player.maxHp, player.hp + 35);
      player.healthBar.setRatio(player.hp / player.maxHp);
    } else if (id === 'shield_cell') {
      skills.shield = Math.min(skills.shieldMax + 40, skills.shield + 40);
      skills.shieldMax = Math.max(skills.shieldMax, skills.shield);
    } else if (id === 'rage_stim') {
      skills.rageUntil = simTime + skills.rageDuration;
    } else if (id === 'magnet_chip') {
      skills.magnetBoostUntil = simTime + 30;
    } else if (id === 'xp_battery') {
      gainXp(25);
    } else if (id === 'armor_plate') {
      progress.mods.armorFlat += 8;
    }
    audio.playGem();
  };

  /* ───────────── elemental reactions (status combos) ───────────── */
  const reactionSeen = new Set<ReactionId>();
  const reactionMult = () => 1 + (tree.comboPower ?? 0) + (progress.mods.statusPower - 1) * 0.5;
  setReactionHandler((z, r, power) => {
    if (z.hp <= 0) return;
    runStats.reactions = (runStats.reactions ?? 0) + 1;
    runStats.reactionKinds = { ...(runStats.reactionKinds ?? {}), [r.id]: ((runStats.reactionKinds ?? {})[r.id] ?? 0) + 1 };
    if (!reactionSeen.has(r.id)) {
      reactionSeen.add(r.id);
      notePickup(`KOMBO: ${r.name}`, r.desc);
    }
    const at = z.root.position.clone().setY(1.1);
    const mult = reactionMult();
    const hurt = (o: ZombieVisual, base: number, share: number) => {
      // guests only draw it: the host resolves reactions on the real zombies
      if (isGuest || o.hp <= 0) return;
      const ob = o.kind === 'boss' || o.maxHp > 2500;
      damageZombie(o, Math.max(base, o.maxHp * (ob ? 0.025 : 0.12) * share) * mult, o.root.position.clone().setY(1.1), new THREE.Vector3(), { fromPlayer: true, raw: true });
    };
    switch (r.id) {
      case 'thermal': {
        skillFx.flashLight(at, 0xfff0d8, 30, 0.18);
        skillFx.sparks(at, 22, 0xffe2c0, 9);
        skillFx.emit('flash', at.x, at.y, at.z, { life: 0.12, s0: 1.2, s1: 2.6, color: 0xfff4e0, spin: 0, a: 0.95 });
        for (let i = 0; i < 6; i++) skillFx.emit('smoke', at.x, at.y, at.z, { vx: (Math.random() - 0.5) * 3, vz: (Math.random() - 0.5) * 3, vy: 1.5, life: 0.9, s0: 0.4, s1: 1.4, color: 0xd8e8f0, a: 0.5 });
        hurt(z, power * 34, 1);
        break;
      }
      case 'toxicBlast': {
        const rad = 3.6 * progress.mods.aoeRadiusMult;
        skillFx.explosion(at.clone().setY(0.6), rad * 0.55, 0x9cff3a);
        fx.spawnHitRing(z.root.position.clone(), 0xb6ff3a, 0.2);
        shake = Math.max(shake, 0.12);
        zombieHash.query(z.root.position.x, z.root.position.z, rad, zombieQuery);
        const near = zombieQuery.slice();
        for (const o of near) {
          if (o.hp <= 0) continue;
          hurt(o, power * (o === z ? 22 : 14), o === z ? 0.7 : 0.4);
          if (o !== z && !isGuest) applyStatus(o, 'toxin', power * 0.8);
        }
        break;
      }
      case 'cryoToxin': {
        freezeZombie(z, 2.4);
        z.attackCooldown = Math.max(z.attackCooldown, 2.4);
        skillFx.emit('flash', at.x, at.y, at.z, { life: 0.2, s0: 1, s1: 2.2, color: 0xc8f4ff, spin: 0, a: 0.8 });
        skillFx.dustRing(z.root.position, 4, 0x9fd8f0);
        hurt(z, power * 12, 0.35);
        zombieHash.query(z.root.position.x, z.root.position.z, 4.2, zombieQuery);
        const near = zombieQuery.slice();
        for (const o of near) {
          if (o === z || o.hp <= 0 || isGuest) continue;
          applyStatus(o, 'chill', power * 0.8);
        }
        break;
      }
    }
  });

  const pickupWorldItem = (item: WorldItem) => {
    const def = ITEM_DEFS[item.defId];
    if (def.autoUse) {
      if (item.defId === 'xp_battery') gainXp(25);
    } else {
      addItem(inventory, item.defId, 1);
    }
    scene.remove(item.mesh);
    notePickup(def.name, def.description);
    audio.playGem();
  };

  const input = createInput(window);
  const heroSkillsEl = typeof document !== 'undefined' ? document.getElementById('heroSkills') : null;
  const unmountTouch = wantsTouchControls() && heroSkillsEl ? mountTouchControls(input.touch, heroSkillsEl) : null;
  /** touch play: last stick direction, so abilities aim ahead when nothing is near */
  const lastMoveDir = new THREE.Vector3(0, 0, -1);
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const mouseAim = new THREE.Vector3(0, 0, -4);
  const tmp = new THREE.Vector3();
  const muzzleWorld = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const hitPos = new THREE.Vector3();
  const prevKeys: Record<string, boolean> = {};

  const rebuildZombieHash = () => {
    zombieHash.clear();
    for (const z of zombies) {
      if (z.hp <= 0) continue;
      zombieHash.insert(z.root.position.x, z.root.position.z, z);
    }
  };

  const findNearestZombie = (from: THREE.Vector3, range: number): ZombieVisual | null => {
    let best: ZombieVisual | null = null;
    let bestD = range;
    const rangeSq = range * range;
    zombieHash.query(from.x, from.z, range, zombieQuery);
    for (let i = 0; i < zombieQuery.length; i++) {
      const z = zombieQuery[i]!;
      if (z.hp <= 0) continue;
      const dx = z.root.position.x - from.x;
      const dz = z.root.position.z - from.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD * bestD && d2 <= rangeSq) {
        const d = Math.sqrt(d2);
        bestD = d;
        best = z;
      }
    }
    return best;
  };

  const equipSlot = (i: number) => {
    if (i < 0 || i >= unlockedSlots || !player.alive) return;
    if (i === activeSlot && weaponVariantId(player.weapon) === weaponSlots[i]) return;
    activeSlot = i;
    const def = weaponByVariant(weaponSlots[i]!);
    setOperativeWeapon(player, weaponIndexOfVariant(weaponSlots[i]!));
    setActiveClassForWeapon(progress, def.id);
    audio.playWeaponSwitch();
  };
  const cycleSlot = (delta: number) => {
    if (unlockedSlots < 2) return;
    equipSlot((activeSlot + delta + unlockedSlots) % unlockedSlots);
  };

  // ---- weapon impact effects (per-variant fx) ----
  const beams: Array<{ line: THREE.Line; life: number }> = [];
  const beamMats = new Map<number, THREE.LineBasicMaterial>();
  const spawnBeam = (from: THREE.Vector3, to: THREE.Vector3, color: number) => {
    let m = beamMats.get(color);
    if (!m) {
      m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1, toneMapped: false, blending: THREE.AdditiveBlending });
      beamMats.set(color, m);
    }
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const p = from.clone().lerp(to, i / 6);
      if (i > 0 && i < 6) p.add(new THREE.Vector3((Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.45));
      pts.push(p);
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m);
    scene.add(line);
    beams.push({ line, life: 0.12 });
  };
  const bulletImpact = (b: Bullet, at: THREE.Vector3, z: ZombieVisual | null, dir: THREE.Vector3) => {
    const f = b.fx;
    if (!f) return;
    const cosmetic = ownsHits(b.owner);
    const opts = { weaponId: b.owner.weapon.id, fromPlayer: b.owner.isPlayer, cosmetic };
    const chance = f.statusChance ?? 0.25;
    // only zombies simulated here get pushed around (not replicas, not another player's hits)
    const push = !isGuest && !cosmetic;
    switch (f.impact) {
      case 'explosive': {
        const r = (f.aoe ?? 2.5) * progress.mods.aoeRadiusMult;
        fx.spawnHitRing(at.clone().setY(0.2), 0xffa040, 0.2);
        fx.spawnWarnRing(at, r, 0xff8a2a, 0.12);
        fx.spawnBloodBurst(at.clone().setY(0.8), 1.6, 0xffa040);
        spawnFlash(at.clone().setY(0.8), 0xffb060, r * 1.2);
        audio.playGunshot('shotgun', 0);
        shake = Math.max(shake, 0.18 + r * 0.03);
        if (!cosmetic) interact.blast(at, r, simTime);
        zombieHash.query(at.x, at.z, r, zombieQuery);
        for (let i = 0; i < zombieQuery.length; i++) {
          const o = zombieQuery[i]!;
          if (o.hp <= 0 || o === z) continue;
          const d = Math.hypot(o.root.position.x - at.x, o.root.position.z - at.z);
          if (d > r) continue;
          const kd = o.root.position.clone().sub(at).setY(0).normalize();
          damageZombie(o, b.damage * 0.75 * (1 - (d / r) * 0.5), o.root.position.clone().setY(1.1), kd, opts);
          if (push) o.root.position.addScaledVector(kd, 0.6);
        }
        break;
      }
      case 'incendiary':
        if (z && Math.random() < chance) weaponStatus(z, 'burn', 1.6 * progress.mods.statusPower, b.owner);
        if (f.aoe) {
          fx.spawnHitRing(at, 0xff5a1f, 0.15);
          zombieHash.query(at.x, at.z, f.aoe, zombieQuery);
          for (let i = 0; i < zombieQuery.length; i++) if (zombieQuery[i]!.hp > 0) weaponStatus(zombieQuery[i]!, 'burn', 1.4, b.owner);
        }
        fx.spawnBloodBurst(at, 0.5, 0xff7a2a);
        break;
      case 'cryo':
        if (z && Math.random() < chance) weaponStatus(z, 'chill', 1.8 * progress.mods.statusPower, b.owner);
        fx.spawnBloodBurst(at, 0.45, 0x9be7ff);
        break;
      case 'toxic':
        if (z && Math.random() < chance) weaponStatus(z, 'toxin', 1.6 * progress.mods.statusPower, b.owner);
        fx.spawnBloodBurst(at, 0.45, 0x9cff2e);
        break;
      case 'shock': {
        if (!z) break;
        let cur = z;
        const hit = new Set<ZombieVisual>([z]);
        for (let k = 0; k < (f.chain ?? 2); k++) {
          let best: ZombieVisual | null = null;
          let bestD = 6;
          zombieHash.query(cur.root.position.x, cur.root.position.z, 6, zombieQuery);
          for (let i = 0; i < zombieQuery.length; i++) {
            const o = zombieQuery[i]!;
            if (o.hp <= 0 || hit.has(o)) continue;
            const d = o.root.position.distanceTo(cur.root.position);
            if (d < bestD) {
              bestD = d;
              best = o;
            }
          }
          if (!best) break;
          hit.add(best);
          const a = cur.root.position.clone().setY(1.2);
          const c = best.root.position.clone().setY(1.2);
          spawnBeam(a, c, 0x8fdcff);
          damageZombie(best, b.damage * 0.6, c, c.clone().sub(a).setY(0).normalize(), opts);
          weaponStatus(best, 'chill', 0.8, b.owner);
          cur = best;
        }
        fx.spawnHitRing(at, 0x8fdcff, 0.2);
        break;
      }
      case 'heavy':
        if (z) {
          if (push) z.root.position.addScaledVector(dir.clone().setY(0), 0.25);
          fx.spawnBloodBurst(at, 1.25);
        }
        break;
      default:
        break;
    }
  };

  const fireFrom = (op: OperativeVisual) => {
    if (!op.alive || op.reloading) return;
    const weapon = op.weapon;

    // Character facing is the authority for aim (gun local +Z is aligned to this)
    tmp.set(0, 0, 1).applyQuaternion(op.root.quaternion);
    tmp.y = 0;
    if (tmp.lengthSq() < 1e-6) tmp.set(0, 0, 1);
    tmp.normalize();
    const forward = tmp.clone();

    const pan = Math.max(-1, Math.min(1, (op.root.position.x - player.root.position.x) / 24));

    if (weapon.melee) {
      op.meleeSwing = 0.01;
      op.recoil = weapon.recoil;
      bumpOperativeAnim(op, 'shot');
      alignGunToAim(op, op.recoil);
      op.gun.updateWorldMatrix(true, true);
      op.muzzlePoint.getWorldPosition(muzzleWorld);
      audio.playGunshot('melee', pan);
      const style = meleeStyleOf(weaponVariantId(weapon));
      fx.spawnSlash(op.root.position, forward, style, weapon.range, weapon.meleeArc ?? 1, weapon.tracerColor);
      if (style === 'chop') fx.spawnHitRing(op.root.position.clone().addScaledVector(forward, weapon.range * 0.8), weapon.tracerColor);
      if (op.isPlayer) shake = Math.max(shake, MELEE_STYLES[style].shake);

      const arc = weapon.meleeArc ?? 1;
      const range = weapon.range;
      const stats = getCombatStats(weapon.id);
      const dmg =
        weapon.damage * (op.isPlayer ? stats.damageMult : 0.85) * (op.isPlayer ? 1 : 0.9);

      zombieHash.query(op.root.position.x, op.root.position.z, range, zombieQuery);
      for (let mi = 0; mi < zombieQuery.length; mi++) {
        const z = zombieQuery[mi]!;
        const dx = z.root.position.x - op.root.position.x;
        const dz = z.root.position.z - op.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > range || dist < 0.05) continue;
        const ndx = dx / dist;
        const ndz = dz / dist;
        const dot = forward.x * ndx + forward.z * ndz;
        if (dot < Math.cos(arc)) continue;
        const meleeHit = z.root.position.clone();
        meleeHit.y += 1.1;
        damageZombie(z, dmg, meleeHit, forward, {
          weaponId: weapon.id,
          fromPlayer: op.isPlayer,
          cosmetic: ownsHits(op),
        });
      }
      return;
    }

    if (op.ammo <= 0) {
      if (op.isPlayer) audio.playEmptyClick();
      beginReload(op);
      if (op.reloading) audio.playReload();
      return;
    }

    op.ammo -= 1;
    op.recoil = weapon.recoil;
    bumpOperativeAnim(op, 'shot');
    alignGunToAim(op, op.recoil);
    op.gun.updateWorldMatrix(true, true);
    op.muzzlePoint.getWorldPosition(muzzleWorld);
    const wfx = weapon.fx;
    op.muzzleLight.intensity = 8 * (wfx?.flashScale ?? 1);
    if (wfx) op.muzzleLight.color.setHex(wfx.flash);
    spawnFlash(muzzleWorld, wfx?.flash ?? 0xffe29a, wfx?.flashScale ?? 1);
    // fire-spitting shotguns (Dragon's Breath): a visible cone of flame out of the barrel
    if (wfx?.impact === 'incendiary' && weapon.pellets > 1) spawnFlameCone(muzzleWorld, forward, weapon.range, weapon.spread);
    audio.playGunshot(weapon.sfx, pan);

    let pierce = 0;
    if (op.isPlayer && progress.pierceShots > 0) {
      pierce = 3;
      progress.pierceShots -= 1;
    }
    const basePierce = op.isPlayer ? (progress.masteries.find((m) => m.weaponId === weapon.id)?.pierce ?? 0) + tree.pierce : 0;

    for (let p = 0; p < weapon.pellets; p++) {
      const dir = forward.clone();
      if (weapon.spread > 0) {
        const yaw = (Math.random() - 0.5) * weapon.spread * 2;
        const pitch = (Math.random() - 0.5) * weapon.spread * 0.4;
        dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
        dir.y += pitch;
        dir.normalize();
      }
      const mesh = new THREE.Mesh(bulletGeo, bulletMat(pierce > 0 ? 0x88eeff : weapon.tracerColor));
      mesh.position.copy(muzzleWorld);
      const tr = wfx?.tracer ?? 1;
      mesh.scale.set(tr, tr, tr * (wfx?.impact === 'explosive' ? 1.2 : 2.6));
      mesh.lookAt(muzzleWorld.clone().add(dir));
      scene.add(mesh);
      const pierceBonus = pierce > 0 ? getActiveClass(progress).ability.power : 1;
      const speed = (55 + weapon.range * 0.4) * (wfx?.speed ?? 1);
      bullets.push({
        mesh,
        vel: dir.multiplyScalar(speed),
        life: weapon.range / (40 * (wfx?.speed ?? 1)),
        // AI squad mates are slightly weaker; another player's hero is not
        damage: weapon.damage * (op.isPlayer ? pierceBonus : 1) * (op.isPlayer || op.root.userData.netPlayer ? 1 : 0.85),
        owner: op,
        pierce: Math.max(pierce, wfx?.pierce ?? 0) + basePierce,
        fx: wfx,
      });
    }
  };

  /* ───────────── co-op ───────────── */
  const NO_RESCUE_EVENTS = { spawned: false, rescued: false, retrying: false, failed: false };
  /** host → guests, batched so a horde cannot flood the relay */
  let netXpOut = 0;
  /** host → guests: kills since the last flush, flat [x, z, xp, kind, …] */
  const netLootOut: (number | string)[] = [];
  const netDmgOut = new Map<string, { amount: number; fx: number; fz: number }>();
  /** guest → host: damage per zombie id (abilities, and with a protocol-2 host my weapon hits too) */
  const netHitOut = new Map<number, number>();
  /** guest → host: statuses my weapon hits applied, flat [zombieId, statusIndex, power, …] */
  const netStatusOut: number[] = [];
  const NET_STATUS_IDS = ['burn', 'toxin', 'chill'] as const;
  /** guest: my hits are decided on my machine and reported (the host speaks protocol 2) */
  const guestOwnsHits = (): boolean => isGuest && (net?.hostProtocol ?? 1) >= 2;
  /** host: this hero belongs to a player who decides their own hits — what is fired for it here is for show */
  const ownsHits = (op: OperativeVisual): boolean => {
    const id = op.root.userData.netPlayer as string | undefined;
    return !!id && isHost && !!net && net.guestProtocol(id) >= 2;
  };
  /** a status applied by a weapon hit of `owner` */
  const weaponStatus = (z: ZombieVisual, id: (typeof NET_STATUS_IDS)[number], power: number, owner: OperativeVisual): void => {
    if (isGuest) {
      if (!owner.isPlayer || !guestOwnsHits()) return;
      const nid = z.root.userData.netId as number | undefined;
      if (nid && netStatusOut.length < 240) netStatusOut.push(nid, NET_STATUS_IDS.indexOf(id), Math.round(power * 100) / 100);
      applyStatus(z, id, power); // local copy: tint and elemental reaction visuals
      return;
    }
    if (!ownsHits(owner)) applyStatus(z, id, power);
  };
  /**
   * guest: my hits show at once. The damage is held against the zombie until the host's
   * snapshots catch up (its hp drops) or a second passes; a zombie it would kill falls now.
   */
  const netPending = new Map<number, { amount: number; until: number }>();
  /** guest: zombies I already dropped, id → local time until which the host may still list them */
  const netPredDead = new Map<number, number>();
  const netPredStats = { kills: 0, reverts: 0 };
  const PREDICT_HOLD = 1.1;
  const PREDICT_DEAD_HOLD = 2.5;
  const predictHit = (z: ZombieVisual, id: number, amount: number): void => {
    if (!guestOwnsHits() || !(z.root.userData.netMaxHp > 0)) return;
    const now = performance.now() / 1000;
    const p = netPending.get(id);
    if (p) {
      p.amount += amount;
      p.until = now + PREDICT_HOLD;
    } else netPending.set(id, { amount, until: now + PREDICT_HOLD });
    const hp = (z.root.userData.netHp as number) - netPending.get(id)!.amount;
    z.healthBar.setRatio(Math.max(0, hp) / z.maxHp);
    z.healthBar.setVisible(true);
    if (hp <= 0 && z.kind !== 'boss' && z.maxHp <= 2500) {
      netPending.delete(id);
      netPredStats.kills++;
      netPredDead.set(id, now + PREDICT_DEAD_HOLD);
      netReplicas.delete(id);
      z.hp = 0; // anything else that reaches it this frame (a second pellet, a blast) skips it
      killZombie(z, true);
    }
  };
  let netFlushGuestT = 0;
  /** co-op: progress of a team mate picking this player up, and how long the whole team has been down */
  let pickupT = 0;
  let upgradeShieldT = 0;
  const UPGRADE_SHIELD_SECONDS = 6;
  let teamDownT = 0;
  let netFlushT = 0;
  let netBannerSent = '';
  let netEndSent = false;
  const netAllies = new Map<string, OperativeVisual>();
  const netReplicas = new Map<number, ZombieVisual>();
  const netSeen = new Set<number>();
  /** guest: the convoy truck as the host drives it */
  let netTruck: THREE.Group | null = null;
  const netTarget = new Map<string, NetHero>();

  /** co-op: every player gets a colour (roster order, the same on every screen) */
  const COOP_COLORS = [0x38bdf8, 0xf472b6, 0xfacc15, 0x4ade80, 0xa78bfa, 0xfb923c, 0xf87171, 0x2dd4bf];
  const coopColorOf = (id: string): number => {
    const i = net?.roster?.players.findIndex((p) => p.playerId === id) ?? -1;
    if (i >= 0) return COOP_COLORS[i % COOP_COLORS.length]!;
    let h = 0;
    for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
    return COOP_COLORS[Math.abs(h) % COOP_COLORS.length]!;
  };
  const coopNameOf = (id: string): string => net?.roster?.players.find((p) => p.playerId === id)?.displayName || 'Takım arkadaşı';
  const coopRingGeo = new THREE.RingGeometry(0.78, 0.98, 40);
  /** coloured ground ring under a co-op hero (re-coloured if the roster changes) */
  const setCoopRing = (op: OperativeVisual, color: number) => {
    let ring = op.root.getObjectByName('coopRing') as THREE.Mesh | undefined;
    if (!ring) {
      ring = new THREE.Mesh(coopRingGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
      ring.name = 'coopRing';
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      ring.renderOrder = 2;
      op.root.add(ring);
    }
    (ring.material as THREE.MeshBasicMaterial).color.setHex(color);
  };
  /** how long I have stood next to each downed team mate (mirrors coopRules on their side) */
  const reviveProgress = new Map<string, number>();

  const ensureNetAlly = (id: string): OperativeVisual | null => {
    const have = netAllies.get(id);
    if (have) return have;
    if (squad.length >= MAX_SQUAD_SIZE) return null;
    const info = net?.roster?.players.find((p) => p.playerId === id);
    const def = rosterById((info?.operativeId ?? 'valkyrie') as Parameters<typeof rosterById>[0]);
    const ally = createOperative({
      color: def.accent,
      scale: def.scale,
      isPlayer: false,
      moveSpeed: def.speed,
      weaponIndex: def.weaponIndex,
      name: info?.displayName || def.name,
      maxHp: def.hp,
      gender: def.gender,
      avatarUrl: def.avatarUrl,
      rosterId: def.id,
      classId: def.classId,
    });
    ally.root.userData.rosterId = def.id;
    ally.root.userData.netPlayer = id;
    setCoopRing(ally, coopColorOf(id));
    ally.root.position.copy(player.root.position);
    scene.add(ally.root);
    healthBars.push(ally.healthBar);
    squad.push(ally);
    netAllies.set(id, ally);
    coopPlayers = 1 + netAllies.size;
    void attachVrmToOperative(ally, def.gender).then((avatar) => {
      if (!avatar) ally.proxy.visible = true;
    });
    return ally;
  };

  const dropNetAlly = (id: string) => {
    const ally = netAllies.get(id);
    if (!ally) return;
    coopMirror?.drop(id);
    netAllies.delete(id);
    coopPlayers = 1 + netAllies.size;
    netTarget.delete(id);
    const si = squad.indexOf(ally);
    if (si > 0) squad.splice(si, 1);
    const bi = healthBars.indexOf(ally.healthBar);
    if (bi >= 0) healthBars.splice(bi, 1);
    ally.healthBar.dispose();
    scene.remove(ally.root);
  };

  /** Create / remove team mates so the squad matches who is actually playing. */
  const syncNetAllies = (heroes: readonly NetHero[]) => {
    netTarget.clear();
    for (const h of heroes) {
      if (h.id === net!.playerId) continue;
      netTarget.set(h.id, h);
      ensureNetAlly(h.id);
    }
    for (const id of [...netAllies.keys()]) if (!netTarget.has(id)) dropNetAlly(id);
  };

  /** A team mate: pose and state come from its owner, the shooting is simulated here. */
  const driveNetAlly = (ally: OperativeVisual, id: string, dt: number, t: number) => {
    const h = netTarget.get(id);
    if (!h) return;
    const p = ally.root.position;
    const far = Math.hypot(h.x - p.x, h.z - p.z) > 12;
    const k = far ? 1 : 1 - Math.exp(-16 * dt);
    p.x += (h.x - p.x) * k;
    p.z += (h.z - p.z) * k;
    ally.root.rotation.y = h.yaw;
    ally.maxHp = h.maxHp;
    ally.hp = Math.min(h.maxHp, h.hp);
    if (ally.alive !== h.alive) {
      ally.alive = h.alive;
      setOperativeDead(ally, !h.alive);
      ally.healthBar.setVisible(h.alive);
    }
    if (h.weapon && weaponVariantId(ally.weapon) !== h.weapon) setOperativeWeapon(ally, weaponIndexOfVariant(h.weapon));
    sanitizeObject3D(ally.root);
    // a mate far outside the view is posed every third frame (the skeleton + weapon grip of a
    // hero costs about as much as thirty zombies); the banked time keeps the walk cycle in step
    const aud = ally.root.userData as { animBank?: number; animSlot?: number };
    const dxp = p.x - player.root.position.x;
    const dzp = p.z - player.root.position.z;
    const offscreen = dxp * dxp + dzp * dzp > OFFSCREEN_ALLY_R2;
    if (offscreen && (frameNo + (aud.animSlot ??= netAllies.size)) % 3 !== 0) aud.animBank = Math.min(0.2, (aud.animBank ?? 0) + dt);
    else {
      animateOperative(ally, t, dt + (aud.animBank ?? 0), h.moving && h.alive, true);
      aud.animBank = 0;
    }
    // Shots are drawn for every mate. They only do damage here for a mate on an old client
    // (protocol 1); a current client decides its own hits and reports them.
    if (h.alive) tryAutoFire(ally, null);
  };

  /** guest: draw the host's world */
  /** guest: objective text and progress come from the host */
  const guestMission = (local: MissionHudState): MissionHudState => {
    const o = isGuest ? net?.objective : null;
    return o ? { ...local, objectiveLabel: o.label, objectiveProgress: o.prog, objectiveTarget: o.target } : local;
  };
  /** host: the objective as guests should see it */
  const netObjectiveOut = (): NetObjective => {
    const hud = modeRt.hud(missionHud);
    return {
      label: hud.objectiveLabel,
      prog: Math.round(hud.objectiveProgress * 10) / 10,
      target: hud.objectiveTarget,
      marks: modeRt
        .indicators()
        .slice(0, NET_MAX_MARKS)
        .map((i): NetMark => [Math.round(i.pos.x * 10) / 10, Math.round(i.pos.z * 10) / 10, i.color, i.radius ?? 0, i.icon, i.label]),
    };
  };
  /** guest: ground rings for the host's place objectives, reused between frames */
  const netRings: THREE.Mesh[] = [];
  const netMarkSrcs: IndicatorSrc[] = [];
  const drawNetObjective = (): void => {
    const marks = net?.objective?.marks ?? [];
    netMarkSrcs.length = 0;
    let used = 0;
    let evac = false;
    for (const [x, z, color, radius, icon, label] of marks) {
      netMarkSrcs.push({ pos: new THREE.Vector3(x, 0, z), color, icon, label, urgent: icon === '🚁' || icon === '⚑' || icon === '🎯' });
      if (icon === '🚁') {
        evac = true; // the map's own evac marker is drawn instead
        continue;
      }
      if (radius <= 0) continue;
      let ring = netRings[used];
      if (!ring) {
        ring = new THREE.Mesh(
          new THREE.RingGeometry(0.92, 1, 40),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }),
        );
        ring.rotation.x = -Math.PI / 2;
        scene.add(ring);
        netRings.push(ring);
      }
      used += 1;
      ring.visible = true;
      ring.position.set(x, 0.07, z);
      ring.scale.setScalar(radius);
      (ring.material as THREE.MeshBasicMaterial).color.setHex(color);
    }
    for (let i = used; i < netRings.length; i++) netRings[i]!.visible = false;
    map.evacMarker.visible = evac;
  };

  const applyNetWorld = (dt: number, t: number) => {
    const frame = net!.sampleWorld();
    if (!frame) return;
    drawNetObjective();
    // the convoy truck the host drives
    if (frame.veh) {
      if (!netTruck) {
        netTruck = buildMilitaryTruck();
        scene.add(netTruck);
        netTruck.position.set(frame.veh[0]!, 0, frame.veh[1]!);
      }
      const moved = Math.hypot(frame.veh[0]! - netTruck.position.x, frame.veh[1]! - netTruck.position.z);
      const fwd = (frame.veh[0]! - netTruck.position.x) * Math.sin(netTruck.rotation.y) + (frame.veh[1]! - netTruck.position.z) * Math.cos(netTruck.rotation.y);
      if (moved < 3) rollTruckWheels(netTruck, fwd >= 0 ? moved : -moved);
      netTruck.position.set(frame.veh[0]!, 0, frame.veh[1]!);
      netTruck.rotation.y = frame.veh[2]!;
    } else if (netTruck) {
      netTruck.removeFromParent();
      netTruck = null;
    }
    wave = Math.max(1, frame.wave);
    kills = frame.kills;
    syncNetAllies(frame.heroes);
    netSeen.clear();
    const nowLocal = performance.now() / 1000;
    for (const nz of frame.zombies) {
      netSeen.add(nz.id);
      // I already dropped this one: the host needs a moment to agree (or, past the hold, it disagreed)
      const deadUntil = netPredDead.get(nz.id);
      if (deadUntil !== undefined) {
        if (nowLocal < deadUntil) continue;
        netPredStats.reverts++; // the host kept it alive (armour I could not see, a heal): it comes back
        netPredDead.delete(nz.id);
      }
      let z = netReplicas.get(nz.id);
      if (!z) {
        z = createZombie(NET_ZOMBIE_KINDS[nz.kind] ?? 'grunt');
        z.proxy.visible = true;
        z.root.userData.netId = nz.id;
        const variant = BOSS_VARIANT_IDS[(nz.flags >> 3) - 1];
        if (variant) applyBossLook(z, BOSS_VARIANTS[variant]);
        const ztype = ZOMBIE_TYPES[((nz.flags >> 6) & 63) - 1];
        if (ztype) applyTypeLook(z, ztype);
        if (z.kind === 'riot') addRiotShield(z);
        z.root.position.set(nz.x, 0, nz.z);
        scene.add(z.root);
        zombies.push(z);
        healthBars.push(z.healthBar);
        netReplicas.set(nz.id, z);
        if (nz.flags & 2) {
          // clawing its way out of the ground on the host: play it here too
          queueZombieAnim(z, { kind: 'spawn', dur: 2.1 });
          fx.spawnBloodBurst(z.root.position, 0.8, 0x3b2a1a);
        }
      }
      const moved = Math.hypot(nz.x - z.root.position.x, nz.z - z.root.position.z);
      z.root.position.set(nz.x, 0, nz.z);
      z.root.rotation.y = nz.yaw;
      // real numbers when the host sends them (protocol 2): my own hits can be shown before it confirms
      const ud = z.root.userData as { netMaxHp?: number; netHp?: number; netRatio?: number; netAttacking?: boolean };
      let ratio = nz.hp;
      if (nz.maxHp && nz.maxHp > 0) {
        z.maxHp = nz.maxHp;
        const abs = nz.hp * nz.maxHp;
        const pend = netPending.get(nz.id);
        if (pend) {
          // the host's number went down: that is (at least partly) my damage arriving
          if (ud.netRatio !== undefined && nz.hp < ud.netRatio) pend.amount -= (ud.netRatio - nz.hp) * nz.maxHp;
          if (pend.amount <= 0 || nowLocal > pend.until) netPending.delete(nz.id);
          else ratio = Math.max(0.004, (abs - pend.amount) / nz.maxHp);
        }
        ud.netMaxHp = nz.maxHp;
        ud.netHp = abs;
      }
      ud.netRatio = nz.hp;
      // the host started an attack: same swing, same ground warning, so it can be dodged here
      if (nz.flags & 1 && !ud.netAttacking) {
        const skill = ZOMBIE_SKILL_IDS[(nz.flags >> 12) & 15] ?? 'claw';
        let aim: THREE.Vector3 | undefined;
        let bestD = Infinity;
        for (const op of squad) {
          if (!op.alive) continue;
          const d = op.root.position.distanceToSquared(z.root.position);
          if (d < bestD) {
            bestD = d;
            aim = op.root.position;
          }
        }
        const seg = beginZombieAttack(z, skill === 'none' ? 'claw' : skill, aim);
        queueZombieAnim(z, { kind: 'act', seg, dur: z.attackDuration, priority: 2 });
        telegraphZombieSkill(z, fx);
        if (bestD < 30 * 30) audio.playZombie(z.kind, 'attack', Math.max(-1, Math.min(1, (nz.x - player.root.position.x) / 24)));
      } else if (!(nz.flags & 1) && ud.netAttacking && z.attackAnim > 0) {
        z.attackAnim = 0;
        z.activeSkill = 'none';
      }
      ud.netAttacking = (nz.flags & 1) === 1;
      z.hp = Math.max(1, ratio * z.maxHp);
      z.healthBar.setRatio(ratio);
      if (ratio < 0.995) z.healthBar.setVisible(true);
      updateZombieHurtFlash(z, dt);
      // statuses I put on it are only for show here, but they still have to run out
      if (z.statuses.length > 0) tickZombieStatuses(z, dt);
      const lod = zombieVrmLod(z, player.root.position.x, player.root.position.z, lodFrame);
      if (lod === 'full' || lod === 'reduced') requestZombieVrm(z);
      animateZombieWalk(z, t, dt, dt > 0 && moved / dt > 0.25, lod);
    }
    for (const [id, z] of netReplicas) {
      if (netSeen.has(id)) continue;
      netReplicas.delete(id);
      netPending.delete(id);
      killZombie(z, true);
    }
    if (netPredDead.size > 0) for (const id of netPredDead.keys()) if (!netSeen.has(id)) netPredDead.delete(id);
  };

  /** guest: keep a copy of my progress so a drop-out / reload can pick it back up */
  let resumeSaveT = 0;
  let rejoinPlaced = !(resume?.rejoin ?? false);
  const tickResume = (rawDt: number) => {
    if (!resume) return;
    // back in a running match: jump to the squad and the host's clock
    if (!rejoinPlaced && isGuest) {
      const frame = net!.sampleWorld();
      const host = frame?.heroes.find((h) => h.id === net!.roster?.hostPlayerId) ?? frame?.heroes.find((h) => h.alive);
      if (frame && host) {
        rejoinPlaced = true;
        simTime = Math.max(simTime, frame.t);
        const a = Math.random() * Math.PI * 2;
        applyMoveWithCollision(player.root, host.x + Math.cos(a) * 2.2 - player.root.position.x, host.z + Math.sin(a) * 2.2 - player.root.position.z, 0.45);
        refreshPlayerMaxHp();
        player.hp = Math.max(1, Math.round(player.maxHp * resumeHp));
        player.healthBar.setRatio(player.hp / player.maxHp);
        missionRuntime.banner = 'OYUNA GERİ DÖNDÜN';
        missionRuntime.bannerUntil = simTime + 3;
      }
    }
    resumeSaveT += rawDt;
    if (resumeSaveT < 4 || runOver) return;
    resumeSaveT = 0;
    try {
      localStorage.setItem(RESUME_PREFIX + resume.key, JSON.stringify(exportRunProgress(progress, player.alive ? player.hp / Math.max(1, player.maxHp) : 0.5, runStats.kills + resumeKills)));
    } catch {
      /* storage full: not fatal */
    }
  };

  const ownNetHero = (): Omit<NetHero, 'id'> => ({
    x: player.root.position.x,
    z: player.root.position.z,
    yaw: player.root.rotation.y,
    hp: player.hp,
    maxHp: player.maxHp,
    alive: player.alive,
    weapon: weaponVariantId(player.weapon),
    firing: player.fireCooldown > 0,
    moving: Math.hypot(input.moveAxis().x, input.moveAxis().z) > 0.01,
    dmg: 1,
  });

  /** end of frame: send our part of the world */
  const netPublish = (dt: number) => {
    if (!net) return;
    if (isGuest) {
      net.guestPublish(ownNetHero());
      netFlushGuestT += dt;
      // hits go out quickly (they decide when a zombie dies for everyone), a few packets a second at most
      // While the line is down they keep adding up here (one number per zombie) instead of piling up in the socket.
      if (netFlushGuestT >= 0.066 && net.link && (netHitOut.size > 0 || netStatusOut.length > 0)) {
        netFlushGuestT = 0;
        const h: number[] = [];
        for (const [id, amount] of netHitOut) {
          if (h.length >= 240) break;
          h.push(id, Math.round(amount * 10) / 10);
        }
        netHitOut.clear();
        if (netStatusOut.length > 0) {
          net.send({ k: 'hit', h, s: netStatusOut.slice(0, 240) });
          netStatusOut.length = 0;
        } else net.send({ k: 'hit', h });
      }
      return;
    }
    syncNetAllies(net.liveRemoteHeroes());
    net.hostPublish(() => ({
      t: simTime,
      wave,
      kills,
      heroes: [{ ...ownNetHero(), id: net.playerId }, ...net.liveRemoteHeroes().map(({ id, x, z, yaw, hp, maxHp, alive, weapon, firing, moving, dmg }) => ({ id, x, z, yaw, hp, maxHp, alive, weapon, firing, moving, dmg }))],
      zombies: zombies
        .filter((z) => z.hp > 0)
        .map((z) => ({
          id: z.root.userData.netId as number,
          kind: Math.max(0, NET_ZOMBIE_KINDS.indexOf(z.kind)),
          x: z.root.position.x,
          z: z.root.position.z,
          yaw: z.root.rotation.y,
          hp: z.hp / Math.max(1, z.maxHp),
          maxHp: z.maxHp,
          flags:
            (z.attackAnim > 0 ? 1 : 0) |
            (((z.root.userData.spawnUntil as number | undefined) ?? 0) > simTime ? 2 : 0) |
            ((z.attackAnim > 0 ? Math.max(0, ZOMBIE_SKILL_IDS.indexOf(z.activeSkill ?? 'none')) & 15 : 0) << 12) |
            ((BOSS_VARIANT_IDS.indexOf(z.root.userData.bossVariant as BossVariant) + 1) << 3) |
            ((zombieTypeIndex(z.root.userData.ztype as string | undefined) + 1) << 6),
        })),
      obj: netObjectiveOut(),
      veh: modeRt.vehiclePose(),
    }));
    netFlushT += dt;
    if (netFlushT >= 0.1) {
      netFlushT = 0;
      if (netXpOut > 0) {
        net.send({ k: 'xp', amount: netXpOut, x: 0, z: 0 });
        netXpOut = 0;
      }
      for (let i = 0; i < netLootOut.length; i += 200) net.send({ k: 'loot', l: netLootOut.slice(i, i + 200) });
      netLootOut.length = 0;
      for (const [to, d] of netDmgOut) net.send({ k: 'dmg', to, amount: Math.round(d.amount * 10) / 10, fx: d.fx, fz: d.fz });
      netDmgOut.clear();
      const banner = missionRuntime.bannerUntil > simTime ? missionRuntime.banner : '';
      if (banner && banner !== netBannerSent) net.send({ k: 'banner', text: banner.slice(0, 120), dur: Math.min(8, missionRuntime.bannerUntil - simTime) });
      netBannerSent = banner;
      statsSendT += 0.1;
      if (statsSendT >= 4 || (runOver && statsSendT >= 0.5)) {
        statsSendT = 0;
        myStats.downs = runStats.downs;
        net.send({ k: 'st', d: packStats(myStats) });
      }
      if (runOver && !netEndSent) {
        netEndSent = true;
        net.send({ k: 'end', won: runOver.won, title: runOver.title, subtitle: runOver.subtitle });
      }
    }
  };

  if (net) {
    net.handlers = {
      onEvent: (ev, from) => {
        if (ev.k === 'boom') {
          // a team mate set off a barrel / broke a barricade: draw it here (they dealt the damage)
          const by = isHost ? from : String(ev.by ?? from);
          if (isHost) net.send({ ...ev, by });
          if (by !== net.playerId) interact.remote(Math.floor(Number(ev.i)), simTime);
          return;
        }
        if (ev.k === 'st') {
          // a team mate's MVP numbers: guests send to the host, the host relays with `by`
          const by = isHost ? from : String(ev.by ?? from);
          if (isHost) net.send({ ...ev, by });
          if (by === net.playerId) return;
          const info = net.roster?.players.find((p) => p.playerId === by);
          const st = unpackStats(by, coopNameOf(by), rosterById((info?.operativeId ?? 'ironclad') as Parameters<typeof rosterById>[0]).name, ev.d);
          if (st) teamStats.set(by, st);
          return;
        }
        if (ev.k === 'cast' || ev.k === 'sup' || ev.k === 'kit') {
          // a team mate's ability: guests send it to the host, the host passes it on to everyone
          const by = isHost ? from : String(ev.by ?? from);
          if (isHost) net.send({ ...ev, by });
          if (by === net.playerId || !coopMirror) return;
          try {
            if (ev.k === 'cast') coopMirror.cast(by, ev, simTime);
            else if (ev.k === 'sup') coopMirror.support(by, Number(ev.x), Number(ev.z));
            else coopMirror.kit(by, ev.s, ev.pw);
          } catch (err) {
            // a mate's effect failing to draw must never take the match down
            console.warn('[coop] mirror', ev.k, err);
          }
          return;
        }
        if (ev.k === 'pause') {
          const by = String(ev.by ?? '').slice(0, 24);
          applyNetPause(!!ev.on, by);
          // the host relays a guest's pause to everyone else
          if (isHost) net.send({ k: 'pause', on: !!ev.on, by });
          return;
        }
        if (isHost) {
          // a guest's ability damage: apply it as-is to the zombies it names
          if (ev.k !== 'hit' || !Array.isArray(ev.h)) return;
          const byId = new Map<number, ZombieVisual>();
          for (const z of zombies) byId.set(z.root.userData.netId as number, z);
          // a protocol-2 guest already took off the armour it could see
          const mitigated = net.guestProtocol(from) >= 2;
          for (let i = 0; i + 1 < ev.h.length && i < 240; i += 2) {
            const z = byId.get(ev.h[i]!);
            const amount = Number(ev.h[i + 1]);
            if (!z || z.hp <= 0 || !(amount > 0)) continue;
            damageZombie(z, Math.min(amount, 20000), z.root.position.clone().setY(1.1), new THREE.Vector3(), { fromPlayer: false, raw: true, mitigated });
          }
          // statuses the guest's weapon hits applied
          if (Array.isArray(ev.s)) {
            for (let i = 0; i + 2 < ev.s.length && i < 240; i += 3) {
              const z = byId.get(ev.s[i]!);
              const sid = NET_STATUS_IDS[ev.s[i + 1]! | 0];
              const power = Number(ev.s[i + 2]);
              if (z && z.hp > 0 && sid && power > 0) applyStatus(z, sid, Math.min(power, 12));
            }
          }
          return;
        }
        if (ev.k === 'dmg' && ev.to === net.playerId) {
          damageOperative(player, ev.amount, new THREE.Vector3(ev.fx, 0, ev.fz));
        } else if (ev.k === 'loot' && Array.isArray(ev.l)) {
          for (let i = 0; i + 3 < ev.l.length && i < 400; i += 4) {
            const x = Number(ev.l[i]);
            const zz = Number(ev.l[i + 1]);
            const xp = Number(ev.l[i + 2]);
            if (!Number.isFinite(x) || !Number.isFinite(zz) || !(xp > 0)) continue;
            spawnGem(x, zz, Math.min(5000, xp));
            const kind = String(ev.l[i + 3]) as ZombieVisual['kind'];
            const drop = (NET_ZOMBIE_KINDS as readonly string[]).includes(kind) ? rollItemDrop(kind) : null;
            if (drop) {
              const item = createWorldItem(drop, new THREE.Vector3(x, 0, zz));
              scene.add(item.mesh);
              worldItems.push(item);
            }
          }
        } else if (ev.k === 'xp') {
          if (player.alive && Number.isFinite(ev.amount)) gainXp(Math.max(0, Math.min(5000, ev.amount)));
        } else if (ev.k === 'banner') {
          missionRuntime.banner = String(ev.text).slice(0, 120);
          missionRuntime.bannerUntil = simTime + Math.max(1, Math.min(8, Number(ev.dur) || 3));
        } else if (ev.k === 'end' && !runOver) {
          xpLedger.flush();
          runOver = { won: !!ev.won, title: String(ev.title).slice(0, 60), subtitle: String(ev.subtitle).slice(0, 160) };
          runStats.won = runOver.won;
        }
      },
      onEnded: () => {
        if (runOver) return;
        xpLedger.flush();
        runOver = { won: false, title: 'BAĞLANTI KESİLDİ', subtitle: 'Oda sahibi oyundan ayrıldı.' };
      },
    };
  }

  const tryAutoFire = (op: OperativeVisual, preferTarget: THREE.Vector3 | null) => {
    if (!op.alive || op.fireCooldown > 0 || op.reloading) return;
    if (!op.weapon.melee && op.ammo <= 0) {
      if (beginReload(op)) audio.playReload();
      return;
    }
    const target = findNearestZombie(op.root.position, op.weapon.range);
    if (!target) {
      if (preferTarget) faceToward(op.root, preferTarget.x, preferTarget.z);
      return;
    }
    faceToward(op.root, target.root.position.x, target.root.position.z);
    fireFrom(op);
    const stats = getCombatStats(op.weapon.id);
    const rateMul = op.isPlayer ? stats.fireRateMult : 1;
    const disrupt = fireRateDebuffMul(op, performance.now() / 1000);
    op.fireCooldown = (op.weapon.fireRate / Math.max(0.35, rateMul * heroBuffs(op).fireRate)) * disrupt;
  };

  const reviveByAbility = (op: OperativeVisual) => {
    if (!op.alive && op !== player) myStats.revives += 1;
    op.alive = true;
    op.hp = op.maxHp * 0.5;
    setOperativeDead(op, false);
    op.invuln = 1.5;
    op.healthBar.setVisible(true);
    op.healthBar.setRatio(op.hp / op.maxHp);
    fx.spawnHitRing(op.root.position, 0x7cffb2);
  };
  heroRt = createHeroAbilityRuntime(hero.id, loadout.abilityLevels, {
    scene,
    fx,
    player,
    squad,
    zombies,
    aim: mouseAim,
    damageZombie: (z, dmg, at, dir) => damageZombie(z, dmg, at, dir, { weaponId: player.weapon.id, fromPlayer: true, forward: true }),
    moveWithCollision: applyMoveWithCollision,
    revive: (op) => reviveByAbility(op),
    addPierceShots: (k) => {
      progress.pierceShots += k;
    },
    shake: (a) => {
      shake = Math.max(shake, a);
    },
    anim: (op, kind) => bumpOperativeAnim(op, kind),
    sfx: (kind) => {
      if (kind === 'boom') audio.playSample('s_explosion', { gain: 0.75, rate: 0.9 + Math.random() * 0.25 });
      else if (kind === 'zap') audio.playHit('crit');
      else if (kind === 'throw') audio.playWeaponSwitch();
      else audio.playAbility();
    },
    vfx: skillFx,
    onCombo: (chain, mult) => {
      runStats.abilityCombo = Math.max(runStats.abilityCombo ?? 0, chain);
      notePickup(`YETENEK KOMBOSU ×${chain}`, `Arka arkaya farklı yetenek: güç ×${mult.toFixed(2)}`);
      fx.spawnHitRing(player.root.position, chain >= 3 ? 0xffd23c : 0x7cd4ff, 0.2);
      shake = Math.max(shake, 0.1 + chain * 0.05);
    },
    powerMult: () => progress.abilityPowerMult,
    aoeMult: () => progress.mods.aoeRadiusMult,
    cdrMult: () => 1 - Math.min(0.6, progress.mods.abilityCdr),
  });

  // YAZS run skills (auto-cast, picked on level-up)
  progress.runSkills = createRunSkillState(HERO_START_SKILL[hero.id]);
  progress.runSkills.hero = hero.id;
  progress.runSkills.maxSkills += tree.skillSlot;
  progress.runSkills.evoAnyBranch = tree.evoAny;
  progress.runSkills.fusionLevel = tree.fusionEarly ? 2 : 3;
  progress.runSkills.fusionPower = tree.fusionPower;
  progress.runSkills.teamFusionPower = tree.teamFusion;
  progress.runSkills.team = new Set();
  if (tree.startSkill > 0) {
    const sid = HERO_START_SKILL[hero.id];
    progress.runSkills.skills.set(sid, Math.min(SKILL_MAX, (progress.runSkills.skills.get(sid) ?? 1) + tree.startSkill));
  }
  if (tree.startSupport) {
    const sup = (Object.keys(RUN_SKILLS) as RunSkillId[]).find((k) => RUN_SKILLS[k].heroes?.includes(hero.id));
    const extra =
      sup ??
      (Object.keys(RUN_SKILLS) as RunSkillId[]).filter((k) => !RUN_SKILLS[k].heroes && !progress.runSkills.skills.has(k))[0];
    if (extra && !progress.runSkills.skills.has(extra)) progress.runSkills.skills.set(extra, 1);
  }
  {
    // dev: ?skills=saws:5,laser:3,meteor:5e  (e = evolved)
    const dev = new URLSearchParams(location.search).get('skills');
    if (dev) {
      for (const part of dev.split(',')) {
        const [id, lv] = part.split(':');
        if (!id || !(id in RUN_SKILLS)) continue;
        progress.runSkills.skills.set(id as RunSkillId, Math.min(SKILL_MAX, parseInt(lv ?? '1', 10) || 1));
        if (lv?.endsWith('e')) progress.runSkills.evolved.set(id as RunSkillId, 'signature');
      }
    }
  }
  // co-op guest coming back: replay the level and picks they had before dropping out
  let resumeHp = 1;
  let resumeKills = 0;
  if (resume) {
    try {
      const raw = localStorage.getItem(RESUME_PREFIX + resume.key);
      const saved = raw ? (JSON.parse(raw) as SavedRunProgress) : null;
      if (saved && resume.rejoin) {
        importRunProgress(progress, saved);
        resumeHp = Math.max(0.25, Math.min(1, Number(saved.hp) || 1));
        resumeKills = Math.max(0, Number(saved.kills) || 0);
      }
    } catch {
      /* corrupt save: start fresh */
    }
  }
  syncWeaponSlots(false);
  const runSkills = new RunSkillRuntime({
    scene,
    fx: skillFx,
    player,
    zombies,
    state: progress.runSkills,
    damageZombie: (z, dmg, at, dir) => damageZombie(z, dmg, at, dir, { weaponId: player.weapon.id, fromPlayer: true, forward: true }),
    shake: (a) => {
      shake = Math.max(shake, a);
    },
    sfx: (kind) => {
      if (kind === 'boom') audio.playSample('s_explosion', { gain: 0.75, rate: 0.9 + Math.random() * 0.25 });
      else if (kind === 'zap') audio.playHit('crit');
      else if (kind === 'throw') audio.playWeaponSwitch();
      else if (kind === 'shot') audio.playGunshot('smg', 0);
    },
    powerMult: () => progress.abilityPowerMult * (1 + tree.skillPower),
    sample: (key, o) => audio.playSample(key, o),
    radio: () => operativeAction(player, 'radio'),
    say: (text, who) => {
      subtitle = { text, who, until: performance.now() + 3200 };
    },
    supplyLanded: (at) => {
      powerUps.spawn('heal', at.x, at.z);
      const extra = (['damage', 'firerate', 'speed'] as const)[Math.floor(Math.random() * 3)]!;
      powerUps.spawn(extra, at.x + 1.6, at.z + 0.8);
    },
  });

  if (net) {
    coopMirror = new CoopMirror({
      scene,
      fx,
      vfx: skillFx,
      zombies,
      me: player,
      allyOf: (id) => netAllies.get(id) ?? null,
      heroOf: (id) => (net.roster?.players.find((p) => p.playerId === id)?.operativeId ?? 'valkyrie') as OperativeId,
      moveWithCollision: applyMoveWithCollision,
      revive: (op) => reviveByAbility(op),
      sample: (key, o) => audio.playSample(key, o),
      boom: () => audio.playSample('s_explosion', { gain: 0.45, rate: 0.9 + Math.random() * 0.25 }),
    });
  }
  /** co-op: our run skills as team mates should see them; resent on change and every few seconds for late joiners */
  let kitSent = '';
  let kitT = 0;
  const publishKit = (dt: number) => {
    if (!net) return;
    kitT -= dt;
    const s = packKit(progress.runSkills);
    const key = s.join(',');
    if (key === kitSent && kitT > 0) return;
    kitSent = key;
    kitT = 5;
    net.send({ k: 'kit', s, pw: Math.round(progress.abilityPowerMult * (1 + tree.skillPower) * 100) / 100 });
  };

  const castHero = (slot: HeroSlot) => {
    if (!player.alive || progress.pendingPicks > 0 || !heroRt) return;
    if (heroRt.cast(slot, simTime)) {
      myStats.casts += 1;
      shake = Math.max(shake, 0.12);
      net?.send({
        k: 'cast',
        slot,
        x: Math.round(mouseAim.x * 100) / 100,
        z: Math.round(mouseAim.z * 100) / 100,
        yaw: Math.round(player.root.rotation.y * 100) / 100,
        hero: hero.id,
        lv: heroRt.level(slot),
        pw: Math.round(progress.abilityPowerMult * 100) / 100,
        ae: Math.round(progress.mods.aoeRadiusMult * 100) / 100,
      });
    }
  };

  const activateAbility = () => {
    if (!player.alive || progress.pendingPicks > 0) return;
    if (progress.abilityCooldown > 0) return;
    const ability = startAbilityCooldown(progress, simTime);
    audio.playAbility();
    bumpOperativeAnim(player, 'ability');
    castAbility({
      scene,
      fx,
      runtime: abilityRuntime,
      progress,
      ability,
      caster: player,
      squad,
      zombies,
      damageZombie,
      now: simTime,
    });
    shake = Math.max(shake, 0.25);
  };

  const doSelectUpgrade = (index: number) => {
    const card = selectUpgrade(progress, index);
    if (!card) return;
    audio.playLevelUp();
    refreshPlayerMaxHp();
    if (card.heroRank && heroRt) heroRt.bonus[card.heroRank] = progress.heroRankBonus[card.heroRank];
  };

  const doRerollUpgrades = () => {
    if (rerollUpgrades(progress)) audio.playAbility();
  };

  const doLockdownUpgrade = (index: number) => {
    lockdownUpgrade(progress, index);
  };

  const doBanishUpgrade = (index: number) => {
    if (banishUpgrade(progress, index)) audio.playAbility();
  };

  const doSkipUpgrade = () => {
    skipUpgrade(progress);
  };

  let upgradeFocus = 0;

  const updateAimFromMouse = () => {
    const rect = container.getBoundingClientRect();
    ndc.x = ((input.mouse.x - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    ndc.y = -((input.mouse.y - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, hit)) mouseAim.copy(hit);
  };

  /** No cursor on a phone: abilities and H support go to the nearest threat, else ahead of the player. */
  const gyro = new GyroAim();
  let gyroInit = false;
  const updateAimFromTouch = () => {
    const ax = input.moveAxis();
    if (Math.hypot(ax.x, ax.z) > 0.2) lastMoveDir.set(ax.x, 0, ax.z).normalize();
    gyro.start();
    if (gyro.active) {
      // steering-wheel aim: phone rotation turns the aim; auto-aim only snaps near where it points
      if (!gyroInit) {
        gyroInit = true;
        gyro.yaw = player.root.rotation.y;
      }
      gyro.update(1 / 60);
      const dx = Math.sin(gyro.yaw);
      const dz = Math.cos(gyro.yaw);
      let best: ZombieVisual | null = null;
      let bestA = 0.28;
      for (const z of zombies) {
        if (z.hp <= 0) continue;
        const vx = z.root.position.x - player.root.position.x;
        const vz = z.root.position.z - player.root.position.z;
        const d = Math.hypot(vx, vz);
        if (d > 20 || d < 0.01) continue;
        const a = Math.acos(Math.max(-1, Math.min(1, (vx * dx + vz * dz) / d)));
        if (a < bestA) {
          bestA = a;
          best = z;
        }
      }
      if (best) mouseAim.copy(best.root.position).setY(0);
      else mouseAim.set(player.root.position.x + dx * 8, 0, player.root.position.z + dz * 8);
      return;
    }
    const near = findNearestZombie(player.root.position, 18);
    if (near) mouseAim.copy(near.root.position).setY(0);
    else mouseAim.copy(player.root.position).addScaledVector(lastMoveDir, 6).setY(0);
  };

  /** Gamepad: right stick points the aim; auto-aim snaps only near where it points (like gyro). */
  const updateAimFromPad = () => {
    const ax = input.moveAxis();
    if (Math.hypot(ax.x, ax.z) > 0.2) lastMoveDir.set(ax.x, 0, ax.z).normalize();
    const r = input.pad.aim;
    if (!r) {
      const near = findNearestZombie(player.root.position, 18);
      if (near) mouseAim.copy(near.root.position).setY(0);
      else mouseAim.copy(player.root.position).addScaledVector(lastMoveDir, 6).setY(0);
      return;
    }
    const len = Math.hypot(r.x, r.z) || 1;
    const dx = r.x / len;
    const dz = r.z / len;
    let best: ZombieVisual | null = null;
    let bestA = 0.3;
    for (const z of zombies) {
      if (z.hp <= 0) continue;
      const vx = z.root.position.x - player.root.position.x;
      const vz = z.root.position.z - player.root.position.z;
      const d = Math.hypot(vx, vz);
      if (d > 22 || d < 0.01) continue;
      const a = Math.acos(Math.max(-1, Math.min(1, (vx * dx + vz * dz) / d)));
      if (a < bestA) {
        bestA = a;
        best = z;
      }
    }
    if (best) mouseAim.copy(best.root.position).setY(0);
    else mouseAim.set(player.root.position.x + dx * 9, 0, player.root.position.z + dz * 9);
  };

  const onPadConnected = () =>
    notePickup('Oyun kumandası bağlandı', 'Sol çubuk yürü · sağ çubuk nişan · A/B/Y yetenek · X şarjör · LB/RB silah · RT öfke · Start duraklat');
  window.addEventListener('gamepadconnected', onPadConnected);

  let userPaused = false;
  /** co-op pause is shared: everyone freezes, resuming counts 3-2-1 for everyone */
  const netPause = { on: false, by: '', resumeAt: 0 };
  const NET_RESUME_COUNTDOWN = 3;
  const wallSec = () => performance.now() / 1000;
  const applyNetPause = (on: boolean, by: string) => {
    if (on) {
      netPause.on = true;
      netPause.resumeAt = 0;
      netPause.by = by;
    } else if (netPause.on && !netPause.resumeAt) {
      netPause.resumeAt = wallSec() + NET_RESUME_COUNTDOWN;
      netPause.by = by;
    }
  };
  const requestNetPause = (on: boolean) => {
    if (!net) return;
    const by = String(hero.name).slice(0, 24);
    if (isHost) {
      applyNetPause(on, by);
      net.send({ k: 'pause', on, by });
    } else net.send({ k: 'pause', on, by });
  };

  const setPaused = (paused: boolean) => {
    if (netPlay) {
      if (paused !== (netPause.on && !netPause.resumeAt)) requestNetPause(paused);
      return;
    }
    if (!player.alive) {
      userPaused = false;
      return;
    }
    if (progress.pendingPicks > 0) {
      userPaused = false;
      return;
    }
    userPaused = paused;
  };

  const togglePause = (): boolean => {
    if (netPlay) {
      // during the countdown Esc does nothing; otherwise flip the shared pause
      if (netPause.resumeAt) return true;
      requestNetPause(!netPause.on);
      return !netPause.on;
    }
    setPaused(!userPaused);
    return userPaused;
  };

  const handleHotkeys = () => {
    if (userPaused || (netPlay && netPause.on)) return;

    const upgrading = progress.pendingPicks > 0 && progress.choices.length > 0;

    if (upgrading) {
      for (let i = 0; i < 4; i++) {
        const code = `Digit${i + 1}`;
        if (input.keys[code] && !prevKeys[code]) {
          upgradeFocus = i;
          doSelectUpgrade(i);
        }
        prevKeys[code] = !!input.keys[code];
      }
      if (input.keys.KeyR && !prevKeys.KeyR) doRerollUpgrades();
      if (input.keys.KeyL && !prevKeys.KeyL) doLockdownUpgrade(upgradeFocus);
      if (input.keys.KeyB && !prevKeys.KeyB) doBanishUpgrade(upgradeFocus);
      if (input.keys.KeyV && !prevKeys.KeyV) doSkipUpgrade();
      prevKeys.KeyR = !!input.keys.KeyR;
      prevKeys.KeyL = !!input.keys.KeyL;
      prevKeys.KeyB = !!input.keys.KeyB;
      prevKeys.KeyV = !!input.keys.KeyV;
      prevKeys.KeyQ = !!input.keys.KeyQ;
      prevKeys.KeyE = !!input.keys.KeyE;
      return;
    }

    for (let i = 0; i < 8; i++) {
      const code = `Digit${i + 1}`;
      if (input.keys[code] && !prevKeys[code]) equipSlot(i);
      prevKeys[code] = !!input.keys[code];
    }
    const wheel = input.consumeWeaponWheel();
    if (wheel !== 0) cycleSlot(wheel > 0 ? 1 : -1);
    if (input.keys.KeyQ && !prevKeys.KeyQ) castHero('q');
    if (input.keys.KeyE && !prevKeys.KeyE) castHero('e');
    if (input.keys.KeyR && !prevKeys.KeyR) castHero('r');
    if (input.keys.KeyF && !prevKeys.KeyF) {
      if (activateRage(skills, simTime)) {
        audio.playAbility();
        fx.spawnHitRing(player.root.position, 0xef4444);
        shake = Math.max(shake, 0.25);
      }
    }
    if (input.keys.KeyG && !prevKeys.KeyG) {
      if (beginReload(player)) audio.playReload();
    }
    // H: kahramanın ağzı bozuk özel hamlesi
    if (input.keys.KeyH && !prevKeys.KeyH && player.alive) castHero('h');
    prevKeys.KeyH = !!input.keys.KeyH;
    // B: telsizle ateş desteği (imlecin olduğu yere) — destek yeteneği alındıysa
    if (input.keys.KeyB && !prevKeys.KeyB && player.alive) {
      const r = runSkills.callSupport(mouseAim);
      if (r === 'ok') net?.send({ k: 'sup', x: Math.round(mouseAim.x * 100) / 100, z: Math.round(mouseAim.z * 100) / 100 });
      if (r === 'cooldown') notePickup('Destek hazır değil', 'Telsiz hattı meşgul — süre dolunca tekrar dene');
      else if (r === 'notarget') notePickup('Hedef yok', 'İmleci zombilerin üstüne getirip B tuşuna bas');
    }
    prevKeys.KeyB = !!input.keys.KeyB;
    if (input.keys.KeyT && !prevKeys.KeyT) showSkillTree = !showSkillTree;
    if (input.keys.KeyI && !prevKeys.KeyI) showInventory = !showInventory;
    // Quick-use: Z medkit, X shield, C rage stim
    if (input.keys.KeyZ && !prevKeys.KeyZ) useInventoryItem('medkit');
    if (input.keys.KeyX && !prevKeys.KeyX) useInventoryItem('shield_cell');
    if (input.keys.KeyC && !prevKeys.KeyC) useInventoryItem('rage_stim');
    prevKeys.KeyQ = !!input.keys.KeyQ;
    prevKeys.KeyE = !!input.keys.KeyE;
    prevKeys.KeyR = !!input.keys.KeyR;
    prevKeys.KeyF = !!input.keys.KeyF;
    prevKeys.KeyG = !!input.keys.KeyG;
    prevKeys.KeyT = !!input.keys.KeyT;
    prevKeys.KeyI = !!input.keys.KeyI;
    prevKeys.KeyZ = !!input.keys.KeyZ;
    prevKeys.KeyX = !!input.keys.KeyX;
    prevKeys.KeyC = !!input.keys.KeyC;
  };

  let lastT = performance.now();
  let audioUnlocked = false;
  let reviveTimer = 0;

  const setSize = (w: number, h: number) => {
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    postFx.setSize(w, h);
  };
  setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

  // Stop Ctrl+W (zoom is on Ctrl+wheel) from closing the tab mid-run: the browser
  // asks first, and in fullscreen the Keyboard Lock API swallows the shortcut.
  const onBeforeUnload = (e: BeforeUnloadEvent) => {
    xpLedger.flush();
    if (runOver) return;
    e.preventDefault();
    e.returnValue = '';
  };
  window.addEventListener('beforeunload', onBeforeUnload);
  // tab hidden / app minimised: bank XP right away (mobile may kill the page silently)
  const onVisibility = () => {
    if (document.hidden) xpLedger.flush();
  };
  document.addEventListener('visibilitychange', onVisibility);
  const kb = (navigator as Navigator & { keyboard?: { lock?: (k?: string[]) => Promise<void>; unlock?: () => void } }).keyboard;
  const onFsChange = () => {
    if (document.fullscreenElement) void kb?.lock?.(['KeyW', 'KeyT', 'KeyN', 'KeyQ', 'KeyR', 'Tab']).catch(() => undefined);
    else kb?.unlock?.();
  };
  document.addEventListener('fullscreenchange', onFsChange);
  onFsChange();
  const _ind = new THREE.Vector3();
  const getHudState = (): ArenaHudState => {
    const cls = getActiveClass(progress);
    const cdr = Math.min(0.6, progress.mods.abilityCdr);
    const maxCd = cls.ability.cooldown * (1 - cdr);
    const nowMs = performance.now();
    // ---- indicators
    const srcs: IndicatorSrc[] = [];
    for (const sl of rescueSlots) {
      if (sl.status === 'active' && sl.captive) srcs.push({ pos: sl.captive.root.position, color: 0x3cff6a, icon: '✚', label: sl.template.name, timer: sl.timer, urgent: sl.timer < 12 });
    }
    srcs.push(...(isGuest ? netMarkSrcs : modeRt.indicators()), ...powerUps.indicators());
    if (net) {
      if (player.root.getObjectByName('coopRing') === undefined || frameNo % 60 === 0) setCoopRing(player, coopColorOf(net.playerId));
      for (const [id, ally] of netAllies) {
        const name = coopNameOf(id);
        if (ally.alive) {
          srcs.push({ pos: ally.root.position, color: coopColorOf(id), icon: '●', label: name, named: true, y: 2.7 });
        } else {
          const prog = Math.min(1, (reviveProgress.get(id) ?? 0) / PICKUP_SECONDS);
          const near = prog > 0 && ally.root.position.distanceTo(player.root.position) < PICKUP_RADIUS;
          srcs.push({
            pos: ally.root.position,
            color: 0xff4d4d,
            icon: '✚',
            label: near ? `${name} · kaldırılıyor` : `${name} DÜŞTÜ · yanına git`,
            named: true,
            urgent: !near,
            y: 1.2,
            timer: near ? Math.max(0, PICKUP_SECONDS * (1 - prog)) : undefined,
            progress: near ? prog : undefined,
          });
        }
      }
    }
    const cw = renderer.domElement.clientWidth || 1;
    const ch = renderer.domElement.clientHeight || 1;
    const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
    const indicators = srcs.map((src) => {
      _ind.copy(src.pos).setY(src.y ?? 1.4).project(camera);
      let x = (_ind.x * 0.5 + 0.5) * cw;
      let y = (-_ind.y * 0.5 + 0.5) * ch;
      if (_ind.z > 1) {
        x = cw - x;
        y = ch - y;
      }
      const m = 46;
      const on = _ind.z <= 1 && x > m && x < cw - m && y > m + 40 && y < ch - m - 110;
      const cx = cw / 2;
      const cy = ch / 2;
      const ang = Math.atan2(y - cy, x - cx);
      if (!on) {
        const dx = x - cx;
        const dy = y - cy;
        const k = Math.min((cw / 2 - m) / Math.max(1e-3, Math.abs(dx)), (ch / 2 - m - 50) / Math.max(1e-3, Math.abs(dy)));
        x = cx + dx * k;
        y = cy + dy * k;
      }
      const dist = Math.hypot(src.pos.x - player.root.position.x, src.pos.z - player.root.position.z);
      return { x, y, ang, on, color: hex(src.color), icon: src.icon, label: src.label, timer: src.timer, urgent: src.urgent, dist, named: src.named, progress: src.progress };
    });
    const buffs = powerUps.activeList(simTime).map((b) => ({ icon: b.def.icon, name: b.def.name, left: b.left, color: hex(b.def.color) }));
    return {
      support: runSkills.supportHud(),
      subtitle: subtitle && subtitle.until > nowMs ? { text: subtitle.text, who: subtitle.who } : null,
      indicators,
      buffs,
      net: isGuest && net ? net.linkStats() : null,
      pickups: pickupLog.filter((p) => nowMs - p.at < 3500).map((p) => ({ name: p.name, desc: p.desc, age: (nowMs - p.at) / 1000 })),
      heroId: hero.id,
      runSkills: runSkills.hud(),
      heroAbilities: heroRt
        ? (['q', 'e', 'r', 'h'] as HeroSlot[]).map((sl) => ({
            slot: sl.toUpperCase(),
            name: heroRt!.defs[sl].name,
            icon: heroRt!.defs[sl].icon,
            color: heroRt!.defs[sl].color,
            cooldown: heroRt!.cooldowns[sl],
            maxCooldown: heroRt!.maxCooldown(sl),
            level: heroRt!.level(sl),
          }))
        : [],
      weaponSlots: weaponSlots.map((v, i) => {
        const w = weaponByVariant(v);
        const locked = i >= unlockedSlots;
        return { name: w.name, active: i === activeSlot, tier: w.tier ?? 1, variant: v, locked, unlockAt: locked ? slotUnlockLevel(i) : undefined, level: progress.weaponLevels.get(w.id) ?? 0 };
      }),
      heroLevel: heroProg.level,
      weapon: player.weapon.variant ? player.weapon.name : weaponDisplayName(progress, player.weapon.id),
      weaponId: player.weapon.id,
      className: cls.name,
      abilityName: cls.ability.name,
      abilityReady: progress.abilityCooldown <= 0,
      abilityCooldown: progress.abilityCooldown,
      abilityMaxCooldown: maxCd,
      hp: Math.max(0, player.hp),
      maxHp: player.maxHp,
      xp: progress.xp,
      xpToLevel: progress.xpToLevel,
      level: progress.level,
      kills,
      wave,
      combo,
      alive: player.alive,
      pausedForUpgrade: progress.pendingPicks > 0,
      paused: netPlay ? netPause.on && !netPause.resumeAt : userPaused && progress.pendingPicks <= 0 && player.alive,
      pauseCountdown: netPause.on && netPause.resumeAt ? Math.max(0, netPause.resumeAt - wallSec()) : 0,
      pausedBy: netPause.on ? netPause.by : '',
      choices: [...progress.choices],
      unlockedWeapons: listUnlockedWeaponDefs(progress).map((w) => ({ id: w.id, label: weaponUnlockLabel(w.id) })),
      cardCtx: { mods: { ...progress.mods }, abilityPowerMult: progress.abilityPowerMult, masteries: progress.masteries.map((m) => ({ ...m })) },
      pickCounts: progress.pickedIds.reduce<Record<string, number>>((acc, id) => ((acc[id] = (acc[id] ?? 0) + 1), acc), {}),
      modsSummary: [
        `DMG x${progress.mods.damageMult.toFixed(2)}`,
        `FR x${progress.mods.fireRateMult.toFixed(2)}`,
        `CRIT ${(progress.mods.critChance * 100).toFixed(0)}%`,
        progress.mods.lifesteal > 0 ? `LS ${(progress.mods.lifesteal * 100).toFixed(0)}%` : '',
        progress.mods.armorFlat > 0 ? `ARM ${progress.mods.armorFlat}` : '',
        progress.mods.burnChance > 0 ? `BRN ${(progress.mods.burnChance * 100).toFixed(0)}%` : '',
        progress.mods.toxinChance > 0 ? `TXN ${(progress.mods.toxinChance * 100).toFixed(0)}%` : '',
        progress.mods.chillChance > 0 ? `CHL ${(progress.mods.chillChance * 100).toFixed(0)}%` : '',
        progress.evolutions.size > 0 ? `EVO ${progress.evolutions.size}` : '',
      ].filter(Boolean),
      overdrive: progress.overdriveUntil > simTime,
      pierceShots: progress.pierceShots,
      squad: squad.map((s) => ({
        name: s.name,
        hp: Math.max(0, s.hp),
        maxHp: s.maxHp,
        alive: s.alive,
        icon: rosterById((s.rosterId ?? 'ironclad') as 'ironclad').icon,
        classId: s.classId,
      })),
      rescue: getRescueHud(rescueSlots, simTime),
      runTimeSec: simTime,
      inventory: inventory.slots.map((s) => ({
        id: s.itemId,
        name: ITEM_DEFS[s.itemId].name,
        count: s.count,
      })),
      scrap: inventory.scrap,
      shield: skills.shield,
      shieldMax: skills.shieldMax,
      skillPoints: skills.points,
      skills: SKILL_NODES.map((n) => ({
        id: n.id,
        name: n.name,
        description: n.description,
        rank: skills.ranks[n.id] ?? 0,
        maxRank: n.maxRank,
        cost: n.costPerRank,
        canUnlock: canUnlock(skills, n.id),
        column: n.column,
        row: n.row,
      })),
      showSkillTree,
      showInventory,
      raging: isRaging(skills, simTime),
      pickupRadius: effectivePickupRadius(skills),
      ammo: player.ammo,
      magSize: player.weapon.magSize,
      reloading: player.reloading,
      reloadProgress: player.reloading
        ? 1 - player.reloadTimer / Math.max(0.01, player.weapon.reloadTime)
        : 1,
      mission: guestMission(modeRt.hud(missionHud)),
      runOver,
      revivesLeft: modeRt.revivesLeft,
      runStats: snapshotRunStats(),
      mvp: runOver ? mvpCards([{ ...myStats, downs: runStats.downs }, ...teamStats.values()]) : undefined,
      meId: myStats.id,
      maxSquad: MAX_SQUAD_SIZE,
      rerolls: progress.rerolls,
      lockdowns: progress.lockdowns,
      banishes: progress.banishes,
      lockedChoiceIndex: progress.lockedChoiceIndex,
      moveSpeedMult: progress.mods.moveSpeedMult,
      xpMult: progress.mods.xpMult,
      armorFlat: progress.mods.armorFlat,
      critChance: progress.mods.critChance,
      dangerLevel: Math.max(1, wave),
    };
  };

  let frameEma = 16;
  let slowFor = 0;
  let fastFor = 0;
  let frameNo = 0;
  const applyQuality = (q: number) => {
    quality = q;
    try {
      localStorage.setItem('protocol-z-quality-v2', String(q));
    } catch {
      /* ignore */
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY_DPR[q]!));
    setZombieLodScale(QUALITY_LOD[q]!);
    setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    postFx.setTier(q);
    renderer.shadowMap.autoUpdate = q < 1;
    // keep shadows enabled (toggling recompiles every material); just make them cheap
    const size = q === 0 ? 2048 : q >= 3 ? 512 : 1024;
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.setScalar(size);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  };
  // Yükleme/ilk sahne derlemesi takılmaları kaliteyi düşürmesin
  const tuneFrom = performance.now() + 8000;
  let lastDowngrade = 0;
  /** bu oturumda yavaş kaldığı görülen en iyi kademe: oraya otomatik geri çıkma (gidip gelme
   *  her seferinde shader derleyip takılma yapıyordu) */
  let slowCeiling = -1;
  // ~48 fps altı 3 sn sürerse düşür (eskisi 38 fps: 40 fps'te kasan telefon hiç düşmüyordu)
  const SLOW_FRAME_MS = 21;
  const tuneQuality = (frameMs: number) => {
    frameEma += (Math.min(100, frameMs) - frameEma) * 0.05;
    if (performance.now() < tuneFrom) return;
    if (frameEma > SLOW_FRAME_MS) {
      slowFor += frameMs / 1000;
      fastFor = 0;
      if (slowFor > 3 && quality < 3) {
        slowCeiling = Math.max(slowCeiling, quality);
        applyQuality(quality + 1);
        lastDowngrade = performance.now();
        slowFor = 0;
        frameEma = 18;
      }
    } else if (frameEma < 18) {
      // 60 Hz ekranda kare ~16.7 ms: eski eşik (11 ms ≈ 90 fps) telefonda hiç sağlanmıyordu,
      // düşen kalite bir daha geri gelmiyordu
      fastFor += frameMs / 1000;
      slowFor = 0;
      if (fastFor > 8 && quality > 1 && quality - 1 > slowCeiling && performance.now() - lastDowngrade > 30_000) {
        applyQuality(quality - 1);
        fastFor = 0;
      }
    } else {
      slowFor = Math.max(0, slowFor - frameMs / 2000);
      fastFor = 0;
    }
  };

  // -------------------------------------------------------------------------
  // Warm-up: compile every shader, upload every texture/geometry and build the
  // shadow programs behind a loading screen, so nothing hitches the first time
  // a new area, zombie type, mutant, objective or effect shows up.
  // -------------------------------------------------------------------------
  let warming = true;
  const warmEl = document.createElement('div');
  warmEl.className = 'pzWarm';
  warmEl.innerHTML = '<div><b>BÖLGE HAZIRLANIYOR</b><small>Grafikler önbelleğe alınıyor…</small><i></i></div>';
  container.appendChild(warmEl);
  const warmZombies: Array<[string, Awaited<ReturnType<typeof createVrmAvatar>>]> = [];
  const warmKeep = new THREE.Group();
  warmKeep.name = 'warmKeep';
  scene.add(warmKeep);
  const initAllTextures = (root: THREE.Object3D) => {
    const seen = new Set<THREE.Texture>();
    root.traverse((o) => {
      const mats = (o as THREE.Mesh).material;
      if (!mats) return;
      for (const m of Array.isArray(mats) ? mats : [mats]) {
        for (const v of Object.values(m as unknown as Record<string, unknown>)) {
          if (v instanceof THREE.Texture && !seen.has(v)) {
            seen.add(v);
            try {
              renderer.initTexture(v);
            } catch {
              /* ignore */
            }
          }
        }
      }
    });
  };
  const overviewRender = () => {
    // one frame that sees the whole map: uploads all geometry and shadow programs
    const B = ARENA_BOUND + 10;
    const ortho = new THREE.OrthographicCamera(-B, B, B, -B, 1, 400);
    ortho.position.set(0, 150, 0.01);
    ortho.lookAt(0, 0, 0);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, ortho);
  };
  void (async () => {
    const t0 = performance.now();
    try {
      await Promise.race([map.ready, new Promise((r) => setTimeout(r, 15000))]);
      await preloadAvatars();
      // one live instance of every zombie model + type (kept hidden afterwards so
      // their GPU programs/textures stay resident)
      const jobs: Promise<unknown>[] = [];
      let k = 0;
      // two of each kind so the first spawns reuse ready-made avatars
      for (const [kind, look] of Object.entries(ZOMBIE_LOOKS)) {
        for (const id of [...look.pool, ...look.pool].slice(0, Math.max(2, look.pool.length))) {
          const i = k++;
          jobs.push(
            createVrmAvatar({ url: `/avatars/rb/zombie_${id}.glb`, accentColor: 0x6b3f2a, style: 'zombie', targetHeight: 2, showRing: false, zombieKind: kind as ZombieVisual['kind'] })
              .then((a) => {
                a.root.position.set(player.root.position.x + (i % 6) * 1.5 - 4, 0, player.root.position.z + Math.floor(i / 6) * 1.5 + 3);
                warmKeep.add(a.root);
                warmZombies.push([kind, a]);
              })
              .catch(() => undefined),
          );
        }
      }
      // squad / captive operatives (rescue objectives)
      allAvatarUrls().forEach((url, i) => {
        jobs.push(
          createVrmAvatar({ url, accentColor: 0x888888, style: 'operative', showRing: false })
            .then((a) => {
              a.root.position.set(player.root.position.x + i * 1.2 - 4, 0, player.root.position.z - 3);
              warmKeep.add(a.root);
            })
            .catch(() => undefined),
        );
      });
      jobs.push(
        createHookerModel(2.75)
          .then((h) => {
            h.root.position.set(player.root.position.x + 5, 0, player.root.position.z + 5);
            h.anim.update(0.1, 0);
            warmKeep.add(h.root);
          })
          .catch(() => undefined),
      );
      await Promise.all(jobs);
      // effects: fire each primitive once so their materials exist
      const at = player.root.position.clone().add(new THREE.Vector3(0, 0, 4));
      skillFx.explosion(at, 2);
      skillFx.gas(at.x, at.z, 1);
      skillFx.vapor(at, 1);
      skillFx.dustRing(at, 2);
      skillFx.debris(at, 4, 1);
      skillFx.tracer(player.root.position.clone().setY(1.3), at.clone().setY(1));
      skillFx.bolt(player.root.position.clone().setY(1.3), at.clone().setY(1), 0xd8e6ff, 0.06, 0.1, 6);
      skillFx.flame(at.x, at.z, 1);
      fx.spawnBloodBurst(at, 1, 0x7a1010);
      fx.spawnHitRing(at, 0x9a2a1e, 0.1);
      fx.spawnWarnRing(at, 2, 0x9a2a1e, 0.5);
      // radio support vehicles (F-16, helicopter, UAV, cargo plane, bomb): build and
      // compile them now so the first call-in doesn't hitch
      for (const o of runSkills.warmObjects()) {
        o.position.copy(at);
        warmKeep.add(o);
      }
      for (const m of runSkills.warmMaterials()) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), m);
        mesh.position.copy(at);
        warmKeep.add(mesh);
      }
      await renderer.compileAsync(scene, camera);
      initAllTextures(scene);
      overviewRender();
      renderer.render(scene, camera);
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    } catch (err) {
      console.warn('[arena] warm-up failed', err);
    } finally {
      // flush the test effects, hide the warm instances
      skillFx.update(20);
      fx.update(20);
      for (const c of warmKeep.children) c.visible = false;
      for (const [kind, a] of warmZombies) {
        a.root.position.set(0, 0, 0);
        poolZombieAvatar(kind, a);
      }
      warmZombies.length = 0;
      warming = false;
      warmEl.classList.add('off');
      setTimeout(() => warmEl.remove(), 600);
      lastT = performance.now();
      console.info(`[arena] warm-up ${(performance.now() - t0).toFixed(0)} ms`);
    }
  })();

  const animate = (now: number) => {
    if (warming) {
      lastT = now;
      return;
    }
    const frameMs = now - lastT;
    const rawDt = Math.min(0.05, frameMs / 1000);
    lastT = now;
    frameNo++;
    xpLedger.tick(rawDt);
    if (autoQuality && !document.hidden && frameMs > 0 && frameMs < 500) tuneQuality(frameMs);
    // The shadow pass re-renders every skinned zombie. Medium/low refresh it every
    // other frame, very low every third (still smooth at the top-down camera).
    if (quality >= 1) renderer.shadowMap.needsUpdate = frameNo % (quality >= 3 ? 3 : 2) === 0;
    const upgrading = progress.pendingPicks > 0;
    if (upgrading || !player.alive) userPaused = false;
    // co-op never stops the shared world: no pause, and picking an upgrade only shields you
    if (netPlay) userPaused = false;
    // the shield lasts a few seconds per pick — sitting on an unspent upgrade is not god mode
    upgradeShieldT = netPlay && upgrading ? upgradeShieldT + rawDt : 0;
    if (netPlay && upgrading && upgradeShieldT < UPGRADE_SHIELD_SECONDS) player.invuln = Math.max(player.invuln, 0.3);
    if (netPause.on && netPause.resumeAt && wallSec() >= netPause.resumeAt) {
      netPause.on = false;
      netPause.resumeAt = 0;
    }
    const frozen = (!netPlay && (upgrading || userPaused)) || (netPlay && netPause.on) || !!runOver;
    const dt = frozen ? 0 : rawDt * feelScale();
    if (!frozen) simTime += dt;
    const t = simTime;

    if (!audioUnlocked && (input.mouse.down || input.keys.KeyW || input.keys.KeyA || input.keys.KeyS || input.keys.KeyD || input.keys.Space)) {
      audio.resume();
      audioUnlocked = true;
    }

    input.pollPad(progress.pendingPicks > 0 && progress.choices.length > 0 ? 'upgrade' : 'play');
    if (input.touch.active) updateAimFromTouch();
    else if (input.pad.active) updateAimFromPad();
    else updateAimFromMouse();
    handleHotkeys();

    if (frozen) {
      billboardHealthBars(healthBars, camera);
      postFx.render(dt);
      // keep talking to the team while the result screen is up (the end of the run must reach them)
      if (net) netPublish(rawDt);
      return;
    }

    tickProgressTimers(progress, dt, simTime);
    tickSkillTree(skills, dt, simTime);

    const rescueEvents = netPlay ? NO_RESCUE_EVENTS : tickRescueSystem({
      slots: rescueSlots,
      simTime,
      dt,
      scene,
      player,
      squad,
      colliders,
      healthBars,
      bound: ARENA_BOUND,
    });
    if (rescueEvents.spawned || rescueEvents.retrying) {
      audio.playLevelUp();
      shake = Math.max(shake, 0.2);
    }
    if (rescueEvents.rescued) {
      audio.playGem();
      shake = Math.max(shake, 0.3);
      pendingMissionRescue = true;
      const joined = squad[squad.length - 1];
      if (joined && !joined.isPlayer) {
        void attachVrmToOperative(joined, joined.gender).then((avatar) => {
          if (!avatar) joined.proxy.visible = true;
        });
      }
    }
    if (rescueEvents.failed) {
      audio.playPlayerHurt();
    }

    waveTimer += dt;
    comboTimer = Math.max(0, comboTimer - dt);
    if (comboTimer <= 0) combo = 0;
    if (isGuest) {
      waveTimer = 0; // wave / spawns come from the host
    } else if (modeRt.ownsSpawning) {
      // horde mode: the mode runtime drives waves; keep scaling/HUD in sync
      wave = Math.max(1, modeRt.hordeWave);
      waveTimer = 0;
    } else if (!hordeWarned && waveTimer > 45 - HORDE_WARN_SECONDS && isHordeWave(wave + 1)) {
      // heads-up before the horde arrives
      hordeWarned = true;
      missionRuntime.banner = '⚠ HORDE GELİYOR — HAZIRLAN!';
      missionRuntime.bannerUntil = simTime + HORDE_WARN_SECONDS;
      audio.playAbility();
      shake = Math.max(shake, 0.2);
    } else if (waveTimer > 45) {
      waveTimer = 0;
      wave += 1;
      hordeWarned = false;
      spawnBudget = Math.round(waveBudget(wave) * diff.count * modeRt.spawnMul * coopScale().count);
      shake = Math.max(shake, 0.3);
      const wk = waveKindForLevel(wave);
      hordeActive = isHordeWave(wave);
      if (hordeActive) {
        hordeAngle = Math.random() * Math.PI * 2;
        missionRuntime.banner = `DALGA ${wave}: HORDE SALDIRISI — ${spawnBudget} ZOMBİ`;
        missionRuntime.bannerUntil = simTime + 4.5;
        audio.playAbility();
        shake = Math.max(shake, 0.5);
      } else if (wk === 'elite_super') {
        missionRuntime.banner = `DALGA ${wave}: ELİT SÜPER`;
        missionRuntime.bannerUntil = simTime + 3.8;
      } else {
        missionRuntime.banner = `DALGA ${wave}`;
        missionRuntime.bannerUntil = simTime + 2.2;
      }
    }
    // Spawn director: alive target ramps from ~6 to full pressure over 2.5 min, and the
    // wave budget trickles in (it used to dump one zombie per frame = a wall at once).
    if (hordeActive && spawnBudget <= 0) hordeActive = false;
    const aliveTarget = Math.min(maxZombies(), directorAliveTarget(simTime, wave, diff.count * coopScale().count, modeRt.spawnMul));
    spawnAcc = Math.min(3, spawnAcc + dt * spawnRate(simTime, wave, hordeActive));
    if (!isGuest && dt > 0) {
      const runMin = simTime / 60;
      pressure.update(dt, { simTime, alive: zombies.length, target: aliveTarget, heroHp: player.alive ? player.hp / Math.max(1, player.maxHp) : 0 });
      // giant bosses on their own clock (they are the 10 new ones; classic bosses still come with waves)
      giantT += dt;
      if (giantT >= giantBossInterval(runMin)) {
        const alive = zombies.filter((z) => z.hp > 0 && typeOf(z)?.tier === 'boss').length;
        const def = alive < giantBossCap(runMin) ? pickGiantBoss(runMin, lastGiant) : null;
        if (def) {
          giantT = 0;
          lastGiant = def.id;
          spawnZombie(def.base, true, undefined, def);
        } else giantT -= 20;
      }
    }
    if (!modeRt.ownsSpawning && spawnBudget > 0 && spawnAcc >= 1 && zombies.length < Math.min(maxZombies(), aliveTarget + aliveSlack(wave, hordeActive))) {
      spawnAcc -= 1;
      spawnBudget -= 1;
      const kind = pickWaveSpawnKind(wave, spawnBudget, hordeActive);
      if (mission.mode === 'defense' && Math.random() < 0.45) {
        const a = Math.random() * Math.PI * 2;
        const c = map.anchors.core;
        spawnZombie(kind, true, { x: c.x + Math.cos(a) * 32, z: c.z + Math.sin(a) * 32 });
      } else spawnZombie(kind);
    }
    if (!isGuest) modeRt.update(dt, kills);
    for (const kind of powerUps.update(dt, simTime, player.root.position, () => {
      for (let tries = 0; tries < 8; tries++) {
        const a = Math.random() * Math.PI * 2;
        const d = 14 + Math.random() * 16;
        const x = THREE.MathUtils.clamp(player.root.position.x + Math.cos(a) * d, -ARENA_BOUND + 4, ARENA_BOUND - 4);
        const z = THREE.MathUtils.clamp(player.root.position.z + Math.sin(a) * d, -ARENA_BOUND + 4, ARENA_BOUND - 4);
        const r = resolveCircleAabbs(x, z, 1.2, colliders);
        if (Math.abs(r.x - x) + Math.abs(r.z - z) < 0.05) return { x, z };
      }
      return null;
    })) {
      const def = POWER_DEFS[kind];
      notePickup(def.name, def.desc);
      audio.playLevelUp();
      if (kind === 'heal') {
        for (const op of squad) {
          if (!op.alive) continue;
          op.hp = op.maxHp;
          op.healthBar.setRatio(1);
        }
      } else if (kind === 'magnet') magnetAllUntil = simTime + 4;
    }
    if (modeRt.outcome && !runOver) {
      xpLedger.flush();
      runOver = modeRt.outcome;
      runStats.won = runOver.won;
    }

    lodFrame += 1;
    beginZombieLodFrame(QUALITY_POSES[quality]!);
    beginZombieVrmAttachBudget(1);
    rebuildZombieHash();

    for (const op of squad) {
      op.fireCooldown = Math.max(0, op.fireCooldown - dt);
      op.invuln = Math.max(0, op.invuln - dt);
      op.muzzleLight.intensity = THREE.MathUtils.lerp(op.muzzleLight.intensity, 0, dt * 16);
      if (tickReload(op, dt) && op.isPlayer) audio.playWeaponSwitch();
      if (op.alive) op.healthBar.setRatio(op.hp / op.maxHp);
    }

    if (player.alive) {
      for (const ally of squad) {
        if (ally.alive || ally.isPlayer || ally.root.userData.netPlayer) continue;
        if (ally.root.position.distanceTo(player.root.position) < 4) {
          ally.hp = Math.min(ally.maxHp, ally.hp + dt * 25);
          if (ally.hp >= ally.maxHp * 0.35) {
            ally.alive = true;
            setOperativeDead(ally, false);
            ally.invuln = 1.2;
            ally.healthBar.setVisible(true);
          }
        }
      }
    } else {
      reviveTimer += dt;
      let pickedUp = false;
      if (netPlay && !runOver) {
        // co-op: a living team mate standing next to you picks you up (no revive spent)
        const down = tickDowned({ pickup: pickupT, teamDown: teamDownT }, dt, player.root.position.x, player.root.position.z, netTarget.values());
        pickupT = down.pickup;
        teamDownT = down.teamDown;
        pickedUp = down.pickedUp;
        if (modeRt.revivesLeft <= 0 && !pickedUp) {
          // out of revives: stay down and wait for the team; the host ends the run when everyone is down
          reviveTimer = Math.min(reviveTimer, 4);
          if (reviveTimer >= 4) {
            missionRuntime.banner = down.near ? 'KALDIRILIYORSUN…' : 'DÜŞTÜN — bir takım arkadaşın yanına gelirse kalkarsın';
            missionRuntime.bannerUntil = simTime + 0.5;
          }
          if (isHost && down.wiped) modeRt.fail('Tüm tim düştü.');
        }
      }
      if (pickedUp) {
        pickupT = 0;
        reviveTimer = 0;
        player.alive = true;
        player.hp = player.maxHp * 0.4;
        setOperativeDead(player, false);
        player.invuln = 2;
        player.healthBar.setVisible(true);
        player.healthBar.setRatio(player.hp / player.maxHp);
        fx.spawnHitRing(player.root.position, 0x7cffb2);
      } else if (reviveTimer > 4 && !runOver && !modeRt.tryRevive()) {
        if (!netPlay) modeRt.fail('Tüm dirilme hakların bitti.');
      } else if (reviveTimer > 4 && !runOver) {
        reviveTimer = 0;
        player.alive = true;
        player.hp = player.maxHp * 0.45;
        setOperativeDead(player, false);
        player.invuln = 2;
        player.healthBar.setVisible(true);
        player.healthBar.setRatio(player.hp / player.maxHp);
      }
    }

    const moveMul = runtimeMods().moveSpeedMult * (isRaging(skills, simTime) ? 1.12 : 1) * heroBuffs(player).move;
    const axis = input.moveAxis();
    const moving = player.alive && Math.hypot(axis.x, axis.z) > 0.01 && !operativePinned(player, nowSec);
    if (moving) {
      applyMoveWithCollision(
        player.root,
        axis.x * player.moveSpeed * moveMul * dt,
        axis.z * player.moveSpeed * moveMul * dt,
        PLAYER_RADIUS,
      );
      audio.playFootstep();
    }

    // Magnet / pickup radius loot vacuum
    const magnetR = effectivePickupRadius(skills);
    for (let i = worldItems.length - 1; i >= 0; i--) {
      const item = worldItems[i]!;
      updateWorldItem(item, dt);
      if (player.alive) {
        const d = item.mesh.position.distanceTo(player.root.position);
        if (d < magnetR) {
          tmp.copy(player.root.position).sub(item.mesh.position).normalize().multiplyScalar(dt * (10 + (magnetR - d) * 2));
          item.mesh.position.add(tmp);
        }
        if (d < 1.3) {
          pickupWorldItem(item);
          worldItems.splice(i, 1);
          continue;
        }
      }
      item.life -= dt;
      if (item.life <= 0) {
        scene.remove(item.mesh);
        worldItems.splice(i, 1);
        continue;
      }
      item.mesh.visible = item.life > LOOT_BLINK || Math.sin(item.life * 14) > -0.3;
    }

    if (player.alive) {
      const playerTarget = findNearestZombie(player.root.position, player.weapon.range);
      if (playerTarget) faceToward(player.root, playerTarget.root.position.x, playerTarget.root.position.z);
      else faceToward(player.root, mouseAim.x, mouseAim.z);
    }
    // an escorted vehicle is solid: step out of its way
    const veh = isGuest ? (netTruck ? [netTruck.position.x, netTruck.position.z, netTruck.rotation.y] : null) : modeRt.vehiclePose();
    if (veh) {
      for (const op of squad) {
        if (op !== player && op.root.userData.netPlayer) continue; // other players' heroes are placed by their owners
        const q = pushOutOfTruck(op.root.position.x, op.root.position.z, PLAYER_RADIUS, veh[0]!, veh[1]!, veh[2]!);
        if (q) applyMoveWithCollision(op.root, q.x - op.root.position.x, q.z - op.root.position.z, PLAYER_RADIUS);
      }
    }
    sanitizeObject3D(player.root);
    animateOperative(player, t, dt, moving, true);
    if (player.alive) tryAutoFire(player, mouseAim);

    // 7 ally formation slots for full 8-rifle fireteam
    const formSlots: Array<{ right: number; forward: number }> = [
      { right: 2.6, forward: -0.6 },
      { right: -2.6, forward: -0.6 },
      { right: 4.2, forward: -1.6 },
      { right: -4.2, forward: -1.6 },
      { right: 1.4, forward: -3.2 },
      { right: -1.4, forward: -3.2 },
      { right: 0, forward: -4.6 },
    ];
    // Formation axes from player facing (fallback world if idle)
    tmp.set(0, 0, 1).applyQuaternion(player.root.quaternion);
    tmp.y = 0;
    if (tmp.lengthSq() < 1e-4) tmp.set(0, 0, 1);
    tmp.normalize();
    const forwardX = tmp.x;
    const forwardZ = tmp.z;
    const rightX = forwardZ;
    const rightZ = -forwardX;

    for (let i = 1; i < squad.length; i++) {
      const ally = squad[i]!;
      const remote = ally.root.userData.netPlayer as string | undefined;
      if (remote) {
        driveNetAlly(ally, remote, dt, t + i);
        // revive progress as their client counts it: someone alive standing close
        if (ally.alive) reviveProgress.delete(remote);
        else {
          const near = player.alive && ally.root.position.distanceTo(player.root.position) < PICKUP_RADIUS;
          const cur = reviveProgress.get(remote) ?? 0;
          const next = near ? Math.min(PICKUP_SECONDS, cur + dt) : Math.max(0, cur - dt * 0.5);
          // I stood there long enough to pick them up
          if (near && cur < PICKUP_SECONDS && next >= PICKUP_SECONDS) myStats.revives += 1;
          reviveProgress.set(remote, next);
        }
        continue;
      }
      if (!ally.alive) continue;
      const slot = formSlots[i - 1] ?? formSlots[formSlots.length - 1]!;
      const tx = player.root.position.x + rightX * slot.right + forwardX * slot.forward;
      const tz = player.root.position.z + rightZ * slot.right + forwardZ * slot.forward;
      const dx = tx - ally.root.position.x;
      const dz = tz - ally.root.position.z;
      const dist = Math.hypot(dx, dz);
      let allyMoving = false;
      // Dead-zone so allies don't jitter/slide when already in formation
      if (dist > 0.55) {
        const step = Math.min(dist, ally.moveSpeed * (dist > 4 ? 1.15 : 0.95) * heroBuffs(ally).move * dt);
        applyMoveWithCollision(ally.root, (dx / dist) * step, (dz / dist) * step, PLAYER_RADIUS);
        allyMoving = dist > 0.7;
        // Face travel direction while catching up
        if (dist > 1.2) faceToward(ally.root, tx, tz);
      }
      sanitizeObject3D(ally.root);
      animateOperative(ally, t + i, dt, allyMoving, true);
      tryAutoFire(ally, null);
    }

    nowSec = performance.now() / 1000;
    zombieCtx.nowSec = nowSec;
    for (const op of squad) tickOperativeSlow(op, nowSec);

    if (isGuest) applyNetWorld(dt, t);
    if (net && resume) tickResume(rawDt);
    if (net && !runOver) {
      // connection trouble is shown until it clears (the match keeps its seat for us)
      const hostAway = isGuest && net.roster?.players.some((p) => p.playerId === net.roster!.hostPlayerId && !p.connected);
      if (!net.link) {
        missionRuntime.banner = 'BAĞLANTI KOPTU — yeniden bağlanılıyor…';
        missionRuntime.bannerUntil = simTime + 0.5;
      } else if (hostAway) {
        missionRuntime.banner = 'ODA SAHİBİNİN BAĞLANTISI KOPTU — geri dönmesi bekleniyor…';
        missionRuntime.bannerUntil = simTime + 0.5;
      }
    }
    if (!isGuest && dt > 0) tickTraitQueue(nowSec);
    const statusKills: ZombieVisual[] = [];
    for (const z of zombies) {
      if (z.hp <= 0 || isGuest) continue;
      z.attackCooldown = Math.max(0, z.attackCooldown - dt);
      z.skillCooldown = Math.max(0, z.skillCooldown - dt);
      updateZombieHurtFlash(z, dt);
      const statusTick = tickZombieStatuses(z, dt);
      if (statusTick.damage > 0) {
        z.hp -= statusTick.damage;
        z.healthBar.setRatio(z.hp / Math.max(1, z.maxHp));
        z.healthBar.setVisible(true);
        if (statusTick.tint != null) {
          fx.spawnDamageNumber(z.root.position, statusTick.damage, { style: 'enemy' });
          fx.spawnHitRing(z.root.position, statusTick.tint, 0.16);
        }
        if (z.hp <= 0) {
          statusKills.push(z);
          continue;
        }
      }
      z.healthBar.setRatio(z.hp / Math.max(1, z.maxHp));

      let targetOp: OperativeVisual | null = null;
      let bestD = Infinity;
      for (const op of squad) {
        if (!op.alive) continue;
        const d = z.root.position.distanceTo(op.root.position);
        if (d < bestD) {
          bestD = d;
          targetOp = op;
        }
      }
      if (!targetOp) {
        const idleLod = zombieVrmLod(z, player.root.position.x, player.root.position.z, lodFrame);
        if (idleLod === 'full' || idleLod === 'reduced') requestZombieVrm(z);
        animateZombieWalk(z, t, dt, false, idleLod);
        continue;
      }

      tickZombiePassive(z, dt, bestD, zombieCtx);
      if (dt > 0 && z.root.userData.ztype) tickZombieTraits(z, dt, zombieCtx);
      tmp.copy(targetOp.root.position).sub(z.root.position);
      tmp.y = 0;
      let dist = tmp.length();
      if (dist < 0.85) {
        if (dist < 1e-4) {
          tmp.set(Math.cos(z.root.rotation.y), 0, Math.sin(z.root.rotation.y));
          dist = 1;
        }
        const push = ((0.85 - dist) / dist) * 0.55;
        applyMoveWithCollision(z.root, -tmp.x * push, -tmp.z * push, ZOMBIE_RADIUS);
        tmp.copy(targetOp.root.position).sub(z.root.position);
        tmp.y = 0;
        dist = tmp.length();
      }

      const engageRange = engageRangeFor(z.kind);
      const spawning = ((z.root.userData.spawnUntil as number | undefined) ?? 0) > simTime;
      const zPan = Math.max(-1, Math.min(1, (z.root.position.x - player.root.position.x) / 24));
      const startAttack = (skill: ReturnType<typeof chooseZombieSkill>) => {
        faceToward(z.root, targetOp!.root.position.x, targetOp!.root.position.z);
        const seg = beginZombieAttack(z, skill, targetOp!.root.position);
        queueZombieAnim(z, { kind: 'act', seg, dur: z.attackDuration, priority: 2 });
        telegraphZombieSkill(z, fx);
        if (skill === 'hook') hookTelegraph(z, scene);
        audio.playZombie(z.kind, 'attack', zPan);
      };
      let chasing = false;
      if (spawning) {
        // climbing out of the ground
      } else if (z.attackAnim <= 0) {
        const ranged = rangedSkillFor(z, dist);
        if (ranged) startAttack(ranged);
        else if (dist > engageRange) {
          chasing = true;
          tmp.normalize();
          const sp = z.speed * frenzyMul(z, nowSec);
          // around walls: follow the nav field when the straight line is clearly not the way
          let steered = false;
          if (nav && dist > 4) {
            const zp = z.root.position;
            const path = nav.distanceAt(zp.x, zp.z);
            if (!(path <= (dist / nav.cell) * 1.25 + 1.5) && nav.steer(zp.x, zp.z, navSteer)) {
              tmp.set(navSteer.x, 0, navSteer.z);
              steered = true;
            }
          }
          applyMoveWithCollision(z.root, tmp.x * sp * dt, tmp.z * sp * dt, ZOMBIE_RADIUS);
          if (steered) faceToward(z.root, z.root.position.x + tmp.x, z.root.position.z + tmp.z);
          else faceToward(z.root, targetOp.root.position.x, targetOp.root.position.z);
          if (Math.random() < dt * moanChanceFor(z.kind)) audio.playZombie(z.kind, 'idle', zPan);
        } else if (z.attackCooldown <= 0) startAttack(chooseZombieSkill(z));
      }
      if (z.attackAnim > 0) {
        if (z.activeSkill !== 'charge' && z.activeSkill !== 'leap' && z.attackAnim < 0.4) {
          faceToward(z.root, targetOp.root.position.x, targetOp.root.position.z);
        }
        tickZombieAttack(z, targetOp, dt, zombieCtx);
        if (z.hp <= 0) {
          statusKills.push(z);
          continue;
        }
      }

      sanitizeObject3D(z.root);
      const lod = zombieVrmLod(z, player.root.position.x, player.root.position.z, lodFrame);
      if (lod === 'full' || lod === 'reduced') requestZombieVrm(z);
      animateZombieWalk(z, t, dt, chasing, lod);
    }
    for (const z of statusKills) killZombie(z);

    rebuildZombieHash();

    tickAcidSpits(acidSpits, dt, squad, hazards, (op, amount, from) => void damageOperative(op, amount, from), fx);
    hazards.tick(dt, squad, (op, amount) => void damageOperative(op, amount, op.root.position, true), nowSec);
    tickHooks(dt, {
      scene,
      squad,
      damageOperative: (op, amount, from) => damageOperative(op, amount, from),
      move: applyMoveWithCollision,
      onHooked: (op) => {
        operativeAction(op, 'knockdown');
        breakGrab(op);
        if (op.isPlayer) shake = Math.max(shake, 0.4);
      },
      blood: (p) => fx.spawnBloodBurst(p, 1, 0x991111),
    });
    tickZombieCorpses(corpses, dt);

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]!;
      b.life -= dt;
      b.mesh.position.addScaledVector(b.vel, dt);

      let hitZ: ZombieVisual | null = null;
      zombieHash.query(b.mesh.position.x, b.mesh.position.z, ZOMBIE_HIT_QUERY_R, zombieQuery);
      for (let qi = 0; qi < zombieQuery.length; qi++) {
        const z = zombieQuery[qi]!;
        if (z.hp <= 0) continue;
        const hitRadius = hitRadiusFor(z.kind);
        const dx = z.root.position.x - b.mesh.position.x;
        const dy = 1.1 - b.mesh.position.y;
        const dz = z.root.position.z - b.mesh.position.z;
        if (dx * dx + dy * dy + dz * dz < hitRadius * hitRadius) {
          hitZ = z;
          break;
        }
      }

      const propHit = !hitZ && (b.owner.isPlayer || (!isGuest && !ownsHits(b.owner))) && interact.hitBullet(b.mesh.position, b.damage, simTime);
      const blocked =
        propHit ||
        b.pierce <= 0 &&
        nearbyBoxes(b.mesh.position.x, b.mesh.position.z, 0.5, colliders).some((box) => {
          const p = b.mesh.position;
          return p.x >= box.minX && p.x <= box.maxX && p.z >= box.minZ && p.z <= box.maxZ && p.y < 3.5;
        });

      if (hitZ || blocked || b.life <= 0 || b.mesh.position.y < 0) {
        if (hitZ) {
          hitPos.copy(b.mesh.position);
          tmp.copy(b.vel).normalize();
          damageZombie(hitZ, b.damage, hitPos, tmp, {
            weaponId: b.owner.weapon.id,
            fromPlayer: b.owner.isPlayer,
            cosmetic: ownsHits(b.owner),
          });
          bulletImpact(b, hitPos, hitZ, tmp);
          if (b.pierce > 0) {
            b.pierce -= 1;
            continue;
          }
        } else if (b.fx?.impact === 'explosive') {
          hitPos.copy(b.mesh.position).setY(0.3);
          bulletImpact(b, hitPos, null, tmp.copy(b.vel).normalize());
        }
        scene.remove(b.mesh);
        bullets.splice(i, 1);
      }
    }

    interact.update(simTime);
    // dev-only handle for headless smoke tests (stripped from production builds)
    if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as Record<string, unknown>).__arena = { zombies, damageZombie, interact, player, spawnZombie, simTime };
    threatT -= rawDt;
    if (threatT <= 0) {
      threatT = 0.4;
      // music intensity: zombies close to me, bosses, low health
      let near = 0;
      let boss = 0;
      const px = player.root.position.x;
      const pz = player.root.position.z;
      for (const z of zombies) {
        if (z.hp <= 0) continue;
        const d2 = (z.root.position.x - px) ** 2 + (z.root.position.z - pz) ** 2;
        if (d2 < 16 * 16) near++;
        if ((z.kind === 'boss' || z.kind === 'hooker' || typeOf(z)?.tier === 'boss') && d2 < 45 * 45) boss = 1;
      }
      const low = player.alive && player.hp / Math.max(1, player.maxHp) < 0.35 ? 0.2 : 0;
      audio.setThreat(runOver ? 0 : Math.min(1, near / 28 + boss * 0.55 + low + (hordeActive ? 0.15 : 0)));
    }
    gibs.update(dt);
    atmosphere.update(dt, simTime);
    abilityRuntime.update(dt, zombies, damageZombie);
    heroRt?.update(dt, simTime);
    coopMirror?.update(dt, simTime);
    advanceReactionClock(dt);
    navT -= dt;
    if (nav && navT <= 0) {
      navT = 0.35;
      const src: { x: number; z: number }[] = [];
      for (const op of squad) if (op.alive) src.push({ x: op.root.position.x, z: op.root.position.z });
      if (src.length) nav.flood(src);
    }
    modeRt.localTick(dt);
    publishKit(dt);
    runSkills.update(dt, moving);
    for (let i = beams.length - 1; i >= 0; i--) {
      const bm = beams[i]!;
      bm.life -= dt;
      if (bm.life <= 0) {
        scene.remove(bm.line);
        bm.line.geometry.dispose();
        beams.splice(i, 1);
      }
    }

    for (let i = gems.length - 1; i >= 0; i--) {
      const gem = gems[i]!;
      gem.life -= dt;
      if (gem.life <= 0) {
        scene.remove(gem.mesh);
        gems.splice(i, 1);
        continue;
      }
      gem.mesh.visible = gem.life > LOOT_BLINK || Math.sin(gem.life * 14) > -0.3;
      gem.mesh.rotation.y += dt * 0.6;
      gem.mesh.position.y = 0.3;
      if (player.alive) {
        const d = gem.mesh.position.distanceTo(player.root.position);
        const vac = magnetAllUntil > simTime;
        if ((d < 5 || vac) && d > 0.05) {
          if (vac) gem.life = Math.max(gem.life, 5);
          tmp.copy(player.root.position).sub(gem.mesh.position);
          if (tmp.lengthSq() > 1e-6) {
            tmp.normalize().multiplyScalar(dt * (vac ? 30 : 8 + (5 - d) * 3));
            gem.mesh.position.add(tmp);
          }
        }
        if (d < 1.4) {
          gainXp(gem.xp * (1 + Math.min(combo, 10) * 0.05));
          modeRt.onSampleCollected();
          audio.playGem();
          scene.remove(gem.mesh);
          if (!sampleHintShown) {
            sampleHintShown = true;
            notePickup('Zombi Numunesi', 'Tecrübe verir · bar dolunca seviye atlar, yeni yetenek seçersin');
          }
          gems.splice(i, 1);
          continue;
        }
      }
    }

    for (let i = bloodDecals.length - 1; i >= 0; i--) {
      const d = bloodDecals[i]!;
      d.life -= dt;
      if (d.life < 2) (d.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, d.life / 2) * 0.85;
      if (d.life <= 0) {
        scene.remove(d.mesh);
        (d.mesh.material as THREE.Material).dispose();
        bloodDecals.splice(i, 1);
      }
    }

    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i]!;
      f.life -= dt;
      (f.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, f.life / 0.07);
      f.mesh.scale.setScalar(((f.mesh.userData.base as number) ?? 1) * (1 + (0.07 - f.life) * 10));
      if (f.life <= 0) {
        scene.remove(f.mesh);
        const fm = f.mesh.material as THREE.MeshBasicMaterial;
        if (flashMatPool.length < 48) flashMatPool.push(fm);
        else fm.dispose();
        flashes.splice(i, 1);
      }
    }

    fx.update(dt);
    skillFx.update(dt);
    billboardHealthBars(healthBars, camera);

    map.update(dt, t, player.root.position);
    map.core.rotation.y += dt * 0.65;
    map.ring.rotation.z += dt * 0.45;
    map.ring2.rotation.z -= dt * 0.3;
    map.ring.scale.setScalar(1 + Math.sin(t * 2.2) * 0.04);
    map.alarm.intensity = 1.6 + Math.sin(t * 3.5) * 1.1;
    map.coreGlow.intensity = 2.8 + Math.sin(t * 2) * 0.6;

    missionHud = tickMission({
      runtime: missionRuntime,
      wave,
      dt,
      simTime,
      playerX: player.root.position.x,
      playerZ: player.root.position.z,
      squadSize: squad.length,
      justKilled: pendingMissionKill,
      justRescued: pendingMissionRescue,
    });
    pendingMissionKill = false;
    pendingMissionRescue = false;

    sun.position.set(player.root.position.x + sunOff.x, sunOff.y, player.root.position.z + sunOff.z);
    sun.target.position.copy(player.root.position);
    sun.target.updateMatrixWorld();
    // shadow refresh cadence is decided at the top of animate (quality tiers);
    // forcing needsUpdate here would re-render the shadow pass every frame.

    // Zoom: mouse wheel / +/- 
    const zd = input.consumeZoomDelta();
    if (zd) {
      camZoom = THREE.MathUtils.clamp(camZoom + zd, CAM_ZOOM_MIN, CAM_ZOOM_MAX);
      camZoomSaveAt = performance.now() + 600;
    }
    if (camZoomSaveAt && performance.now() > camZoomSaveAt) {
      camZoomSaveAt = 0;
      saveCamZoom();
    }
    const camH = 24 * camZoom;
    const camBack = 17 * camZoom;

    shake = Math.max(0, shake - dt * 1.8);
    const sx = shake > 0.01 ? (Math.random() - 0.5) * shake * 1.2 : 0;
    const sz = shake > 0.01 ? (Math.random() - 0.5) * shake * 1.2 : 0;
    camTarget.set(player.root.position.x + sx * 0.3, 0.4, player.root.position.z + sz * 0.3);
    camPos.set(player.root.position.x + 0.2 + sx, camH, player.root.position.z + camBack + sz);
    camera.position.lerp(camPos, 1 - Math.exp(-3.4 * dt));
    camera.lookAt(camTarget);
    if (net) netPublish(rawDt);

    // Ambient top-up toward the director's alive target (see spawn director above)
    if (!modeRt.ownsSpawning && zombies.length < aliveTarget && Math.random() < dt * ambientRate(simTime, wave)) {
      const r = Math.random();
      spawnZombie(
        r > 0.94
          ? 'tank'
          : r > 0.86
            ? 'screamer'
            : r > 0.76
              ? 'runner'
              : r > 0.68
                ? 'acid'
                : 'grunt',
      );
    }

    updateSeeThrough();
    // named zombie types: gear follows the bones, wisps / halos turn (host and guests alike)
    for (const z of zombies) if (z.root.userData.typeDeco && z.hp > 0) updateTypeDeco(z, simTime);
    // a hidden tab that still hosts a co-op world keeps simulating (see preview.ts) but has nothing to draw
    if (!document.hidden) postFx.render(dt);
  };

  const onClick = () => {
    renderer.domElement.focus();
    audio.resume();
  };
  container.addEventListener('pointerdown', onClick);

  return {
    scene,
    camera,
    renderer,
    setSize,
    animate,
    getWeaponName: () => player.weapon.name,
    /** dev (?god=1): hit the player (god mode scales it by 0.02, so pass a big number) */
    /** dev (?god=1): grant XP (opens the level-up picker) */
    devGainXp: (amount: number): void => {
      if (DEV_GOD) gainXp(amount);
    },
    hostsLiveWorld: () => isHost && !runOver && !!net && !net.ended,
    /** dev: co-op link numbers (guest) */
    devNetStats: () => ({ ...netPredStats, ...(net?.linkStats() ?? { delayMs: 0, jitterMs: 0 }), hostProtocol: net?.hostProtocol ?? 0, pending: netPending.size }),
    devPlayerRoot: () => player.root,
    /** dev (?god=1): spawn `n` ordinary zombies around the player (perf / net tests) */
    devSpawn: (n: number): number => {
      if (DEV_GOD) for (let i = 0; i < n; i++) spawnZombie(i % 5 === 0 ? 'runner' : 'grunt', true, undefined, null);
      return zombies.length;
    },
    devHurtPlayer: (amount: number): void => {
      if (DEV_GOD) damageOperative(player, amount, player.root.position.clone());
    },
    /** dev (?god=1): jump to the objective marker with this label */
    devGoto: (label: string): boolean => {
      const src = DEV_GOD ? modeRt.indicators().find((i) => i.label === label) : undefined;
      if (!src) return false;
      player.root.position.set(src.pos.x, 0, src.pos.z);
      return true;
    },
    getHudState,
    getRunSummary: (): RunSummary => ({
      kills,
      wave,
      level: progress.level,
      runTimeSec: simTime,
    }),
    selectUpgrade: doSelectUpgrade,
    rerollUpgrades: doRerollUpgrades,
    lockdownUpgrade: doLockdownUpgrade,
    banishUpgrade: doBanishUpgrade,
    skipUpgrade: doSkipUpgrade,
    activateAbility,
    unlockSkillNode: (id: SkillId) => {
      if (unlockSkill(skills, id)) {
        audio.playLevelUp();
        refreshPlayerMaxHp();
      }
    },
    useItem: useInventoryItem,
    toggleSkillTree: () => {
      showSkillTree = !showSkillTree;
    },
    toggleInventory: () => {
      showInventory = !showInventory;
    },
    setPaused,
    togglePause,
    getCamZoom: () => camZoom,
    setCamZoom: (z: number) => {
      camZoom = THREE.MathUtils.clamp(z, CAM_ZOOM_MIN, CAM_ZOOM_MAX);
      saveCamZoom();
    },
    getGraphics: () => ({ auto: autoQuality, tier: quality }),
    setGraphics: (g: { auto: boolean; tier?: number }) => {
      autoQuality = g.auto;
      try {
        localStorage.setItem('protocol-z-quality-auto', g.auto ? '1' : '0');
      } catch {
        /* ignore */
      }
      if (g.tier !== undefined && g.tier >= 0 && g.tier <= 3) applyQuality(g.tier);
    },
    getAudioBusLevels: () => audio.getBusLevels(),
    setAudioBusLevel: (bus, value) => {
      audio.setBusLevel(bus, value);
    },
    dispose: () => {
      clearHooks();
      powerUps.dispose();
      xpLedger.flush();
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('fullscreenchange', onFsChange);
      for (const z of zombies) disposeZombieVrm(z);
      zombies.length = 0;
      resetTraitQueue();
      unmountTouch?.();
      input.dispose();
      window.removeEventListener('gamepadconnected', onPadConnected);
      gyro.stop();
      audio.dispose();
      fx.dispose();
      abilityRuntime.dispose();
      heroRt?.dispose();
      coopMirror?.dispose();
      setReactionHandler(null);
      seeThrough.dispose();
      runSkills.dispose();
      modeRt.dispose();
      map.dispose();
      skillFx.dispose();
      hazards.dispose();
      for (const c of corpses) c.avatar.dispose();
      container.removeEventListener('pointerdown', onClick);
      window.removeEventListener('touchstart', onPinchStart, true);
      window.removeEventListener('touchmove', onPinchMove, true);
      window.removeEventListener('touchend', onPinchEnd, true);
      bloodDecalGeo.dispose();
      for (const m of flashMatPool) m.dispose();
      flashMatPool.length = 0;
      disposeMaterialTextures();
      postFx.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
