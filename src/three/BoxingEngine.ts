import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import { COMBO_LIST, PUNCH_LABELS } from '../data/boxers';
import {
  BoxerProfile,
  DifficultyLevel,
  DodgeDirection,
  FightHudState,
  FightResult,
  OnlineFighterSnapshot,
  OnlineMatchEvent,
  PunchType,
  StoryMatchBuffs,
} from '../types/boxing';
import {
  createBoxingRingArena,
  createFirstPersonArms,
  createOpponentBoxer,
  FirstPersonArmsRig,
  OpponentRig,
} from './models';

// Pre-allocated math helpers outside render loop (zero GC)
const _vec3 = new THREE.Vector3();
const _vec3b = new THREE.Vector3();

interface ParticleDroplet {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface ActivePlayerPunch {
  type: PunchType;
  elapsed: number;
  duration: number;
  hitChecked: boolean;
  isCounter: boolean;
  comboMultiplier: number;
  comboName: string | null;
  stunBonus: number;
}

type OpponentAiState =
  | 'idle'
  | 'windup'
  | 'strike'
  | 'recover'
  | 'hit_stun'
  | 'dazed'
  | 'knockdown';

interface OpponentPunchAttack {
  side: 'left' | 'right' | 'center';
  type: PunchType;
  windupDuration: number;
  strikeDuration: number;
  damage: number;
  hitChecked: boolean;
}

export interface OnlineEngineBridge {
  youSlot: 0 | 1;
  sendPunch: (type: PunchType) => void;
  sendDodge: (dir: DodgeDirection) => void;
  sendGuard: (active: boolean) => void;
  sendTapGetUp: () => void;
}

export interface BoxingEngineConfig {
  container: HTMLElement;
  opponent: BoxerProfile;
  playerBoxer?: BoxerProfile;
  difficulty: DifficultyLevel;
  totalRounds: number;
  roundDurationSec?: number;
  storyBuffs?: StoryMatchBuffs;
  onlineBridge?: OnlineEngineBridge;
  onHudUpdate: (hud: FightHudState) => void;
}

export class BoxingEngine {
  private container: HTMLElement;
  private opponentProfile: BoxerProfile;
  private playerProfile?: BoxerProfile;
  private difficulty: DifficultyLevel;
  private storyBuffs?: StoryMatchBuffs;
  private onlineBridge?: OnlineEngineBridge;
  private onHudUpdate: (hud: FightHudState) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private playerArms!: FirstPersonArmsRig;
  private opponentRig!: OpponentRig;
  private isSoftwareGl = false;

  private shockwaveRing!: THREE.Mesh;
  private shockwaveLife = 0;
  private droplets: ParticleDroplet[] = [];
  private arenaDust!: THREE.Points;
  private cameraFlashes: THREE.PointLight[] = [];
  private flashTimers = [0, 0, 0];

  private clock = new THREE.Clock();
  private frameId = 0;
  private destroyed = false;
  private paused = false;

  // Match state
  private totalRounds: number;
  private roundDurationSec: number;
  private round = 1;
  private roundTimeRemaining: number;
  private totalElapsedSec = 0;
  private phase: FightHudState['phase'] = 'intro';
  private phaseTimer = 1.6;

  // Player state
  private playerMaxHp = 100;
  private playerHp = 100;
  private playerMaxStamina = 100;
  private playerStamina = 100;
  private playerGuardHp = 100;
  private titanRage = 0;
  private baseFov = 54;
  private fovKick = 0;
  private isBlocking = false;
  private dodgeState: {
    dir: DodgeDirection | null;
    elapsed: number;
    duration: number;
  } = { dir: null, elapsed: 0, duration: 0.42 };
  private counterWindowTimer = 0;
  private activePunch: ActivePlayerPunch | null = null;
  private queuedPunch: PunchType | null = null;
  private playerHitFlash = 0;
  private cameraShake = 0;
  private hitStopTimer = 0;

  // Combo tracker
  private comboChain: PunchType[] = [];
  private comboResetTimer = 0;
  private comboCount = 0;
  private activeComboName: string | null = null;
  private nextHintPunch: PunchType | null = null;

  // Opponent state
  private opponentMaxHp = 120;
  private opponentHp = 120;
  private opponentGuardHp = 100;
  private opponentStun = 0;
  private opponentDazedTimer = 0;
  private aiState: OpponentAiState = 'idle';
  private aiTimer = 0.8;
  private aiCooldown = 1.2;
  private aiCurrentAttack: OpponentPunchAttack | null = null;
  private aiQueuedComboLeft = 0;
  private opponentHitReact = { dirX: 0, dirY: 0, timer: 0 };
  private opponentBaseZ = -0.52;

  // Knockdown state
  private knockdownTarget: 'player' | 'opponent' | null = null;
  private knockdownCount = 0;
  private knockdownTickTimer = 0;
  private playerKnockdowns = 0;
  private opponentKnockdowns = 0;
  private playerGetUpProgress = 0;

  // Scoring & stats
  private landedPunches = 0;
  private thrownPunches = 0;
  private maxComboReached = 0;
  private countersLanded = 0;
  private playerScore = 0;
  private opponentScore = 0;
  private hudSyncTimer = 0;
  private eventBanner: FightHudState['eventBanner'] = null;
  private eventBannerTimer = 0;
  private bannerIdCounter = 1;
  private outcome: FightResult | null = null;

  constructor(config: BoxingEngineConfig) {
    this.container = config.container;
    this.opponentProfile = config.opponent;
    this.playerProfile = config.playerBoxer;
    this.difficulty = config.difficulty;
    this.storyBuffs = config.storyBuffs;
    this.onlineBridge = config.onlineBridge;
    this.totalRounds = config.totalRounds;
    this.roundDurationSec = config.roundDurationSec ?? 90;
    this.roundTimeRemaining = this.roundDurationSec;
    this.onHudUpdate = config.onHudUpdate;

    if (this.storyBuffs && !this.onlineBridge) {
      this.playerMaxHp = Math.round(100 + (this.storyBuffs.chinBonus ?? 0));
      this.playerHp = this.playerMaxHp;
      this.playerMaxStamina = Math.round(
        100 * (1 + (this.storyBuffs.staminaBonus ?? 0)),
      );
      this.playerStamina = this.playerMaxStamina;
      this.titanRage = Math.min(
        100,
        Math.max(0, this.storyBuffs.startRage ?? 0),
      );
    }

    const diffHpScale =
      this.difficulty === 'contendiente'
        ? 0.92
        : this.difficulty === 'campeon'
          ? 1.12
          : 1.32;
    this.opponentMaxHp = Math.round(
      (100 + this.opponentProfile.stats.chin * 0.45) * diffHpScale,
    );
    this.opponentHp = this.opponentMaxHp;

    this.initThree();
    this.startLoop();
    this.pushHudState();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initThree() {
    this.isSoftwareGl = this.detectSoftwareGl();

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07080d);
    this.scene.fog = new THREE.FogExp2(0x07080d, 0.048);

    // Studio environment reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    pmremGenerator.dispose();

    // First-person camera (wider FOV on portrait mobile so opponent + arms frame cleanly)
    const aspect = width / height;
    this.baseFov = aspect < 0.85 ? 64 : 54;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.05, 80);
    this.camera.position.set(0, 1.6, 0.65);
    this.camera.lookAt(0, 1.48, -0.55);
    this.scene.add(this.camera);

    // 3-Point Stadium Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e1b24, 0.72);
    this.scene.add(hemiLight);

