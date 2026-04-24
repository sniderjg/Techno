"use client";

import { useEffect, useRef, useState } from "react";

type Vec = { x: number; y: number };

type Fighter = {
  name: string;
  color: string;
  glow: string;
  pos: Vec;
  vel: Vec;
  facing: number;
  hp: number;
  maxHp: number;
  swingT: number;
  deathT: number;
  car: boolean;
  power: number;
  controls: { up: string; down: string; left: string; right: string; attack: string };
};

type Enemy = {
  kind: "robot" | "nano" | "drone" | "mech";
  pos: Vec;
  vel: Vec;
  hp: number;
  maxHp: number;
  r: number;
  hitT: number;
};

type Particle = {
  pos: Vec;
  vel: Vec;
  life: number;
  max: number;
  color: string;
  size: number;
};

const W = 900;
const H = 560;

function LifeMeter({
  label,
  color,
  glow,
  hp,
  max,
  align = "left",
}: {
  label: string;
  color: string;
  glow: string;
  hp: number;
  max: number;
  align?: "left" | "right";
}) {
  const pct = Math.max(0, Math.min(1, hp / max));
  const low = pct < 0.3;
  return (
    <div className={`flex flex-1 flex-col gap-1 ${align === "right" ? "items-end" : "items-start"}`}>
      <div className="flex w-full items-baseline justify-between text-xs font-bold tracking-widest">
        <span style={{ color }}>{label}</span>
        <span className={low ? "animate-pulse text-red-400" : "text-white/70"}>
          {Math.max(0, Math.ceil(hp))} / {max}
        </span>
      </div>
      <div
        className="relative h-4 w-full overflow-hidden rounded-full border border-white/20 bg-black/60"
        style={{ boxShadow: `0 0 14px ${glow}` }}
      >
        <div
          className="h-full transition-[width] duration-150 ease-out"
          style={{
            width: `${pct * 100}%`,
            background: `linear-gradient(90deg, ${color}, ${color}cc)`,
            boxShadow: low ? `0 0 10px ${color}` : undefined,
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0,transparent_18px,rgba(0,0,0,0.25)_18px,rgba(0,0,0,0.25)_19px)]" />
      </div>
    </div>
  );
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const audioRef = useRef<{
    ctx: AudioContext;
    master: GainNode;
    timer: number | null;
    step: number;
    nextTime: number;
    patternIdx: number;
  } | null>(null);
  const [started, setStarted] = useState(false);
  const [hudScore, setHudScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [muted, setMuted] = useState(false);
  const [johnnyHp, setJohnnyHp] = useState({ hp: 100, max: 100 });
  const [hudsonHp, setHudsonHp] = useState({ hp: 150, max: 150 });

  const startMusic = () => {
    if (audioRef.current) return;
    const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.35;
    master.connect(ctx.destination);

    const ALL16 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
    const ODDS = [1, 3, 5, 7, 9, 11, 13, 15];
    const EVENS = [0, 2, 4, 6, 8, 10, 12, 14];
    type Pattern = {
      bpm: number;
      kickSteps: number[];
      clapSteps: number[];
      hatSteps: number[];
      hatAccentSteps: number[];
      bassSteps: number[];
      bass: number[];
      bassType: OscillatorType;
      arpSteps: number[];
      arp: number[];
      arpType: OscillatorType;
      stabSteps: number[];
      stabFreqs: number[];
      stabType: OscillatorType;
    };
    const patterns: Pattern[] = [
      // Wave 1 — Classic four-on-the-floor techno (UNCHANGED)
      {
        bpm: 128,
        kickSteps: [0, 4, 8, 12],
        clapSteps: [4, 12],
        hatSteps: ODDS,
        hatAccentSteps: [3, 7, 11, 15],
        bassSteps: ALL16,
        bass: [55, 55, 82.4, 55, 65.4, 55, 73.4, 55],
        bassType: "sawtooth",
        arpSteps: ALL16,
        arp: [329.6, 392, 523.2, 659.2, 523.2, 392, 659.2, 783.9],
        arpType: "square",
        stabSteps: [],
        stabFreqs: [],
        stabType: "square",
      },
      // Wave 2 — Industrial / dark techno: snappy off-beat claps, chord stabs, no arp
      {
        bpm: 135,
        kickSteps: [0, 4, 8, 12],
        clapSteps: [2, 6, 10, 14],
        hatSteps: EVENS,
        hatAccentSteps: [0, 8],
        bassSteps: [0, 3, 4, 7, 8, 11, 12, 15],
        bass: [41.2, 41.2, 49, 41.2, 55, 41.2, 61.7, 41.2],
        bassType: "square",
        arpSteps: [],
        arp: [],
        arpType: "square",
        stabSteps: [0, 8],
        stabFreqs: [110, 138.6, 164.8],
        stabType: "sawtooth",
      },
      // Wave 3 — Rave / trance: rolling 8th-note bass, euphoric triangle arp, 16th hats
      {
        bpm: 140,
        kickSteps: [0, 4, 8, 12],
        clapSteps: [4, 12],
        hatSteps: ALL16,
        hatAccentSteps: [2, 6, 10, 14],
        bassSteps: EVENS,
        bass: [73.4, 73.4, 87.3, 73.4, 98, 73.4, 87.3, 65.4],
        bassType: "sawtooth",
        arpSteps: EVENS,
        arp: [440, 554.4, 659.2, 880, 659.2, 554.4, 880, 1108.7],
        arpType: "triangle",
        stabSteps: [],
        stabFreqs: [],
        stabType: "square",
      },
      // Wave 4 — Dub techno: half-time kick, sparse clap, deep triangle bass, long chord stabs
      {
        bpm: 120,
        kickSteps: [0, 8],
        clapSteps: [12],
        hatSteps: [2, 6, 10, 14],
        hatAccentSteps: [],
        bassSteps: [0, 4, 8, 12],
        bass: [55, 55, 49, 55],
        bassType: "triangle",
        arpSteps: [],
        arp: [],
        arpType: "square",
        stabSteps: [0, 6],
        stabFreqs: [220, 261.6, 329.6, 392],
        stabType: "triangle",
      },
      // Wave 5 — Hardcore / gabber: driving 8th-note kicks, fast aggressive saw
      {
        bpm: 160,
        kickSteps: EVENS,
        clapSteps: [4, 12],
        hatSteps: ODDS,
        hatAccentSteps: [1, 5, 9, 13],
        bassSteps: ALL16,
        bass: [49, 49, 65.4, 49, 55, 49, 73.4, 82.4],
        bassType: "sawtooth",
        arpSteps: [0, 4, 8, 12],
        arp: [261.6, 329.6, 392, 523.2],
        arpType: "square",
        stabSteps: [0, 8],
        stabFreqs: [82.4, 98, 123.5],
        stabType: "sawtooth",
      },
    ];
    let current = patterns[0];
    const stepDur = () => 60 / current.bpm / 4;

    const kick = (t: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      g.gain.setValueAtTime(1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.3);
    };
    const hat = (t: number, accent: boolean) => {
      const bufSize = 2048;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 7000;
      const g = ctx.createGain();
      g.gain.setValueAtTime(accent ? 0.35 : 0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (accent ? 0.08 : 0.04));
      src.connect(hp).connect(g).connect(master);
      src.start(t);
      src.stop(t + 0.1);
    };
    const clap = (t: number) => {
      const bufSize = 4096;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1500;
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.6, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      src.connect(bp).connect(g).connect(master);
      src.start(t);
      src.stop(t + 0.2);
    };
    const bass = (t: number, freq: number) => {
      const o = ctx.createOscillator();
      o.type = current.bassType;
      o.frequency.value = freq;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1200, t);
      lp.frequency.exponentialRampToValueAtTime(200, t + 0.2);
      lp.Q.value = 6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + stepDur() * 1.8);
      o.connect(lp).connect(g).connect(master);
      o.start(t);
      o.stop(t + stepDur() * 2);
    };
    const stab = (t: number, freqs: number[], type: OscillatorType) => {
      if (!freqs.length) return;
      for (const f of freqs) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = f;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(3200, t);
        lp.frequency.exponentialRampToValueAtTime(500, t + 0.35);
        const g = ctx.createGain();
        const amp = 0.11 / Math.sqrt(freqs.length);
        g.gain.setValueAtTime(amp, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        o.connect(lp).connect(g).connect(master);
        o.start(t);
        o.stop(t + 0.45);
      }
    };
    const arp = (t: number, freq: number) => {
      const o = ctx.createOscillator();
      o.type = current.arpType;
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.2);
    };

    const schedule = () => {
      const a = audioRef.current;
      if (!a) return;
      current = patterns[a.patternIdx % patterns.length];
      const lookahead = 0.2;
      while (a.nextTime < ctx.currentTime + lookahead) {
        const s = a.step % 16;
        if (current.kickSteps.includes(s)) kick(a.nextTime);
        if (current.clapSteps.includes(s)) clap(a.nextTime);
        if (current.hatSteps.includes(s))
          hat(a.nextTime, current.hatAccentSteps.includes(s));
        if (current.bassSteps.includes(s) && current.bass.length)
          bass(a.nextTime, current.bass[a.step % current.bass.length]);
        if (current.arpSteps.includes(s) && current.arp.length)
          arp(a.nextTime, current.arp[a.step % current.arp.length]);
        if (current.stabSteps.includes(s))
          stab(a.nextTime, current.stabFreqs, current.stabType);
        a.step++;
        a.nextTime += stepDur();
      }
    };

    const state = {
      ctx,
      master,
      timer: window.setInterval(schedule, 40) as unknown as number,
      step: 0,
      nextTime: ctx.currentTime + 0.1,
      patternIdx: 0,
    };
    audioRef.current = state;
  };

  const stopMusic = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.timer) clearInterval(a.timer);
    a.ctx.close();
    audioRef.current = null;
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.master.gain.value = muted ? 0 : 0.35;
    }
  }, [muted]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.patternIdx = (wave - 1);
    }
  }, [wave]);

  useEffect(() => () => stopMusic(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      keysRef.current[e.key.toLowerCase()] = down;
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, []);

  useEffect(() => {
    if (!started) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;

    const johnny: Fighter = {
      name: "TECHNOBLADE",
      color: "#ff2a3c",
      glow: "#ff6b7a",
      pos: { x: 640, y: H / 2 },
      vel: { x: 0, y: 0 },
      facing: -1,
      hp: 100,
      maxHp: 100,
      swingT: 0,
      deathT: 0,
      car: true,
      power: 1,
      controls: {
        up: "arrowup",
        down: "arrowdown",
        left: "arrowleft",
        right: "arrowright",
        attack: " ",
      },
    };
    const hudson: Fighter = {
      name: "TECHNO MAN",
      color: "#2a7cff",
      glow: "#6bb0ff",
      pos: { x: 260, y: H / 2 },
      vel: { x: 0, y: 0 },
      facing: 1,
      hp: 150,
      maxHp: 150,
      swingT: 0,
      deathT: 0,
      car: false,
      power: 1.8,
      controls: { up: "w", down: "s", left: "a", right: "d", attack: "f" },
    };
    const robert = {
      pos: { x: 450, y: H / 2 + 80 },
      vel: { x: 0, y: 0 },
      biteT: 0,
      target: null as Enemy | null,
    };

    type AllyMech = {
      owner: Fighter;
      pos: Vec;
      vel: Vec;
      color: string;
      glow: string;
      bodyColor: string;
      attackT: number;
      facing: number;
    };
    const allyMechs: AllyMech[] = [
      {
        owner: johnny,
        pos: { x: johnny.pos.x - 50, y: johnny.pos.y + 40 },
        vel: { x: 0, y: 0 },
        color: "#ff2a3c",
        glow: "#ff6b7a",
        bodyColor: "#7a1a22",
        attackT: 0,
        facing: 1,
      },
      {
        owner: hudson,
        pos: { x: hudson.pos.x + 50, y: hudson.pos.y + 40 },
        vel: { x: 0, y: 0 },
        color: "#2a7cff",
        glow: "#6bb0ff",
        bodyColor: "#1a3a7a",
        attackT: 0,
        facing: -1,
      },
    ];

    const fighters = [johnny, hudson];
    const enemies: Enemy[] = [];
    const particles: Particle[] = [];
    let score = 0;
    let waveNum = 1;
    let spawnTimer = 0;
    let tick = 0;
    let over = false;
    let activeIdx = 0;
    const bench: Vec[] = [
      { x: 60, y: H - 60 },
      { x: W - 60, y: H - 60 },
    ];

    const beginTurn = () => {
      fighters.forEach((f, i) => {
        if (i === activeIdx) {
          f.hp = f.maxHp;
          f.deathT = 0;
          f.pos.x = W / 2;
          f.pos.y = H / 2;
        } else {
          f.pos.x = bench[i].x;
          f.pos.y = bench[i].y;
          f.vel.x = 0;
          f.vel.y = 0;
        }
      });
    };
    beginTurn();

    const spawnWave = (n: number) => {
      const count = 3 + n * 2;
      for (let i = 0; i < count; i++) {
        const edge = Math.floor(Math.random() * 4);
        let x = 0,
          y = 0;
        if (edge === 0) {
          x = Math.random() * W;
          y = -30;
        } else if (edge === 1) {
          x = W + 30;
          y = Math.random() * H;
        } else if (edge === 2) {
          x = Math.random() * W;
          y = H + 30;
        } else {
          x = -30;
          y = Math.random() * H;
        }
        const roll = Math.random();
        const mechChance = Math.min(0.05 + n * 0.04, 0.35);
        let kind: Enemy["kind"];
        if (roll < mechChance) kind = "mech";
        else if (roll < 0.55) kind = "robot";
        else if (roll < 0.85) kind = "nano";
        else kind = "drone";
        const hp = kind === "mech" ? 90 : kind === "robot" ? 30 : kind === "nano" ? 15 : 45;
        const r = kind === "mech" ? 28 : kind === "robot" ? 20 : kind === "nano" ? 12 : 24;
        enemies.push({
          kind,
          pos: { x, y },
          vel: { x: 0, y: 0 },
          hp,
          maxHp: hp,
          r,
          hitT: 0,
        });
      }
    };
    spawnWave(waveNum);

    const emit = (pos: Vec, color: string, n = 8, speed = 3) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = Math.random() * speed + 1;
        particles.push({
          pos: { x: pos.x, y: pos.y },
          vel: { x: Math.cos(a) * s, y: Math.sin(a) * s },
          life: 30,
          max: 30,
          color,
          size: Math.random() * 3 + 1.5,
        });
      }
    };

    const moveFighter = (f: Fighter) => {
      if (fighters[activeIdx] !== f) {
        f.vel.x = 0;
        f.vel.y = 0;
        return;
      }
      if (f.hp <= 0) {
        if (f.deathT === 0) emit(f.pos, f.glow, 24, 5);
        f.deathT++;
        f.vel.x = 0;
        f.vel.y = 0;
        return;
      }
      const k = keysRef.current;
      let dx = 0,
        dy = 0;
      if (k[f.controls.up]) dy -= 1;
      if (k[f.controls.down]) dy += 1;
      if (k[f.controls.left]) {
        dx -= 1;
        f.facing = -1;
      }
      if (k[f.controls.right]) {
        dx += 1;
        f.facing = 1;
      }
      const len = Math.hypot(dx, dy) || 1;
      const speed = f.car ? 4.6 : 3.2;
      f.vel.x = (dx / len) * speed;
      f.vel.y = (dy / len) * speed;
      const pad = f.car ? 34 : 24;
      f.pos.x = Math.max(pad, Math.min(W - pad, f.pos.x + f.vel.x));
      f.pos.y = Math.max(pad, Math.min(H - pad, f.pos.y + f.vel.y));

      if (k[f.controls.attack] && f.swingT <= 0) {
        f.swingT = 18;
      }
      if (f.swingT > 0) f.swingT--;
    };

    const bladeHit = (f: Fighter, e: Enemy) => {
      if (f.hp <= 0) return false;
      if (f.swingT < 6 || f.swingT > 16) return false;
      const reach = f.car ? 90 : 70;
      const by = f.pos.y;
      const bxFront = f.pos.x + f.facing * reach * 0.5;
      const bxBack = f.pos.x - f.facing * reach * 0.5;
      const dF = Math.hypot(bxFront - e.pos.x, by - e.pos.y);
      const dB = Math.hypot(bxBack - e.pos.x, by - e.pos.y);
      return dF < reach * 0.7 + e.r || dB < reach * 0.7 + e.r;
    };

    const updateRobert = () => {
      let best: Enemy | null = null;
      let bestD = Infinity;
      for (const e of enemies) {
        const d = Math.hypot(e.pos.x - robert.pos.x, e.pos.y - robert.pos.y);
        if (d < bestD) {
          bestD = d;
          best = e;
        }
      }
      robert.target = best;
      const follow = !best || bestD > 260;
      const active = fighters[activeIdx];
      const cx = active.hp > 0 ? active.pos.x : W / 2;
      const cy = active.hp > 0 ? active.pos.y : H / 2;
      const tx = follow ? cx : best!.pos.x;
      const ty = follow ? cy + 60 : best!.pos.y;
      const dx = tx - robert.pos.x;
      const dy = ty - robert.pos.y;
      const d = Math.hypot(dx, dy) || 1;
      const spd = follow ? 2.6 : 3.6;
      robert.vel.x = (dx / d) * spd;
      robert.vel.y = (dy / d) * spd;
      robert.pos.x += robert.vel.x;
      robert.pos.y += robert.vel.y;

      if (robert.biteT > 0) robert.biteT--;
      if (best && bestD < 42 && robert.biteT <= 0) {
        best.hp -= 12;
        best.hitT = 8;
        robert.biteT = 30;
        emit(best.pos, "#b8f3ff", 10, 4);
      }
    };

    const updateAllyMechs = () => {
      for (const m of allyMechs) {
        const isActive = fighters[activeIdx] === m.owner;
        if (!isActive) {
          const idx = fighters.indexOf(m.owner);
          const b = bench[idx];
          m.pos.x += (b.x + (idx === 0 ? 30 : -30) - m.pos.x) * 0.1;
          m.pos.y += (b.y - 30 - m.pos.y) * 0.1;
          continue;
        }
        const anchorX = m.owner.pos.x - m.facing * 55;
        const anchorY = m.owner.pos.y + 30;
        let best: Enemy | null = null;
        let bestD = Infinity;
        for (const e of enemies) {
          const d = Math.hypot(e.pos.x - m.pos.x, e.pos.y - m.pos.y);
          if (d < bestD) {
            bestD = d;
            best = e;
          }
        }
        const engage = best && bestD < 220;
        const tx = engage ? best!.pos.x : anchorX;
        const ty = engage ? best!.pos.y : anchorY;
        const dx = tx - m.pos.x;
        const dy = ty - m.pos.y;
        const d = Math.hypot(dx, dy) || 1;
        const spd = engage ? 3.2 : 2.8;
        m.vel.x = (dx / d) * spd;
        m.vel.y = (dy / d) * spd;
        m.pos.x += m.vel.x;
        m.pos.y += m.vel.y;
        if (Math.abs(m.vel.x) > 0.1) m.facing = m.vel.x > 0 ? 1 : -1;
        m.pos.x = Math.max(24, Math.min(W - 24, m.pos.x));
        m.pos.y = Math.max(24, Math.min(H - 24, m.pos.y));

        if (m.attackT > 0) m.attackT--;
        if (best && bestD < 56 && m.attackT <= 0) {
          best.hp -= 8;
          best.hitT = 6;
          m.attackT = 28;
          emit(best.pos, m.glow, 8, 4);
        }
      }
    };

    const drawAllyMech = (m: AllyMech) => {
      const { x, y } = m.pos;
      const swinging = m.attackT > 18;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(m.facing, 1);
      ctx.shadowBlur = 20;
      ctx.shadowColor = m.glow;

      ctx.fillStyle = m.bodyColor;
      ctx.fillRect(-18, -22, 36, 36);
      ctx.fillStyle = m.color;
      ctx.fillRect(-18, -22, 36, 6);

      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(0, -26, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd86b";
      ctx.fillRect(-6, -28, 12, 3);
      ctx.fillStyle = "#ffe27a";
      ctx.beginPath();
      ctx.arc(0, -10, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = m.color;
      ctx.fillRect(-26, -18, 8, 14);
      ctx.fillRect(18, -18, 8, 14);

      ctx.fillStyle = m.bodyColor;
      ctx.fillRect(-16, 14, 12, 18);
      ctx.fillRect(4, 14, 12, 18);
      ctx.fillStyle = m.color;
      ctx.fillRect(-16, 28, 12, 4);
      ctx.fillRect(4, 28, 12, 4);

      const armAngle = swinging ? -0.4 : 0.2;
      ctx.save();
      ctx.translate(16, -6);
      ctx.rotate(armAngle);
      ctx.fillStyle = m.bodyColor;
      ctx.fillRect(0, -5, 22, 10);
      ctx.shadowBlur = 18;
      ctx.shadowColor = "#9ef3ff";
      ctx.fillStyle = "#e9fbff";
      ctx.fillRect(18, -2, 28, 4);
      ctx.restore();

      ctx.restore();

      ctx.fillStyle = "#fff";
      ctx.font = "bold 9px ui-sans-serif, system-ui";
      ctx.textAlign = "center";
      ctx.fillText(`${m.owner.name} MECH`, x, y - 38);
    };

    const drawGrid = () => {
      ctx.fillStyle = "#05070d";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(80,220,255,0.08)";
      ctx.lineWidth = 1;
      const off = (tick * 0.6) % 40;
      for (let x = -off; x < W; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = -off; y < H; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      const g = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, W * 0.7);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,0.7)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    };

    const drawCar = (f: Fighter) => {
      ctx.save();
      ctx.scale(f.facing, 1);
      ctx.shadowBlur = 20;
      ctx.shadowColor = f.glow;

      ctx.fillStyle = "rgba(120,220,255,0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 28, 34, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1a1a22";
      ctx.beginPath();
      ctx.moveTo(-30, 18);
      ctx.lineTo(-22, 6);
      ctx.lineTo(22, 6);
      ctx.lineTo(32, 18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = f.color;
      ctx.fillRect(-30, 14, 62, 10);
      ctx.fillStyle = f.glow;
      ctx.fillRect(-30, 22, 62, 3);

      ctx.fillStyle = "#9ef3ff";
      ctx.fillRect(26, 8, 8, 6);
      ctx.fillStyle = "#ffe27a";
      ctx.beginPath();
      ctx.arc(-28, 18, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(158,243,255,0.9)";
      const flameLen = 8 + Math.sin(tick * 0.8) * 3;
      ctx.beginPath();
      ctx.moveTo(-30, 16);
      ctx.lineTo(-30 - flameLen, 18);
      ctx.lineTo(-30, 20);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    };

    const drawFighter = (f: Fighter) => {
      const { x, y } = f.pos;
      const dead = f.hp <= 0;
      const fade = dead ? Math.max(0, 1 - f.deathT / 60) : 1;
      if (fade <= 0) {
        ctx.fillStyle = f.color;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(x - 18, y + 8, 36, 4);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#fff";
        ctx.font = "bold 10px ui-sans-serif, system-ui";
        ctx.textAlign = "center";
        ctx.fillText(f.name + " DOWN", x, y - 6);
        return;
      }
      ctx.save();
      ctx.globalAlpha = fade;
      if (dead) {
        ctx.translate(x, y + f.deathT * 0.3);
        ctx.rotate(((f.deathT * 1.5) / 60) * (Math.PI / 2));
      } else {
        ctx.translate(x, y);
      }

      if (f.car) drawCar(f);

      ctx.shadowBlur = 18;
      ctx.shadowColor = f.glow;

      const bodyY = f.car ? -6 : 0;
      ctx.translate(0, bodyY);

      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(0, -12, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffd86b";
      ctx.fillRect(-5, -14, 10, 3);

      ctx.fillStyle = f.color;
      ctx.fillRect(-12, -4, 24, 22);

      ctx.fillStyle = "#ffe27a";
      ctx.beginPath();
      ctx.arc(0, 4, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = f.color;
      ctx.fillRect(-14, 18, 8, 14);
      ctx.fillRect(6, 18, 8, 14);

      const swinging = f.swingT > 0;
      const swingProg = 1 - f.swingT / 18;
      const drawBlade = (side: 1 | -1) => {
        const bladeAngle = swinging
          ? (-0.9 + swingProg * 1.8) * f.facing * side
          : -0.2 * f.facing * side;
        ctx.save();
        ctx.translate(f.facing * side * 10, 2);
        ctx.rotate(bladeAngle);
        ctx.shadowBlur = 22;
        ctx.shadowColor = "#9ef3ff";
        ctx.fillStyle = "#e9fbff";
        ctx.fillRect(0, -2, 60 * side, 4);
        ctx.fillStyle = "#6fe4ff";
        ctx.fillRect(0, -1, 60 * side, 2);
        ctx.fillStyle = "#333";
        ctx.fillRect(-6 * side, -3, 8, 6);
        ctx.restore();
      };
      drawBlade(1);
      drawBlade(-1);

      ctx.restore();

      if (!dead) {
        ctx.fillStyle = "#111";
        ctx.fillRect(x - 22, y - 32, 44, 5);
        ctx.fillStyle = f.color;
        ctx.fillRect(x - 22, y - 32, 44 * (f.hp / f.maxHp), 5);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 10px ui-sans-serif, system-ui";
        ctx.textAlign = "center";
        ctx.fillText(f.name, x, y - 36);
      }
    };

    const drawRobert = () => {
      const { x, y } = robert.pos;
      ctx.save();
      ctx.translate(x, y);
      const facing = robert.vel.x >= 0 ? 1 : -1;
      ctx.scale(facing, 1);

      ctx.shadowBlur = 14;
      ctx.shadowColor = "#8ef0ff";

      ctx.fillStyle = "#b5f0ff";
      ctx.fillRect(-18, -6, 30, 16);
      ctx.fillStyle = "#7fd6ee";
      ctx.fillRect(-18, -6, 30, 4);

      ctx.fillStyle = "#e4fbff";
      ctx.beginPath();
      ctx.arc(14, -4, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#6ed0e8";
      ctx.beginPath();
      ctx.moveTo(9, -12);
      ctx.lineTo(14, -18);
      ctx.lineTo(18, -11);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(16, -12);
      ctx.lineTo(20, -18);
      ctx.lineTo(23, -10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#ff3344";
      ctx.shadowColor = "#ff5566";
      ctx.beginPath();
      ctx.arc(17, -4, 1.8, 0, Math.PI * 2);
      ctx.fill();

      if (robert.biteT > 20) {
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(25, 5);
        ctx.lineTo(20, 3);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = "#b5f0ff";
      const legOff = Math.sin(tick * 0.4) * 2;
      ctx.fillRect(-14, 8, 4, 8 + legOff);
      ctx.fillRect(-4, 8, 4, 8 - legOff);
      ctx.fillRect(4, 8, 4, 8 + legOff);
      ctx.fillRect(10, 8, 4, 8 - legOff);

      ctx.fillStyle = "#7fd6ee";
      ctx.beginPath();
      ctx.moveTo(-18, -2);
      ctx.lineTo(-28, -8 + Math.sin(tick * 0.3) * 3);
      ctx.lineTo(-18, 2);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      ctx.fillStyle = "#fff";
      ctx.font = "bold 9px ui-sans-serif, system-ui";
      ctx.textAlign = "center";
      ctx.fillText("ROBERT", x, y - 22);
    };

    const drawEnemy = (e: Enemy) => {
      const { x, y } = e.pos;
      const flash = e.hitT > 0;
      ctx.save();
      ctx.translate(x, y);
      if (e.kind === "mech") {
        ctx.fillStyle = flash ? "#fff" : "#6a5a7a";
        ctx.fillRect(-22, -18, 44, 30);
        ctx.fillStyle = flash ? "#fff" : "#9280a8";
        ctx.fillRect(-22, -18, 44, 5);
        ctx.fillStyle = flash ? "#fff" : "#ff2244";
        ctx.fillRect(-16, -10, 7, 7);
        ctx.fillRect(9, -10, 7, 7);
        ctx.fillStyle = flash ? "#fff" : "#3a3042";
        ctx.fillRect(-30, -8, 10, 18);
        ctx.fillRect(20, -8, 10, 18);
        ctx.fillStyle = flash ? "#fff" : "#ffbb33";
        ctx.fillRect(-32, 6, 6, 3);
        ctx.fillRect(26, 6, 6, 3);
        ctx.fillStyle = flash ? "#fff" : "#2a2230";
        ctx.fillRect(-16, 12, 10, 14);
        ctx.fillRect(6, 12, 10, 14);
      } else if (e.kind === "robot") {
        ctx.fillStyle = flash ? "#fff" : "#555";
        ctx.fillRect(-14, -14, 28, 24);
        ctx.fillStyle = flash ? "#fff" : "#ff4455";
        ctx.fillRect(-8, -8, 5, 5);
        ctx.fillRect(3, -8, 5, 5);
        ctx.fillStyle = flash ? "#fff" : "#333";
        ctx.fillRect(-10, 10, 6, 8);
        ctx.fillRect(4, 10, 6, 8);
      } else if (e.kind === "nano") {
        ctx.fillStyle = flash ? "#fff" : "#8f6";
        ctx.beginPath();
        ctx.arc(0, 0, e.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#3f2";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, e.r - 3, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = flash ? "#fff" : "#c95";
        ctx.beginPath();
        ctx.moveTo(0, -e.r);
        ctx.lineTo(e.r, 0);
        ctx.lineTo(0, e.r);
        ctx.lineTo(-e.r, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ff2";
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = "#222";
      ctx.fillRect(x - 16, y - e.r - 8, 32, 3);
      ctx.fillStyle = "#f44";
      ctx.fillRect(x - 16, y - e.r - 8, 32 * (e.hp / e.maxHp), 3);
    };

    const step = () => {
      tick++;
      if (!over) {
        fighters.forEach(moveFighter);
        updateRobert();
        updateAllyMechs();

        for (const e of enemies) {
          const active = fighters[activeIdx];
          const alive = active.hp > 0;
          const tx = alive ? active.pos.x : e.pos.x;
          const ty = alive ? active.pos.y : e.pos.y;
          const dx = tx - e.pos.x;
          const dy = ty - e.pos.y;
          const d = Math.hypot(dx, dy) || 1;
          const spd =
            e.kind === "nano" ? 2.2 : e.kind === "drone" ? 1.4 : e.kind === "mech" ? 1.1 : 1.6;
          e.vel.x = (dx / d) * spd;
          e.vel.y = (dy / d) * spd;
          e.pos.x += e.vel.x;
          e.pos.y += e.vel.y;
          if (e.hitT > 0) e.hitT--;

          const f = fighters[activeIdx];
          if (f.hp > 0) {
            const fd = Math.hypot(f.pos.x - e.pos.x, f.pos.y - e.pos.y);
            const hitR = f.car ? 30 : 22;
            if (fd < hitR + e.r) {
              const contact = e.kind === "mech" ? 0.7 : 0.35;
              f.hp -= f.car ? contact * 0.6 : contact;
              if (f.hp < 0) f.hp = 0;
            }
            if (bladeHit(f, e)) {
              const dmg = (f.car ? 2.2 : 1.6) * f.power;
              e.hp -= dmg;
              e.hitT = 6;
              emit(e.pos, f.glow, 2, 3);
            }
          }
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
          if (enemies[i].hp <= 0) {
            emit(enemies[i].pos, "#ffcc44", 18, 5);
            score +=
              enemies[i].kind === "mech"
                ? 60
                : enemies[i].kind === "drone"
                  ? 30
                  : enemies[i].kind === "robot"
                    ? 20
                    : 10;
            enemies.splice(i, 1);
          }
        }

        if (enemies.length === 0) {
          spawnTimer++;
          if (spawnTimer > 90) {
            waveNum++;
            activeIdx = 1 - activeIdx;
            beginTurn();
            spawnWave(waveNum);
            spawnTimer = 0;
            setWave(waveNum);
          }
        } else {
          spawnTimer = 0;
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.pos.x += p.vel.x;
          p.pos.y += p.vel.y;
          p.vel.x *= 0.94;
          p.vel.y *= 0.94;
          p.life--;
          if (p.life <= 0) particles.splice(i, 1);
        }

        setHudScore(score);
        setJohnnyHp({ hp: johnny.hp, max: johnny.maxHp });
        setHudsonHp({ hp: hudson.hp, max: hudson.maxHp });
        if (fighters[activeIdx].hp <= 0 && fighters[activeIdx].deathT > 60) {
          over = true;
          setGameOver(true);
        }
      }

      drawGrid();
      for (const p of particles) {
        ctx.globalAlpha = p.life / p.max;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.pos.x - p.size / 2, p.pos.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      enemies.sort((a, b) => a.pos.y - b.pos.y).forEach(drawEnemy);
      drawRobert();
      allyMechs.forEach(drawAllyMech);
      fighters.forEach((f, i) => {
        if (i !== activeIdx) {
          ctx.save();
          ctx.globalAlpha = 0.5;
          drawFighter(f);
          ctx.restore();
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          ctx.font = "9px ui-sans-serif, system-ui";
          ctx.textAlign = "center";
          ctx.fillText("RESTING", f.pos.x, f.pos.y + 40);
        } else {
          drawFighter(f);
        }
      });

      const active = fighters[activeIdx];
      ctx.fillStyle = active.glow;
      ctx.font = "bold 16px ui-sans-serif, system-ui";
      ctx.textAlign = "center";
      ctx.shadowBlur = 14;
      ctx.shadowColor = active.color;
      ctx.fillText(`NOW PLAYING: ${active.name}`, W / 2, 26);
      ctx.shadowBlur = 0;

      if (over) {
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(0, 0, W, H);
        ctx.textAlign = "center";
        ctx.fillStyle = "#7ef0ff";
        ctx.font = "bold 40px ui-sans-serif, system-ui";
        ctx.fillText("GAME OVER", W / 2, H / 2 - 24);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 22px ui-sans-serif, system-ui";
        ctx.fillText("YOU'VE GONE TECHNO", W / 2, H / 2 + 8);
        ctx.font = "16px ui-sans-serif, system-ui";
        ctx.fillStyle = "#9fc";
        ctx.fillText(`Score ${score} · Wave ${waveNum}`, W / 2, H / 2 + 38);
      }
    };

    let raf = 0;
    const loop = () => {
      step();
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [started]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-black p-4 text-white">
      <h1 className="text-4xl font-black tracking-widest text-cyan-300 drop-shadow-[0_0_12px_rgba(0,220,255,0.6)]">
        TECHNO
      </h1>
      <p className="text-sm text-cyan-200/70">
        Technoblade (hover-car) &amp; Techno Man vs. mechs, robots, nanotech &amp; drones — with Robert the diamond wolf and allied mechs.
      </p>

      <div className="flex w-full max-w-[900px] items-center justify-between gap-4 px-1">
        <LifeMeter label="TECHNOBLADE" color="#ff2a3c" glow="rgba(255,42,60,0.5)" hp={johnnyHp.hp} max={johnnyHp.max} />
        <LifeMeter label="TECHNO MAN" color="#2a7cff" glow="rgba(42,124,255,0.5)" hp={hudsonHp.hp} max={hudsonHp.max} align="right" />
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="rounded-xl border border-cyan-500/40 shadow-[0_0_40px_rgba(0,220,255,0.25)]"
        />
        {!started && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-black/80 backdrop-blur">
            <div className="text-2xl font-bold text-cyan-300">READY PLAYERS</div>
            <div className="grid grid-cols-2 gap-6 text-sm">
              <div className="rounded-lg border border-red-500/60 p-3">
                <div className="mb-1 font-bold text-red-400">TECHNOBLADE (red)</div>
                <div>Move: Arrow keys</div>
                <div>Blade: Space</div>
              </div>
              <div className="rounded-lg border border-blue-500/60 p-3">
                <div className="mb-1 font-bold text-blue-400">TECHNO MAN (blue)</div>
                <div>Move: W A S D</div>
                <div>Blade: F</div>
              </div>
            </div>
            <button
              className="mt-2 rounded-full bg-cyan-400 px-8 py-2 font-bold text-black hover:bg-cyan-300"
              onClick={() => {
                startMusic();
                setStarted(true);
              }}
            >
              START
            </button>
          </div>
        )}
        {gameOver && (
          <button
            className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-cyan-400 px-6 py-2 font-bold text-black hover:bg-cyan-300"
            onClick={() => {
              setGameOver(false);
              setStarted(false);
              setJohnnyHp({ hp: 100, max: 100 });
              setHudsonHp({ hp: 150, max: 150 });
              setHudScore(0);
              setWave(1);
              if (audioRef.current) audioRef.current.patternIdx = 0;
              setTimeout(() => setStarted(true), 50);
            }}
          >
            RESTART
          </button>
        )}
      </div>

      <div className="flex items-center gap-6 text-sm">
        <div>
          SCORE <span className="font-bold text-cyan-300">{hudScore}</span>
        </div>
        <div>
          WAVE <span className="font-bold text-cyan-300">{wave}</span>
        </div>
        <button
          className="rounded-full border border-cyan-400/60 px-4 py-1 font-bold text-cyan-200 hover:bg-cyan-400/10"
          onClick={() => setMuted((m) => !m)}
        >
          {muted ? "♪ OFF" : "♪ ON"}
        </button>
      </div>
    </div>
  );
}