    // Overhead warm championship ring spotlight (key light)
    const keySpot = new THREE.SpotLight(
      0xfff1d6,
      58,
      18,
      Math.PI / 3.2,
      0.45,
      1.6,
    );
    keySpot.position.set(0.4, 5.6, 0.6);
    keySpot.target.position.set(0, 1.0, -0.35);
    keySpot.castShadow = !this.isSoftwareGl;
    keySpot.shadow.mapSize.width = 1024;
    keySpot.shadow.mapSize.height = 1024;
    keySpot.shadow.bias = -0.0005;
    keySpot.shadow.normalBias = 0.02;
    this.scene.add(keySpot);
    this.scene.add(keySpot.target);

    // Dramatic rim backlight behind opponent for sculpted silhouette separation
    const rimLight = new THREE.DirectionalLight(0xfbbf24, 1.85);
    rimLight.position.set(-1.8, 3.4, -3.5);
    this.scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.85);
    fillLight.position.set(2.8, 2.2, 1.5);
    this.scene.add(fillLight);

    // Build Arena, First-Person Arms, and Opponent
    createBoxingRingArena(this.scene, this.renderer);

    this.playerArms = createFirstPersonArms(
      this.renderer,
      this.playerProfile?.appearance,
    );
    this.camera.add(this.playerArms.root);

    this.opponentRig = createOpponentBoxer(
      this.opponentProfile,
      this.renderer,
    );
    this.opponentRig.root.position.set(0, 0, this.opponentBaseZ);
    this.scene.add(this.opponentRig.root);

    // Impact shockwave ring
    const ringGeo = new THREE.RingGeometry(0.06, 0.14, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.shockwaveRing = new THREE.Mesh(ringGeo, ringMat);
    this.shockwaveRing.visible = false;
    this.scene.add(this.shockwaveRing);

    // Pre-allocated sweat droplet pool
    const dropGeo = new THREE.SphereGeometry(0.014, 6, 6);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: 0.85,
    });
    for (let i = 0; i < 32; i++) {
      const mesh = new THREE.Mesh(dropGeo, dropMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.droplets.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.45,
      });
    }

    // Crowd camera flash lights
    const flashPositions = [
      [-6.5, 2.4, -7.2],
      [7.1, 3.0, -5.8],
      [-5.2, 3.6, 4.5],
    ];
    flashPositions.forEach(([x, y, z]) => {
      const p = new THREE.PointLight(0xffffff, 0, 18, 2);
      p.position.set(x, y, z);
      this.scene.add(p);
      this.cameraFlashes.push(p);
    });

    // Arena floating haze dust motes in spotlight cone
    const dustCount = 140;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 6.0;
      dustPos[i * 3 + 1] = 0.25 + Math.random() * 4.2;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 6.0;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xffe8c2,
      size: 0.025,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    this.arenaDust = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.arenaDust);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
  }

  private handleResize = () => {
    if (this.destroyed || !this.container) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;
    this.baseFov = aspect < 0.85 ? 64 : 54;
    this.camera.fov = this.baseFov + this.fovKick;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (!paused) {
      this.clock.getDelta();
    }
  }

  public setGuard(active: boolean) {
    if (this.phase !== 'fighting' || this.paused) {
      this.isBlocking = false;
      this.onlineBridge?.sendGuard(false);
      return;
    }
    const next = active && this.playerGuardHp > 5;
    if (next !== this.isBlocking) {
      this.isBlocking = next;
      this.onlineBridge?.sendGuard(next);
    }
  }

  public triggerDodge(dir: DodgeDirection) {
    if (this.paused) return;
    if (this.phase === 'knockdown' && this.knockdownTarget === 'player') {
      this.tapGetUp();
      return;
    }
    if (this.phase !== 'fighting') return;
    if (this.dodgeState.dir !== null) return;
    if (this.playerStamina < 8) return;

    this.isBlocking = false;
    this.activePunch = null;
    this.playerStamina = Math.max(0, this.playerStamina - 8);
    this.dodgeState = {
      dir,
      elapsed: 0,
      duration: 0.44,
    };
    soundEngine.playWhoosh(1.25);
    this.onlineBridge?.sendDodge(dir);
  }

  public triggerPunch(type: PunchType) {
    if (this.paused) return;
    if (this.phase === 'knockdown' && this.knockdownTarget === 'player') {
      this.tapGetUp();
      return;
    }
    if (this.phase !== 'fighting') return;

    this.isBlocking = false;

    // Allow snappy combo-canceling queue after 42% of current punch
    if (this.activePunch) {
      if (this.activePunch.elapsed >= this.activePunch.duration * 0.42) {
        this.queuedPunch = type;
      }
      return;
    }

    this.executePlayerPunch(type);
  }

  public tapGetUp() {
    if (this.phase !== 'knockdown' || this.knockdownTarget !== 'player') return;
    if (this.onlineBridge) {
      this.onlineBridge.sendTapGetUp();
      return;
    }
    this.playerGetUpProgress += 24;
    if (this.playerGetUpProgress >= 100) {
      this.playerHp = Math.round(this.playerMaxHp * 0.42);
      this.playerStamina = 65;
      this.playerGuardHp = 80;
      this.knockdownTarget = null;
      this.phase = 'fighting';
      this.emitBanner('¡SE LEVANTA EL CAMPEÓN!', 'gold');
      soundEngine.playCrowdCheer(0.8);
      this.pushHudState();
    }
  }

  private executePlayerPunch(type: PunchType) {
    if (type === 'titan_finisher') {
      if (this.titanRage < 100) return;
      this.titanRage = 0;
      this.thrownPunches++;
      this.fovKick = 5.5;
      this.activePunch = {
        type: 'titan_finisher',
        elapsed: 0,
        duration: 0.36,
        hitChecked: Boolean(this.onlineBridge),
        isCounter: true,
        comboMultiplier: 2.2,
        comboName: '¡GOLPE TITÁN SUPREMO!',
        stunBonus: 60,
      };
      soundEngine.playWhoosh(0.75);
      this.onlineBridge?.sendPunch(type);
      return;
    }

    const staminaCost =
      type === 'jab' ? 5 : type === 'cross' ? 8 : type === 'left_hook' ? 10 : 12;

    if (this.playerStamina < staminaCost) {
      this.emitBanner('¡SIN RESISTENCIA!', 'neutral');
      return;
    }

    this.playerStamina = Math.max(0, this.playerStamina - staminaCost);
    this.thrownPunches++;

    // Update combo chain
    this.comboChain.push(type);
    if (this.comboChain.length > 4) {
      this.comboChain.shift();
    }
    this.comboResetTimer = 1.2;

    // Match completed combo or partial prefix hint
    let matchedCombo: (typeof COMBO_LIST)[number] | null = null;
    for (const combo of COMBO_LIST) {
      if (this.comboChain.length >= combo.sequence.length) {
        const tail = this.comboChain.slice(-combo.sequence.length);
        if (combo.sequence.every((p, idx) => p === tail[idx])) {
          if (
            !matchedCombo ||
            combo.sequence.length > matchedCombo.sequence.length
          ) {
            matchedCombo = combo;
          }
        }
      }
    }

    // Compute next hint punch from partial prefix match
    this.nextHintPunch = null;
    for (const combo of COMBO_LIST) {
      for (let len = Math.min(this.comboChain.length, combo.sequence.length - 1); len >= 1; len--) {
        const tail = this.comboChain.slice(-len);
        const prefix = combo.sequence.slice(0, len);
        if (prefix.every((p, i) => p === tail[i])) {
          this.nextHintPunch = combo.sequence[len];
          break;
        }
      }
      if (this.nextHintPunch) break;
    }

    const isCounter = this.counterWindowTimer > 0;
    if (isCounter) {
      this.counterWindowTimer = 0;
    }

    const baseDuration =
      type === 'jab'
        ? 0.21
        : type === 'cross'
          ? 0.26
          : type === 'left_hook'
            ? 0.28
            : 0.3;
    const cancelBoost = this.comboChain.length > 1 ? 0.82 : 1.0;
    const speedScale = Math.max(
      0.75,
      1 - (this.storyBuffs?.speedBonus ?? 0),
    );

    if (type !== 'jab') {
      this.fovKick = Math.max(this.fovKick, 2.2);
    }

    this.activePunch = {
      type,
      elapsed: 0,
      duration: baseDuration * cancelBoost * speedScale,
      hitChecked: Boolean(this.onlineBridge),
      isCounter,
      comboMultiplier: matchedCombo ? matchedCombo.damageBonus : 1.0,
      comboName: matchedCombo ? matchedCombo.name : null,
      stunBonus: matchedCombo ? matchedCombo.stunBonus : 0,
    };

    soundEngine.playWhoosh(type === 'jab' ? 1.2 : 0.92);
    this.onlineBridge?.sendPunch(type);
  }

  private emitBanner(
    text: string,
    tone: NonNullable<FightHudState['eventBanner']>['tone'],
  ) {
    this.eventBanner = {
      text,
      tone,
      id: this.bannerIdCounter++,
    };
    this.eventBannerTimer = 1.45;
  }

  private spawnImpactEffects(
    pos: THREE.Vector3,
    isHeavy: boolean,
    isGold: boolean,
  ) {
    // Shockwave ring
    this.shockwaveRing.position.copy(pos);
    this.shockwaveRing.lookAt(this.camera.position);
    const mat = this.shockwaveRing.material as THREE.MeshBasicMaterial;
    mat.color.setHex(isGold ? 0xfbbf24 : isHeavy ? 0xef4444 : 0xf8fafc);
    mat.opacity = 0.92;
    this.shockwaveRing.scale.setScalar(0.4);
    this.shockwaveRing.visible = true;
    this.shockwaveLife = 0.24;

    // Sweat droplets burst
    const count = isHeavy ? 14 : 7;
    let spawned = 0;
    for (const drop of this.droplets) {
      if (drop.life <= 0) {
        drop.mesh.position.copy(pos);
        drop.mesh.visible = true;
        drop.vel.set(
          (Math.random() - 0.5) * 3.2,
          0.7 + Math.random() * 2.1,
          (Math.random() - 0.5) * 2.2,
        );
        drop.maxLife = 0.35 + Math.random() * 0.25;
        drop.life = drop.maxLife;
        spawned++;
        if (spawned >= count) break;
      }
    }

    // Trigger crowd camera flash burst
    if (isHeavy) {
      this.flashTimers[0] = 0.14;
      this.flashTimers[1] = 0.18;
    }
  }

  private startLoop() {
    this.clock.start();
    const tick = () => {
      if (this.destroyed) return;

      const rawDt = Math.min(this.clock.getDelta(), 0.05);
      if (!this.paused) {
        this.update(rawDt);
      }
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number) {
    // Hit-stop dramatic freeze for heavy counter punches & finishers
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.updateParticles(dt * 0.25);
      return;
    }

    const time = this.clock.elapsedTime;
    this.updateParticles(dt);
    this.updateFlashes(dt);

    if (this.eventBannerTimer > 0) {
      this.eventBannerTimer -= dt;
      if (this.eventBannerTimer <= 0) {
        this.eventBanner = null;
      }
    }

    if (this.counterWindowTimer > 0) {
      this.counterWindowTimer = Math.max(0, this.counterWindowTimer - dt);
    }

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) {
        this.comboChain = [];
        this.comboCount = 0;
        this.activeComboName = null;
        this.nextHintPunch = null;
      }
    }

    // Phase management (offline only; online mode is driven by WebSocket server)
    if (this.onlineBridge) {
      if (this.opponentHitReact.timer > 0) {
        this.opponentHitReact.timer = Math.max(
          0,
          this.opponentHitReact.timer - dt,
        );
      }
      if (this.phase === 'fighting') {
        this.updatePlayerCombat(dt);
        if (this.aiState === 'strike' && this.aiCurrentAttack) {
          this.aiTimer -= dt;
          if (this.aiTimer <= 0) {
            this.aiState = 'idle';
            this.aiCurrentAttack = null;
          }
        }
      }
    } else if (this.phase === 'intro') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'fighting';
        soundEngine.playBell(1);
        this.emitBanner(`ROUND ${this.round} — ¡PELEEN!`, 'gold');
      }
    } else if (this.phase === 'round_break') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.round++;
        this.roundTimeRemaining = this.roundDurationSec;
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 16);
        this.playerStamina = this.playerMaxStamina;
        this.playerGuardHp = 100;
        this.opponentHp = Math.min(this.opponentMaxHp, this.opponentHp + 14);
        this.opponentGuardHp = 100;
        this.opponentStun = 0;
        this.aiState = 'idle';
        this.phase = 'fighting';
        soundEngine.playBell(1);
        this.emitBanner(`ROUND ${this.round} — ¡ACCIÓN!`, 'gold');
      }
    } else if (this.phase === 'knockdown') {
      this.updateKnockdown(dt);
    } else if (this.phase === 'fighting') {
      this.totalElapsedSec += dt;
      this.roundTimeRemaining -= dt;

      if (this.roundTimeRemaining <= 0) {
        this.roundTimeRemaining = 0;
        soundEngine.playBell(2);
        if (this.round >= this.totalRounds) {
          this.finishByDecision();
        } else {
          this.phase = 'round_break';
          this.phaseTimer = 2.6;
          this.emitBanner(`FIN DEL ROUND ${this.round}`, 'neutral');
        }
      }

      // Passive stamina & guard regeneration
      if (!this.activePunch && this.dodgeState.dir === null) {
        const staminaScale = 1 + (this.storyBuffs?.staminaBonus ?? 0);
        const regenRate = (this.isBlocking ? 8 : 20) * staminaScale;
        this.playerStamina = Math.min(
          this.playerMaxStamina,
          this.playerStamina + regenRate * dt,
        );
      }
      if (!this.isBlocking) {
        const guardRegenScale = 1 + (this.storyBuffs?.defenseBonus ?? 0);
        this.playerGuardHp = Math.min(
          100,
          this.playerGuardHp + 14 * guardRegenScale * dt,
        );
      }
      this.opponentGuardHp = Math.min(100, this.opponentGuardHp + 9 * dt);
      this.opponentStun = Math.max(0, this.opponentStun - 6 * dt);

      this.updatePlayerCombat(dt);
      this.updateOpponentAI(dt);
    }

    this.animateFirstPersonArmsAndCamera(dt, time);
    this.animateOpponentRig(dt, time);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.05) {
      this.hudSyncTimer = 0;
      this.pushHudState();
    }
  }

  private updatePlayerCombat(dt: number) {
    if (this.dodgeState.dir) {
      this.dodgeState.elapsed += dt;
      if (this.dodgeState.elapsed >= this.dodgeState.duration) {
        this.dodgeState.dir = null;
      }
    }

    if (this.activePunch) {
      this.activePunch.elapsed += dt;
      const progress = this.activePunch.elapsed / this.activePunch.duration;

      if (!this.activePunch.hitChecked && progress >= 0.48) {
        this.activePunch.hitChecked = true;
        this.resolvePlayerPunchImpact(this.activePunch);
      }

      if (
        this.activePunch &&
        this.activePunch.elapsed >= this.activePunch.duration
      ) {
        this.activePunch = null;
        if (this.queuedPunch && this.phase === 'fighting') {
          const next = this.queuedPunch;
          this.queuedPunch = null;
          this.executePlayerPunch(next);
        } else {
          this.queuedPunch = null;
        }
      }
    }
  }

  private resolvePlayerPunchImpact(punch: ActivePlayerPunch) {
    if (this.aiState === 'knockdown') return;

    const isTitanFinisher = punch.type === 'titan_finisher';
    const baseDamage = isTitanFinisher
      ? 18
      : punch.type === 'jab'
        ? 6.5
        : punch.type === 'cross'
          ? 11
          : punch.type === 'left_hook'
            ? 12.5
            : 14.5;

    const counterMult = punch.isCounter ? 1.65 : 1.0;
    const dazedMult = this.aiState === 'dazed' ? 1.45 : 1.0;

    // Can opponent dodge or block?
    const dodgeChance =
      this.aiState === 'idle' &&
      !punch.isCounter &&
      !isTitanFinisher &&
      this.opponentDazedTimer <= 0
        ? this.opponentProfile.aiProfile.dodgeTendency * 0.26
        : 0;

    if (Math.random() < dodgeChance) {
      this.opponentHitReact = {
        dirX: punch.type === 'left_hook' ? 0.5 : -0.5,
        dirY: 0,
        timer: 0.24,
      };
      this.emitBanner('¡ESQUIVADO!', 'neutral');
      return;
    }

    const oppGuarding =
      (this.aiState === 'idle' || this.aiState === 'recover') &&
      this.opponentGuardHp > 15 &&
      !punch.isCounter &&
      !isTitanFinisher &&
      this.opponentDazedTimer <= 0 &&
      Math.random() < this.opponentProfile.aiProfile.guardTendency;

    this.landedPunches++;
    this.comboCount++;
    if (this.comboCount > this.maxComboReached) {
      this.maxComboReached = this.comboCount;
    }

    if (oppGuarding) {
      const chip = baseDamage * 0.3 * punch.comboMultiplier;
      this.opponentHp = Math.max(0, this.opponentHp - chip);
      const guardBreakPower =
        punch.type === 'left_hook' || punch.type === 'uppercut' ? 2.4 : 1.7;
      this.opponentGuardHp = Math.max(
        0,
        this.opponentGuardHp -
          (baseDamage * guardBreakPower + punch.stunBonus * 0.45),
      );
      this.playerScore += 5;
      this.titanRage = Math.min(100, this.titanRage + 4);
      soundEngine.playBlock();

      if (this.opponentGuardHp <= 12) {
        this.emitBanner('¡GUARDIA ROTA!', 'cyan');
        this.opponentStun = Math.min(100, this.opponentStun + 38);
      }
      return;
    }

    // Clean hit!
    const powerScale = 1 + (this.storyBuffs?.powerBonus ?? 0);
    const totalDamage =
      baseDamage * punch.comboMultiplier * counterMult * dazedMult * powerScale;
    this.opponentHp = Math.max(0, this.opponentHp - totalDamage);
    this.playerScore += Math.round(totalDamage * 1.5);

    if (!isTitanFinisher) {
      const rageGain = punch.isCounter ? 18 : punch.comboName ? 14 : 8;
      this.titanRage = Math.min(100, this.titanRage + rageGain);
    } else {
      this.opponentGuardHp = 0;
    }

    const stunAdd =
      (isTitanFinisher
        ? 60
        : punch.type === 'jab'
          ? 8
          : punch.type === 'cross'
            ? 14
            : 19) *
        (punch.isCounter ? 1.8 : 1.0) +
      punch.stunBonus * 0.5;
    this.opponentStun = Math.min(100, this.opponentStun + stunAdd);

    if (isTitanFinisher) {
      this.countersLanded++;
      this.activeComboName = '¡GOLPE TITÁN SUPREMO!';
      this.emitBanner('¡GOLPE TITÁN SUPREMO!', 'gold');
      this.hitStopTimer = 0.115;
      this.cameraShake = 0.05;
      soundEngine.playImpact(1.7, true);
      soundEngine.playCrowdCheer(1.0);
    } else if (punch.isCounter) {
      this.countersLanded++;
      this.activeComboName = '¡CONTRAGOLPE LETAL!';
      this.emitBanner('¡CONTRAGOLPE LETAL!', 'gold');
      this.hitStopTimer = 0.085;
      soundEngine.playImpact(1.45, true);
      soundEngine.playCrowdCheer(0.85);
    } else if (punch.comboName) {
      this.activeComboName = punch.comboName;
      this.emitBanner(
        `${punch.comboName} (${this.comboCount}x)`,
        this.comboCount >= 3 ? 'gold' : 'cyan',
      );
      this.hitStopTimer = this.comboCount >= 3 ? 0.06 : 0;
      soundEngine.playImpact(1.2, false);
      if (this.comboCount >= 3) soundEngine.playCrowdCheer(0.65);
    } else {
      soundEngine.playImpact(1.0, false);
    }

    // Visual impact burst at opponent head height
    _vec3.set(
      punch.type === 'left_hook' ? 0.08 : -0.06,
      1.52,
      this.opponentBaseZ + 0.14,
    );
    this.spawnImpactEffects(
      _vec3,
      punch.isCounter || Boolean(punch.comboName) || punch.type === 'uppercut',
      punch.isCounter || this.comboCount >= 3,
    );

    // Opponent head/torso snap reaction
    const snapDir =
      punch.type === 'left_hook'
        ? 1.0
        : punch.type === 'cross'
          ? -0.8
          : punch.type === 'jab'
            ? -0.35
            : 0;
    this.opponentHitReact = {
      dirX: snapDir,
      dirY: punch.type === 'uppercut' ? 1.15 : 0.45,
      timer: 0.28,
    };

    // Check knockdown or dazed stun
    if (this.opponentHp <= 0) {
      this.triggerKnockdown('opponent', punch.isCounter || Boolean(punch.comboName));
    } else if (this.opponentStun >= 100 && this.aiState !== 'dazed') {
      this.aiState = 'dazed';
      this.opponentDazedTimer = 2.6;
      this.opponentStun = 0;
      this.aiCurrentAttack = null;
      this.emitBanner('¡RIVAL ATURDIDO! ¡REMATA!', 'gold');
      soundEngine.playCrowdCheer(0.75);
    } else if (
      this.aiState !== 'dazed' &&
      (punch.isCounter || punch.type === 'uppercut' || punch.type === 'left_hook')
    ) {
      this.aiState = 'hit_stun';
      this.aiTimer = 0.26;
      this.aiCurrentAttack = null;
    }
  }

  private updateOpponentAI(dt: number) {
    if (this.aiState === 'knockdown') return;

    if (this.opponentHitReact.timer > 0) {
      this.opponentHitReact.timer = Math.max(
        0,
        this.opponentHitReact.timer - dt,
      );
    }

    if (this.aiState === 'dazed') {
      this.opponentDazedTimer -= dt;
      if (this.opponentDazedTimer <= 0) {
        this.aiState = 'idle';
        this.aiTimer = 0.7;
      }
      return;
    }

    if (this.aiState === 'hit_stun') {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        this.aiState = 'idle';
        this.aiTimer = 0.45;
      }
      return;
    }

    if (this.aiState === 'idle') {
      this.aiCooldown -= dt;
      if (this.aiCooldown <= 0) {
        this.startOpponentAttack();
      }
      return;
    }

    if (this.aiState === 'windup' && this.aiCurrentAttack) {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        this.aiState = 'strike';
        this.aiTimer = this.aiCurrentAttack.strikeDuration;
        soundEngine.playWhoosh(0.85);
      }
      return;
    }

    if (this.aiState === 'strike' && this.aiCurrentAttack) {
      this.aiTimer -= dt;
      const progress =
        1 - this.aiTimer / this.aiCurrentAttack.strikeDuration;

      if (!this.aiCurrentAttack.hitChecked && progress >= 0.45) {
        this.aiCurrentAttack.hitChecked = true;
        this.resolveOpponentAttackImpact(this.aiCurrentAttack);
      }

      if (!this.aiCurrentAttack || this.phase !== 'fighting') {
        return;
      }

      if (this.aiTimer <= 0) {
        if (this.aiQueuedComboLeft > 0) {
          this.aiQueuedComboLeft--;
          this.startOpponentAttack(true);
        } else {
          this.aiState = 'recover';
          this.aiCurrentAttack = null;
          this.aiTimer = 0.36;
        }
      }
      return;
    }

    if (this.aiState === 'recover') {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        this.aiState = 'idle';
        const { attackIntervalMin, attackIntervalMax } =
          this.opponentProfile.aiProfile;
        const diffSpeed =
          this.difficulty === 'contendiente'
            ? 1.25
            : this.difficulty === 'campeon'
              ? 1.0
              : 0.78;
        this.aiCooldown =
          THREE.MathUtils.randFloat(attackIntervalMin, attackIntervalMax) *
          diffSpeed;
      }
    }
  }

  private startOpponentAttack(isFollowUp = false) {
    const { comboLength, aggression } = this.opponentProfile.aiProfile;
    const speedFactor = this.opponentProfile.stats.speed / 100;
    const diffMult =
      this.difficulty === 'contendiente'
        ? 1.22
        : this.difficulty === 'campeon'
          ? 1.0
          : 0.84;

    if (!isFollowUp) {
      this.aiQueuedComboLeft =
        Math.random() < aggression ? Math.floor(Math.random() * comboLength) : 0;
    }

    const roll = Math.random();
    let type: PunchType = 'jab';
    let side: OpponentPunchAttack['side'] = 'left';

    if (this.opponentProfile.appearance.southpawStance) {
      if (roll < 0.35) {
        type = 'jab';
        side = 'right';
      } else if (roll < 0.65) {
        type = 'cross';
        side = 'left';
      } else if (roll < 0.85) {
        type = 'left_hook';
        side = 'right';
      } else {
        type = 'uppercut';
        side = 'center';
      }
    } else {
      if (roll < 0.35) {
        type = 'jab';
        side = 'left';
      } else if (roll < 0.65) {
        type = 'cross';
        side = 'right';
      } else if (roll < 0.85) {
        type = 'left_hook';
        side = 'left';
      } else {
        type = 'uppercut';
        side = 'center';
      }
    }

    const baseWindup = isFollowUp ? 0.24 : 0.46;
    const windupDuration = baseWindup * (1.25 - speedFactor * 0.35) * diffMult;
    const powerScale = this.opponentProfile.stats.power / 100;
    const damage =
      (type === 'jab' ? 7 : type === 'cross' ? 12 : 15) *
      (0.75 + powerScale * 0.55) *
      (this.difficulty === 'titan' ? 1.15 : 1.0);

    this.aiCurrentAttack = {
      side,
      type,
      windupDuration,
      strikeDuration: 0.24,
      damage,
      hitChecked: false,
    };
    this.aiState = 'windup';
    this.aiTimer = windupDuration;
  }

  private resolveOpponentAttackImpact(attack: OpponentPunchAttack) {
    // Check player dodge!
    if (this.dodgeState.dir !== null) {
      // Dodging opens golden Counter-Punch window and charges Titan Rage!
      this.counterWindowTimer = 0.98;
      this.titanRage = Math.min(100, this.titanRage + 18);
      this.emitBanner('¡ESQUIVE PERFECTO! ¡CONTRAGOLPEA!', 'cyan');
      return;
    }

    const defenseMitigation = Math.max(
      0.55,
      1 - (this.storyBuffs?.defenseBonus ?? 0) * 0.65,
    );

    // Check player block
    if (this.isBlocking && this.playerGuardHp > 5) {
      const blockedDmg = attack.damage * 0.18 * defenseMitigation;
      this.playerHp = Math.max(0, this.playerHp - blockedDmg);
      this.playerGuardHp = Math.max(
        0,
        this.playerGuardHp - attack.damage * 1.45 * defenseMitigation,
      );
      this.cameraShake = 0.025;
      this.opponentScore += 4;
      soundEngine.playBlock();

      if (this.playerGuardHp <= 8) {
        this.isBlocking = false;
        this.emitBanner('¡GUARDIA QUEBRADA!', 'crimson');
      }
      return;
    }

    // Clean hit on player!
    const incomingDamage = attack.damage * defenseMitigation;
    this.playerHp = Math.max(0, this.playerHp - incomingDamage);
    this.opponentScore += Math.round(incomingDamage * 1.5);
    this.playerHitFlash = Date.now();
    this.cameraShake = 0.075;
    this.comboChain = [];
    this.comboCount = 0;
    this.activeComboName = null;
    soundEngine.playImpact(1.15, false);

    if (this.playerHp <= 0) {
      this.triggerKnockdown('player', false);
    }
  }

  private triggerKnockdown(target: 'player' | 'opponent', instantKoHit: boolean) {
    this.phase = 'knockdown';
    this.knockdownTarget = target;
    this.knockdownCount = 0;
    this.knockdownTickTimer = 0.85;
    this.aiCurrentAttack = null;
    this.activePunch = null;
    this.isBlocking = false;

    if (target === 'opponent') {
      this.opponentKnockdowns++;
      this.aiState = 'knockdown';
      this.emitBanner('¡A LA LONA!', 'gold');
      soundEngine.playCrowdCheer(1.0);
      if (this.opponentKnockdowns >= 3 || instantKoHit) {
        // Guaranteed dramatic KO count
        this.playerGetUpProgress = 0;
      }
    } else {
      this.playerKnockdowns++;
      this.playerGetUpProgress = 0;
      this.emitBanner('¡CAÍDA! ¡TOCA PARA LEVANTARTE!', 'crimson');
      soundEngine.playCrowdCheer(0.9);
    }
    this.pushHudState();
  }

  private updateKnockdown(dt: number) {
    this.knockdownTickTimer -= dt;
    if (this.knockdownTickTimer <= 0) {
      this.knockdownCount++;
      this.knockdownTickTimer = 0.85;

      if (this.knockdownTarget === 'opponent') {
        const shouldGetUp =
          this.opponentKnockdowns < 3 &&
          this.knockdownCount >= 5 &&
          Math.random() < (this.opponentKnockdowns === 1 ? 0.55 : 0.35);

        if (shouldGetUp) {
          this.opponentHp = Math.round(
            this.opponentMaxHp * (this.opponentKnockdowns === 1 ? 0.38 : 0.24),
          );
          this.opponentGuardHp = 75;
          this.opponentStun = 0;
          this.aiState = 'idle';
          this.knockdownTarget = null;
          this.phase = 'fighting';
          this.emitBanner('¡EL RIVAL SE LEVANTA!', 'crimson');
          this.pushHudState();
          return;
        }

        if (this.knockdownCount >= 10) {
          soundEngine.playBell(3);
          this.finishMatch('player_ko');
          return;
        }
      } else if (this.knockdownTarget === 'player') {
        if (this.knockdownCount >= 10 || this.playerKnockdowns >= 3) {
          soundEngine.playBell(3);
          this.finishMatch('opponent_ko');
          return;
        }
      }
      this.pushHudState();
    }
  }

  private finishByDecision() {
    const outcome =
      this.playerScore >= this.opponentScore
        ? 'player_decision'
        : 'opponent_decision';
    this.finishMatch(outcome);
  }

  private finishMatch(outcome: FightResult['outcome']) {
    this.phase = 'finished';
    this.knockdownTarget = null;
    this.outcome = {
      outcome,
      roundEnded: this.round,
      timeElapsedSec: Math.round(this.totalElapsedSec),
      landedPunches: this.landedPunches,
      thrownPunches: this.thrownPunches,
      maxCombo: this.maxComboReached,
      countersLanded: this.countersLanded,
      knockdownsScored: this.opponentKnockdowns,
      playerScore: this.playerScore,
      opponentScore: this.opponentScore,
    };
    this.pushHudState();
  }

  private animateFirstPersonArmsAndCamera(dt: number, time: number) {
    // Camera slip & shake
    let targetCamX = 0;
    let targetCamRoll = 0;
    let targetCamY = 1.6;

    if (this.dodgeState.dir) {
      const p = Math.sin(
        (this.dodgeState.elapsed / this.dodgeState.duration) * Math.PI,
      );
      const sign = this.dodgeState.dir === 'dodge_left' ? -1 : 1;
      targetCamX = sign * 0.24 * p;
      targetCamRoll = -sign * 0.14 * p;
      targetCamY = 1.6 - 0.1 * p;
    }

    if (this.phase === 'knockdown' && this.knockdownTarget === 'player') {
      targetCamY = 0.55;
      targetCamRoll = 0.35;
    }

    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 0.24);
    }
    const shakeX = (Math.random() - 0.5) * this.cameraShake;
    const shakeY = (Math.random() - 0.5) * this.cameraShake;

    this.camera.position.x =
      THREE.MathUtils.damp(this.camera.position.x, targetCamX, 14, dt) + shakeX;
    this.camera.position.y =
      THREE.MathUtils.damp(this.camera.position.y, targetCamY, 12, dt) + shakeY;
    this.camera.rotation.z = THREE.MathUtils.damp(
      this.camera.rotation.z,
      targetCamRoll,
      14,
      dt,
    );

    // First-person arms idle guard + block + active punch arc
    const bobX = Math.cos(time * 3.1) * 0.012;
    const bobY = Math.sin(time * 6.2) * 0.014;

    let lPosX = -0.25 + bobX;
    let lPosY = -0.21 + bobY;
    let lPosZ = -0.42;
    let lRotX = 0.18;
    let lRotY = -0.22;
    let lRotZ = -0.18;

    let rPosX = 0.25 - bobX;
    let rPosY = -0.21 - bobY;
    let rPosZ = -0.42;
    let rRotX = 0.18;
    let rRotY = 0.22;
    let rRotZ = 0.18;

    if (this.isBlocking) {
      lPosX = -0.11;
      lPosY = -0.09;
      lPosZ = -0.35;
      lRotX = 0.38;
      lRotZ = -0.08;

      rPosX = 0.11;
      rPosY = -0.09;
      rPosZ = -0.35;
      rRotX = 0.38;
      rRotZ = 0.08;
    }

    if (this.fovKick > 0.01) {
      this.fovKick = THREE.MathUtils.damp(this.fovKick, 0, 12, dt);
    } else {
      this.fovKick = 0;
    }
    const targetFov = this.baseFov + this.fovKick;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    if (this.activePunch) {
      const t = this.activePunch.elapsed / this.activePunch.duration;
      const ext = Math.sin(Math.min(1, t) * Math.PI); // Smooth out & snap back

      switch (this.activePunch.type) {
        case 'jab':
          lPosX = THREE.MathUtils.lerp(lPosX, -0.04, ext);
          lPosY = THREE.MathUtils.lerp(lPosY, -0.07, ext);
          lPosZ = THREE.MathUtils.lerp(lPosZ, -0.94, ext);
          lRotY = THREE.MathUtils.lerp(lRotY, -0.05, ext);
          lRotZ = THREE.MathUtils.lerp(lRotZ, -0.65, ext);
          break;
        case 'cross':
          rPosX = THREE.MathUtils.lerp(rPosX, 0.03, ext);
          rPosY = THREE.MathUtils.lerp(rPosY, -0.06, ext);
          rPosZ = THREE.MathUtils.lerp(rPosZ, -0.98, ext);
          rRotY = THREE.MathUtils.lerp(rRotY, 0.06, ext);
          rRotZ = THREE.MathUtils.lerp(rRotZ, 0.72, ext);
          break;
        case 'left_hook': {
          const arc = Math.sin(t * Math.PI);
          lPosX = THREE.MathUtils.lerp(-0.34, 0.04, t) + (1 - arc) * -0.14;
          lPosY = THREE.MathUtils.lerp(lPosY, -0.06, arc);
          lPosZ = THREE.MathUtils.lerp(lPosZ, -0.82, arc);
          lRotY = THREE.MathUtils.lerp(lRotY, -1.15, arc);
          lRotZ = THREE.MathUtils.lerp(lRotZ, -0.45, arc);
          break;
        }
        case 'uppercut':
          rPosX = THREE.MathUtils.lerp(rPosX, 0.04, ext);
          rPosY =
            t < 0.25
              ? THREE.MathUtils.lerp(-0.22, -0.34, t * 4)
              : THREE.MathUtils.lerp(-0.34, 0.02, ext);
          rPosZ = THREE.MathUtils.lerp(rPosZ, -0.84, ext);
          rRotX = THREE.MathUtils.lerp(rRotX, 0.92, ext);
          rRotY = THREE.MathUtils.lerp(rRotY, 0.22, ext);
          break;
        case 'titan_finisher':
          rPosX = THREE.MathUtils.lerp(rPosX, 0.01, ext);
          rPosY = THREE.MathUtils.lerp(-0.25, -0.02, ext);
          rPosZ = THREE.MathUtils.lerp(rPosZ, -1.08, ext);
          rRotX = THREE.MathUtils.lerp(rRotX, 0.55, ext);
          rRotZ = THREE.MathUtils.lerp(rRotZ, 0.9, ext);
          lPosX = THREE.MathUtils.lerp(lPosX, -0.32, ext);
          break;
      }
    }

    const { leftArm, rightArm } = this.playerArms;
    leftArm.position.x = THREE.MathUtils.damp(leftArm.position.x, lPosX, 24, dt);
    leftArm.position.y = THREE.MathUtils.damp(leftArm.position.y, lPosY, 24, dt);
    leftArm.position.z = THREE.MathUtils.damp(leftArm.position.z, lPosZ, 24, dt);
    leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, lRotX, 24, dt);
    leftArm.rotation.y = THREE.MathUtils.damp(leftArm.rotation.y, lRotY, 24, dt);
    leftArm.rotation.z = THREE.MathUtils.damp(leftArm.rotation.z, lRotZ, 24, dt);

    rightArm.position.x = THREE.MathUtils.damp(
      rightArm.position.x,
      rPosX,
      24,
      dt,
    );
    rightArm.position.y = THREE.MathUtils.damp(
      rightArm.position.y,
      rPosY,
      24,
      dt,
    );
    rightArm.position.z = THREE.MathUtils.damp(
      rightArm.position.z,
      rPosZ,
      24,
      dt,
    );
    rightArm.rotation.x = THREE.MathUtils.damp(
      rightArm.rotation.x,
      rRotX,
      24,
      dt,
    );
    rightArm.rotation.y = THREE.MathUtils.damp(
      rightArm.rotation.y,
      rRotY,
      24,
      dt,
    );
    rightArm.rotation.z = THREE.MathUtils.damp(
      rightArm.rotation.z,
      rRotZ,
      24,
      dt,
    );
  }

  private animateOpponentRig(dt: number, time: number) {
    const rig = this.opponentRig;
    const style = this.opponentProfile.style;
    const southpaw = this.opponentProfile.appearance.southpawStance ? -1 : 1;

    // Knockdown collapse pose
    if (this.aiState === 'knockdown') {
      rig.root.position.y = THREE.MathUtils.damp(rig.root.position.y, -0.68, 7, dt);
      rig.root.position.z = THREE.MathUtils.damp(
        rig.root.position.z,
        this.opponentBaseZ - 0.55,
        6,
        dt,
      );
      rig.pelvis.rotation.x = THREE.MathUtils.damp(
        rig.pelvis.rotation.x,
        -1.35,
        7,
        dt,
      );
      rig.leftShoulder.rotation.x = THREE.MathUtils.damp(
        rig.leftShoulder.rotation.x,
        -0.4,
        8,
        dt,
      );
      rig.rightShoulder.rotation.x = THREE.MathUtils.damp(
        rig.rightShoulder.rotation.x,
        -0.4,
        8,
        dt,
      );
      return;
    }

    rig.root.position.y = THREE.MathUtils.damp(rig.root.position.y, 0, 10, dt);
    rig.pelvis.rotation.x = THREE.MathUtils.damp(rig.pelvis.rotation.x, 0, 10, dt);

    // Style-authentic bob & weave
    let weaveX = Math.sin(time * 2.3) * 0.045;
    let bobY = Math.abs(Math.sin(time * 4.4)) * 0.032;
    let torsoYaw = -0.26 * southpaw;
    let rootZ = this.opponentBaseZ;

    if (style === 'peekaboo') {
      weaveX = Math.sin(time * 3.8) * 0.13;
      bobY = Math.abs(Math.sin(time * 3.8)) * 0.07;
      torsoYaw = Math.sin(time * 3.8) * 0.18;
      rootZ = this.opponentBaseZ + 0.08;
    } else if (style === 'philly_shell') {
      torsoYaw = -0.52 * southpaw;
      weaveX = Math.sin(time * 1.9) * 0.05;
    } else if (style === 'outboxer') {
      bobY = Math.abs(Math.sin(time * 5.8)) * 0.05;
      weaveX = Math.sin(time * 2.8) * 0.09;
    }

    if (this.aiState === 'dazed') {
      weaveX = Math.sin(time * 6.5) * 0.14;
      bobY = -0.05;
    }

    rig.root.position.x = THREE.MathUtils.damp(rig.root.position.x, weaveX, 9, dt);
    rig.root.position.z = THREE.MathUtils.damp(rig.root.position.z, rootZ, 8, dt);
    rig.pelvis.position.y = THREE.MathUtils.damp(
      rig.pelvis.position.y,
      0.94 + bobY,
      12,
      dt,
    );

    // Guard / Attack arm kinematics
    let lShoulderX = -0.82;
    let lShoulderZ = -0.18;
    let lElbowX = -1.65;

    let rShoulderX = -0.92;
    let rShoulderZ = 0.18;
    let rElbowX = -1.75;

    if (style === 'philly_shell') {
      lShoulderX = -0.45;
      lShoulderZ = 0.35;
      lElbowX = -1.35;
      rShoulderX = -1.05;
      rElbowX = -1.92;
    } else if (this.aiState === 'dazed') {
      lShoulderX = -0.25;
      lElbowX = -0.85;
      rShoulderX = -0.25;
      rElbowX = -0.85;
    }

    // Reset glove telegraph glow
    rig.leftGloveMat.emissive.setHex(0x000000);
    rig.leftGloveMat.emissiveIntensity = 0;
    rig.rightGloveMat.emissive.setHex(0x000000);
    rig.rightGloveMat.emissiveIntensity = 0;

    // Windup telegraph & strike extension
    if (this.aiState === 'windup' && this.aiCurrentAttack) {
      const atk = this.aiCurrentAttack;
      if (atk.side === 'left' || atk.type === 'left_hook') {
        lShoulderX = -0.45;
        lShoulderZ = -0.58;
        lElbowX = -1.35;
        torsoYaw += 0.28;
        rig.leftGloveMat.emissive.setHex(0xf43f5e);
        rig.leftGloveMat.emissiveIntensity = 0.85;
      } else {
        rShoulderX = -0.45;
        rShoulderZ = 0.58;
        rElbowX = -1.35;
        torsoYaw -= 0.28;
        rig.rightGloveMat.emissive.setHex(0xf43f5e);
        rig.rightGloveMat.emissiveIntensity = 0.85;
      }
    } else if (this.aiState === 'strike' && this.aiCurrentAttack) {
      const atk = this.aiCurrentAttack;
      const ext = Math.sin(
        (1 - this.aiTimer / atk.strikeDuration) * Math.PI,
      );
      if (atk.side === 'left') {
        lShoulderX = THREE.MathUtils.lerp(-0.85, -1.58, ext);
        lShoulderZ = THREE.MathUtils.lerp(-0.18, 0.22, ext);
        lElbowX = THREE.MathUtils.lerp(-1.5, -0.12, ext);
        torsoYaw -= 0.35 * ext;
      } else {
        rShoulderX = THREE.MathUtils.lerp(-0.92, -1.62, ext);
        rShoulderZ = THREE.MathUtils.lerp(0.18, -0.22, ext);
        rElbowX = THREE.MathUtils.lerp(-1.55, -0.1, ext);
        torsoYaw += 0.35 * ext;
      }
    }

    // Hit reactions
    let headPitch = 0.08;
    let headYaw = 0;
    let headRoll = 0;
    if (this.opponentHitReact.timer > 0) {
      const amt = this.opponentHitReact.timer / 0.28;
      headYaw = this.opponentHitReact.dirX * 0.55 * amt;
      headPitch = -this.opponentHitReact.dirY * 0.45 * amt;
      headRoll = -this.opponentHitReact.dirX * 0.28 * amt;
    } else if (this.aiState === 'dazed') {
      headRoll = Math.sin(time * 5.2) * 0.24;
    }

    rig.torso.rotation.y = THREE.MathUtils.damp(
      rig.torso.rotation.y,
      torsoYaw,
      14,
      dt,
    );
    rig.headGroup.rotation.x = THREE.MathUtils.damp(
      rig.headGroup.rotation.x,
      headPitch,
      18,
      dt,
    );
    rig.headGroup.rotation.y = THREE.MathUtils.damp(
      rig.headGroup.rotation.y,
      headYaw,
      18,
      dt,
    );
    rig.headGroup.rotation.z = THREE.MathUtils.damp(
      rig.headGroup.rotation.z,
      headRoll,
      18,
      dt,
    );

    rig.leftShoulder.rotation.x = THREE.MathUtils.damp(
      rig.leftShoulder.rotation.x,
      lShoulderX,
      20,
      dt,
    );
    rig.leftShoulder.rotation.z = THREE.MathUtils.damp(
      rig.leftShoulder.rotation.z,
      lShoulderZ,
      20,
      dt,
    );
    rig.leftElbow.rotation.x = THREE.MathUtils.damp(
      rig.leftElbow.rotation.x,
      lElbowX,
      20,
      dt,
    );

    rig.rightShoulder.rotation.x = THREE.MathUtils.damp(
      rig.rightShoulder.rotation.x,
      rShoulderX,
      20,
      dt,
    );
    rig.rightShoulder.rotation.z = THREE.MathUtils.damp(
      rig.rightShoulder.rotation.z,
      rShoulderZ,
      20,
      dt,
    );
    rig.rightElbow.rotation.x = THREE.MathUtils.damp(
      rig.rightElbow.rotation.x,
      rElbowX,
      20,
      dt,
    );
  }

  private updateParticles(dt: number) {
    if (this.arenaDust) {
      this.arenaDust.rotation.y += dt * 0.04;
    }

    if (this.shockwaveLife > 0) {
      this.shockwaveLife -= dt;
      const scale = 0.4 + (1 - Math.max(0, this.shockwaveLife) / 0.24) * 2.2;
      this.shockwaveRing.scale.setScalar(scale);
      const mat = this.shockwaveRing.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (this.shockwaveLife / 0.24) * 0.9);
      if (this.shockwaveLife <= 0) {
        this.shockwaveRing.visible = false;
      }
    }

    for (const drop of this.droplets) {
      if (drop.life > 0) {
        drop.life -= dt;
        drop.vel.y -= 7.8 * dt;
        _vec3b.copy(drop.vel).multiplyScalar(dt);
        drop.mesh.position.add(_vec3b);
        if (drop.life <= 0) {
          drop.mesh.visible = false;
        }
      }
    }
  }

  private updateFlashes(dt: number) {
    for (let i = 0; i < this.cameraFlashes.length; i++) {
      if (this.flashTimers[i] > 0) {
        this.flashTimers[i] -= dt;
        this.cameraFlashes[i].intensity = 24;
      } else {
        this.cameraFlashes[i].intensity = 0;
        if (Math.random() < 0.012) {
          this.flashTimers[i] = 0.07;
        }
      }
    }
  }

  private pushHudState() {
    this.onHudUpdate({
      playerHp: Math.ceil(this.playerHp),
      playerMaxHp: this.playerMaxHp,
      playerStamina: Math.round(this.playerStamina),
      playerMaxStamina: this.playerMaxStamina,
      playerGuardHp: Math.round(this.playerGuardHp),
      titanRage: Math.round(this.titanRage),
      opponentHp: Math.ceil(this.opponentHp),
      opponentMaxHp: this.opponentMaxHp,
      opponentGuardHp: Math.round(this.opponentGuardHp),
      opponentStun: Math.round(this.opponentStun),
      opponentDazed: this.aiState === 'dazed',
      round: this.round,
      totalRounds: this.totalRounds,
      roundTimeRemaining: Math.max(0, Math.ceil(this.roundTimeRemaining)),
      phase: this.phase,
      knockdownTarget: this.knockdownTarget,
      knockdownCount: this.knockdownCount,
      comboCount: this.comboCount,
      activeComboName: this.activeComboName,
      activeChain: [...this.comboChain],
      nextHintPunch: this.nextHintPunch,
      counterWindowActive: this.counterWindowTimer > 0,
      eventBanner: this.eventBanner,
      playerHitFlash: this.playerHitFlash,
      opponentTelegraph:
        this.aiState === 'windup' && this.aiCurrentAttack
          ? this.aiCurrentAttack.side
          : 'none',
      isBlocking: this.isBlocking,
      outcome: this.outcome,
    });
  }

  public getComboNextLabel(): string | null {
    return this.nextHintPunch ? PUNCH_LABELS[this.nextHintPunch] : null;
  }

  public applyRemoteMatchState(state: {
    phase: FightHudState['phase'];
    round: number;
    totalRounds: number;
    roundTimeRemaining: number;
    knockdownTargetSlot: 0 | 1 | null;
    knockdownCount: number;
    fighters: [OnlineFighterSnapshot, OnlineFighterSnapshot];
  }) {
    if (!this.onlineBridge || this.phase === 'finished') return;
    const youSlot = this.onlineBridge.youSlot;
    const oppSlot: 0 | 1 = youSlot === 0 ? 1 : 0;
    const me = state.fighters[youSlot];
    const opp = state.fighters[oppSlot];

    const prevPhase = this.phase;
    this.phase = state.phase;
    this.round = state.round;
    this.totalRounds = state.totalRounds;
    this.roundTimeRemaining = state.roundTimeRemaining;
    this.knockdownTarget =
      state.knockdownTargetSlot === null
        ? null
        : state.knockdownTargetSlot === youSlot
          ? 'player'
          : 'opponent';
    this.knockdownCount = state.knockdownCount;

    this.playerHp = me.hp;
    this.playerMaxHp = me.maxHp;
    this.playerStamina = me.stamina;
    this.playerGuardHp = me.guardHp;
    this.titanRage = me.titanRage;
    this.isBlocking = me.isBlocking;
    this.playerScore = me.score;

    this.opponentHp = opp.hp;
    this.opponentMaxHp = opp.maxHp;
    this.opponentGuardHp = opp.guardHp;
    this.opponentStun = opp.stun;
    this.opponentScore = opp.score;

    if (this.phase === 'knockdown' && this.knockdownTarget === 'opponent') {
      this.aiState = 'knockdown';
    } else if (opp.dazed) {
      this.aiState = 'dazed';
    } else if (this.aiState === 'knockdown' || this.aiState === 'dazed') {
      this.aiState = 'idle';
    }

    if (prevPhase === 'intro' && state.phase === 'fighting') {
      soundEngine.playBell(1);
    } else if (prevPhase === 'fighting' && state.phase === 'round_break') {
      soundEngine.playBell(2);
    }

    this.pushHudState();
  }

  public applyRemoteMatchEvent(ev: OnlineMatchEvent) {
    if (!this.onlineBridge || this.phase === 'finished') return;
    const youSlot = this.onlineBridge.youSlot;
    const isMine = ev.actorSlot === youSlot;

    if (ev.type === 'punch_start' && !isMine && ev.punchType) {
      const side: 'left' | 'right' | 'center' =
        ev.punchType === 'jab' || ev.punchType === 'left_hook'
          ? 'left'
          : ev.punchType === 'uppercut'
            ? 'center'
            : 'right';
      this.aiState = 'strike';
      this.aiTimer = 0.24;
      this.aiCurrentAttack = {
        side,
        type: ev.punchType,
        windupDuration: 0.1,
        strikeDuration: 0.24,
        damage: 10,
        hitChecked: true,
      };
      soundEngine.playWhoosh(0.95);
    } else if (ev.type === 'dodge' && !isMine) {
      this.opponentHitReact = {
        dirX: ev.dodgeDir === 'dodge_right' ? 0.65 : -0.65,
        dirY: 0,
        timer: 0.3,
      };
      soundEngine.playWhoosh(1.2);
    } else if (ev.type === 'punch_hit') {
      if (isMine) {
        this.comboCount++;
        const isHeavy = Boolean(ev.isCounter || ev.comboName || ev.punchType === 'uppercut');
        _vec3.set(0, 1.52, this.opponentBaseZ + 0.14);
        this.spawnImpactEffects(_vec3, isHeavy, Boolean(ev.isCounter));
        this.opponentHitReact = {
          dirX: ev.punchType === 'left_hook' ? 0.9 : -0.6,
          dirY: ev.punchType === 'uppercut' ? 1.1 : 0.4,
          timer: 0.28,
        };
        if (ev.comboName) {
          this.activeComboName = ev.comboName;
          this.emitBanner(ev.comboName, 'gold');
        } else if (ev.isCounter) {
          this.emitBanner('¡CONTRAGOLPE LETAL!', 'gold');
        }
        soundEngine.playImpact(isHeavy ? 1.35 : 1.0, isHeavy);
      } else {
        this.playerHitFlash = Date.now();
        this.cameraShake = 0.075;
        this.comboChain = [];
        this.comboCount = 0;
        this.activeComboName = null;
        soundEngine.playImpact(1.15, false);
      }
    } else if (ev.type === 'punch_blocked') {
      soundEngine.playBlock();
    } else if (ev.type === 'punch_dodged') {
      if (isMine) {
        this.counterWindowTimer = 0.98;
        this.emitBanner('¡ESQUIVE PERFECTO! ¡CONTRAGOLPEA!', 'cyan');
      } else {
        this.emitBanner('¡RIVAL ESQUIVÓ!', 'neutral');
      }
    } else if (ev.type === 'knockdown') {
      soundEngine.playCrowdCheer(1.0);
      this.emitBanner(
        isMine ? '¡HAS CAÍDO A LA LONA!' : '¡RIVAL EN LA LONA!',
        isMine ? 'crimson' : 'gold',
      );
    } else if (ev.type === 'banner' && ev.text) {
      this.emitBanner(ev.text, 'gold');
    }
  }

  public applyRemoteMatchFinished(result: FightResult, forfeit = false) {
    this.phase = 'finished';
    this.knockdownTarget = null;
    this.outcome = result;
    if (forfeit) {
      this.emitBanner('¡EL RIVAL ABANDONÓ EL RING!', 'gold');
    }
    soundEngine.playBell(3);
    this.pushHudState();
  }

  public destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });

    this.scene.environment?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
