(() => {
  "use strict";

  const ORE_TYPES = [
    { id: "quartz", name: "Quartz", density: 2.6, band: "LIGHT", color: "#38bdf8", glow: "rgba(56, 189, 248, 0.35)" },
    { id: "iron", name: "Iron", density: 7.8, band: "MEDIUM", color: "#94a3b8", glow: "rgba(148, 163, 184, 0.35)" },
    { id: "gold", name: "Gold", density: 19.3, band: "HEAVY", color: "#facc15", glow: "rgba(250, 204, 21, 0.4)" },
  ];

  const PUZZLES = [
    {
      name: "Batch 1 — Basic Assay",
      requirements: { LIGHT: 1, MEDIUM: 1, HEAVY: 0 },
      timeLimit: 0,
    },
    {
      name: "Batch 2 — Alloy Balance (Dual Lane)",
      requirements: { LIGHT: 2, MEDIUM: 1, HEAVY: 1 },
      timeLimit: 75,
    },
    {
      name: "Batch 3 — Master Crucible",
      requirements: { LIGHT: 2, MEDIUM: 2, HEAVY: 2 },
      timeLimit: 90,
    },
  ];

  const Entities = {
    player: null,
    ores: [],
    separatedOres: [],
    drums: [],
    feedback: [],
    score: 0,
    totalCollected: 0,
    combo: 0,
    puzzleIndex: 0,
    puzzleComplete: false,
    allPuzzlesComplete: false,
    levelTimer: 0,
    levelFailed: false,
    keys: {},
    interactQueued: false,
    gravity: 1200,
    mouse: { x: 0, y: 0, down: false, hoveredDrum: null, draggingDrum: null, lastAngle: 0, dragMoved: false },

    build(width, height, platforms) {
      const floorY = height * 0.86;
      const startDeck = platforms[0] || { x: width * 0.25, y: floorY, w: 120 };

      this.player = {
        x: startDeck.x + startDeck.w * 0.5,
        y: startDeck.y - 44,
        w: 26,
        h: 44,
        vx: 0,
        vy: 0,
        speed: 280,
        jumpForce: 560,
        onGround: false,
        facing: 1,
        carrying: null,
      };

      // Three spinning density centrifuge drums placed on platforms
      const bridge = platforms[4] || { x: width * 0.35, y: height * 0.52, w: width * 0.3 };
      const leftDeck = platforms[0] || { x: width * 0.23, y: floorY, w: width * 0.16 };
      const rightDeck = platforms[1] || { x: width * 0.61, y: floorY, w: width * 0.16 };

      this.drums = [
        {
          id: "drum-light",
          band: "LIGHT",
          label: "LIGHT (<4 g/cm³)",
          color: "#38bdf8",
          x: leftDeck.x + leftDeck.w * 0.5,
          y: leftDeck.y,
          w: 62,
          h: 58,
          angle: 0,
          spinSpeed: 1.8,
          flashTimer: 0,
          flashColor: "#38bdf8",
          count: 0,
          collected: 0,
          collectorRadius: 56,
          collectorFlashTimer: 0,
          collectorFlashColor: "#22c55e",
          chamber: [],
        },
        {
          id: "drum-medium",
          band: "MEDIUM",
          label: "MEDIUM (4-12 g/cm³)",
          color: "#cbd5e1",
          x: bridge.x + bridge.w * 0.5,
          y: bridge.y,
          w: 66,
          h: 60,
          angle: 0,
          spinSpeed: 2.2,
          flashTimer: 0,
          flashColor: "#cbd5e1",
          count: 0,
          collected: 0,
          collectorRadius: 58,
          collectorFlashTimer: 0,
          collectorFlashColor: "#22c55e",
          chamber: [],
        },
        {
          id: "drum-heavy",
          band: "HEAVY",
          label: "HEAVY (>12 g/cm³)",
          color: "#facc15",
          x: rightDeck.x + rightDeck.w * 0.5,
          y: rightDeck.y,
          w: 62,
          h: 58,
          angle: 0,
          spinSpeed: 2.6,
          flashTimer: 0,
          flashColor: "#facc15",
          count: 0,
          collected: 0,
          collectorRadius: 56,
          collectorFlashTimer: 0,
          collectorFlashColor: "#22c55e",
          chamber: [],
        },
      ];

      this.ores = [];
      this.separatedOres = [];
      this.feedback = [];
      // Coupled gear linkages between neighbouring density drums
      this.couplings = [
        { a: this.drums[0], b: this.drums[1], ratio: -0.65, gearAngle: 0, energy: 0 },
        { a: this.drums[1], b: this.drums[2], ratio: -0.65, gearAngle: 0, energy: 0 },
      ];
      this.spawnInitialOres(platforms);
    },

    spawnInitialOres(platforms) {
      const spawnSlots = [
        platforms[2], // mid left catwalk
        platforms[3], // mid right catwalk
        platforms[5], // upper left ledge
        platforms[6], // upper right ledge
      ].filter(Boolean);

      for (let i = 0; i < spawnSlots.length; i++) {
        const p = spawnSlots[i];
        const type = ORE_TYPES[i % ORE_TYPES.length];
        this.ores.push({
          x: p.x + p.w * (0.35 + (i % 2) * 0.3),
          y: p.y - 16,
          vx: 0,
          vy: 0,
          angle: Math.random() * Math.PI * 2,
          angularVel: (Math.random() - 0.5) * 0.6,
          radius: 12,
          type,
        });
      }
    },

    spawnRandomOre(platforms) {
      const spawnSlots = [platforms[2], platforms[3], platforms[5], platforms[6]].filter(Boolean);
      const p = spawnSlots[Math.floor(Math.random() * spawnSlots.length)];
      if (!p) return;
      const type = ORE_TYPES[Math.floor(Math.random() * ORE_TYPES.length)];
      this.ores.push({
        x: p.x + 24 + Math.random() * Math.max(20, p.w - 48),
        y: p.y - 18,
        vx: (Math.random() - 0.5) * 40,
        vy: -80,
        angle: Math.random() * Math.PI * 2,
        angularVel: (Math.random() - 0.5) * 4,
        radius: 12,
        type,
      });
    },

    getCurrentPuzzle() {
      return PUZZLES[Math.min(this.puzzleIndex, PUZZLES.length - 1)];
    },

    getGuideStep() {
      if (this.puzzleIndex !== 0) return null;
      if (this.puzzleComplete) {
        return "Great job! Press [N] to start Batch 2 (slag crest hazards activate).";
      }
      const anySeparating = this.drums.some((d) => d.chamber.length > 0);
      if (anySeparating) {
        return "Step 3: Spin the active drum with [Q]/[R] or drag/scroll to speed up separation!";
      }
      if (this.player && this.player.carrying) {
        const t = this.player.carrying.type;
        return `Step 2: Bring ${t.name} to the ${t.band} drum and press [E] (or click) to load it.`;
      }
      return "Step 1: Move (A/D), Jump (W/Space) to an ore chunk and press [E] to pick it up.";
    },

    checkPuzzleConditions() {
      if (this.puzzleComplete || this.allPuzzlesComplete) return;
      const req = this.getCurrentPuzzle().requirements;
      const met = this.drums.every((d) => d.count >= (req[d.band] || 0));
      if (met) {
        this.puzzleComplete = true;
        const bonus = (this.puzzleIndex + 1) * 300;
        this.score += bonus;
        if (this.puzzleIndex >= PUZZLES.length - 1) {
          this.allPuzzlesComplete = true;
        }
        this.addFeedback(
          this.player.x + this.player.w * 0.5,
          this.player.y - 36,
          `BATCH CLEAR +${bonus}!`,
          "#fde047"
        );
      }
    },

    nextPuzzle() {
      if (!this.puzzleComplete) return;
      if (this.allPuzzlesComplete) {
        this.puzzleIndex = 0;
        this.score = 0;
        this.totalCollected = 0;
        this.combo = 0;
        this.allPuzzlesComplete = false;
      } else {
        this.puzzleIndex += 1;
      }
      this.puzzleComplete = false;
      this.levelFailed = false;
      this.levelTimer = this.getCurrentPuzzle().timeLimit || 0;
      for (const d of this.drums) {
        d.count = 0;
        d.collected = 0;
        d.chamber = [];
      }
    },

    retryPuzzle() {
      this.levelFailed = false;
      this.puzzleComplete = false;
      this.levelTimer = this.getCurrentPuzzle().timeLimit || 0;
      for (const d of this.drums) {
        d.count = 0;
        d.collected = 0;
        d.chamber = [];
      }
      this.separatedOres = [];
    },

    restartGame(platforms) {
      this.puzzleIndex = 0;
      this.score = 0;
      this.totalCollected = 0;
      this.combo = 0;
      this.puzzleComplete = false;
      this.allPuzzlesComplete = false;
      this.levelFailed = false;
      this.levelTimer = 0;
      this.separatedOres = [];
      this.ores = [];
      this.feedback = [];
      for (const d of this.drums) {
        d.count = 0;
        d.collected = 0;
        d.chamber = [];
        d.spinSpeed = 1.8;
      }
      if (platforms) {
        this.spawnInitialOres(platforms);
      }
    },

    getStatus(paused) {
      if (paused) return "PAUSED";
      if (this.levelFailed) return "FAILED";
      if (this.allPuzzlesComplete) return "VICTORY";
      if (this.puzzleComplete) return "BATCH COMPLETE";
      return "PLAYING";
    },

    onKeyDown(key) {
      const k = key.toLowerCase();
      this.keys[k] = true;
      if (k === "e") {
        this.interactQueued = true;
      }
      if (k === "n" && this.puzzleComplete && !this.allPuzzlesComplete) {
        this.nextPuzzle();
      }
      if (k === "enter" && this.allPuzzlesComplete) {
        this.nextPuzzle();
      }
      if (k === "r" && this.levelFailed) {
        this.retryPuzzle();
      }
    },

    onKeyUp(key) {
      this.keys[key.toLowerCase()] = false;
    },

    findDrumAtPoint(x, y) {
      for (const d of this.drums) {
        const left = d.x - d.w * 0.5 - 8;
        const right = d.x + d.w * 0.5 + 8;
        const top = d.y - d.h - 8;
        const bottom = d.y + 8;
        if (x >= left && x <= right && y >= top && y <= bottom) {
          return d;
        }
      }
      return null;
    },

    onMouseMove(x, y) {
      this.mouse.x = x;
      this.mouse.y = y;

      if (this.mouse.down && this.mouse.draggingDrum) {
        const d = this.mouse.draggingDrum;
        const cy = d.y - d.h * 0.5;
        const angle = Math.atan2(y - cy, x - d.x);
        let delta = angle - this.mouse.lastAngle;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;

        d.angle += delta;
        d.spinSpeed = Math.max(-14, Math.min(14, delta * 28));
        this.mouse.lastAngle = angle;
        if (Math.abs(delta) > 0.02) {
          this.mouse.dragMoved = true;
        }
        return;
      }

      this.mouse.hoveredDrum = this.findDrumAtPoint(x, y);
    },

    onMouseDown(x, y, button) {
      if (button !== 0) return;
      this.mouse.down = true;
      this.mouse.x = x;
      this.mouse.y = y;
      this.mouse.dragMoved = false;

      const drum = this.findDrumAtPoint(x, y);
      if (drum) {
        const cy = drum.y - drum.h * 0.5;
        this.mouse.draggingDrum = drum;
        this.mouse.lastAngle = Math.atan2(y - cy, x - drum.x);
      }
    },

    onMouseUp(x, y, platforms) {
      if (this.mouse.draggingDrum && !this.mouse.dragMoved) {
        const d = this.mouse.draggingDrum;
        if (this.player && this.player.carrying) {
          this.loadOreIntoDrum(d, platforms);
        } else {
          // Impulse spin on click
          d.spinSpeed = Math.max(-14, Math.min(14, d.spinSpeed + 3.5));
          d.flashColor = d.color;
          d.flashTimer = 0.25;
          this.addFeedback(d.x, d.y - d.h - 14, "SPIN +", d.color);
        }
      }
      this.mouse.down = false;
      this.mouse.draggingDrum = null;
      this.mouse.hoveredDrum = this.findDrumAtPoint(x, y);
    },

    onWheel(x, y, deltaY) {
      const target = this.findDrumAtPoint(x, y) || this.findNearestDrum();
      if (!target) return;
      const impulse = deltaY > 0 ? 1.8 : -1.8;
      target.spinSpeed = Math.max(-14, Math.min(14, target.spinSpeed + impulse));
      target.flashColor = target.color;
      target.flashTimer = 0.15;
    },

    update(dt, width, height, platforms, slagPits, slagCrests = []) {
      const p = this.player;
      if (!p || this.levelFailed) return;

      // Countdown timer for timed levels (Level 2+)
      if (this.levelTimer > 0 && !this.puzzleComplete) {
        this.levelTimer = Math.max(0, this.levelTimer - dt);
        if (this.levelTimer === 0) {
          this.levelFailed = true;
          return;
        }
      }

      // Horizontal movement physics with smooth acceleration & friction
      let move = 0;
      if (this.keys["a"] || this.keys["arrowleft"]) move -= 1;
      if (this.keys["d"] || this.keys["arrowright"]) move += 1;
      const targetVx = move * p.speed;
      const accel = p.onGround ? 18 : 10;
      p.vx += (targetVx - p.vx) * Math.min(1, accel * dt);
      if (Math.abs(p.vx) < 2 && move === 0) p.vx = 0;
      if (move !== 0) p.facing = move;

      // Coyote time for forgiving jump feel
      if (p.onGround) {
        p.coyoteTimer = 0.1;
      } else {
        p.coyoteTimer = Math.max(0, (p.coyoteTimer || 0) - dt);
      }

      // Jump input
      const jumpPressed = this.keys["w"] || this.keys["arrowup"] || this.keys[" "];
      if (jumpPressed && p.coyoteTimer > 0) {
        p.vy = -p.jumpForce;
        p.onGround = false;
        p.coyoteTimer = 0;
      }

      // Gravity and position integration
      const prevBottom = p.y + p.h;
      p.vy += this.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Object boundaries: clamp player inside smelting hall viewport
      const ceilingY = height * 0.14 + 24;
      if (p.x < 0) {
        p.x = 0;
        p.vx = 0;
      } else if (p.x + p.w > width) {
        p.x = width - p.w;
        p.vx = 0;
      }
      if (p.y < ceilingY) {
        p.y = ceilingY;
        if (p.vy < 0) p.vy = 0;
      }

      // Platform collision (one-way top landing)
      p.onGround = false;
      const nextBottom = p.y + p.h;
      if (p.vy >= 0) {
        for (const plat of platforms) {
          const overlapX = p.x + p.w > plat.x + 4 && p.x < plat.x + plat.w - 4;
          if (overlapX && prevBottom <= plat.y + 8 && nextBottom >= plat.y) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.onGround = true;
            break;
          }
        }
      }

      // Molten slag crest hazard collision detection
      if (p.hazardCooldown > 0) {
        p.hazardCooldown = Math.max(0, p.hazardCooldown - dt);
      }
      for (const crest of slagCrests) {
        const hit =
          p.x + p.w > crest.x &&
          p.x < crest.x + crest.w &&
          p.y + p.h > crest.y &&
          p.y < crest.y + crest.h;
        if (hit && !(p.hazardCooldown > 0)) {
          p.vy = -480;
          p.vx = (p.x + p.w * 0.5 < crest.x + crest.w * 0.5 ? -1 : 1) * 240;
          p.hazardCooldown = 0.8;
          this.combo = 0;
          this.addFeedback(p.x + p.w * 0.5, p.y - 16, "SLAG CREST!", "#fef08a");
          break;
        }
      }

      // Molten slag hazard check -> respawn safely on central bridge
      for (const pit of slagPits) {
        if (p.x + p.w > pit.x && p.x < pit.x + pit.w && p.y + p.h > pit.y + 6) {
          this.addFeedback(p.x + p.w * 0.5, pit.y - 24, "HOT SLAG!", "#f97316");
          const safe = platforms[0] || { x: width * 0.25, y: height * 0.86, w: 120 };
          p.x = safe.x + safe.w * 0.5 - p.w * 0.5;
          p.y = safe.y - p.h - 20;
          p.vy = 0;
          break;
        }
      }

      // Keep player inside vertical viewport fallback
      if (p.y > height + 40) {
        const safe = platforms[0] || { x: width * 0.25, y: height * 0.86, w: 120 };
        p.x = safe.x + safe.w * 0.5 - p.w * 0.5;
        p.y = safe.y - p.h - 20;
        p.vy = 0;
      }

      // Handle E interaction
      if (this.interactQueued) {
        this.interactQueued = false;
        this.handleInteract(platforms);
      }

      // Keyboard rotation controls (Q = CCW, R = CW) for nearest or hovered drum
      const activeDrum = this.mouse.hoveredDrum || this.findNearestDrum();
      if (activeDrum) {
        const accel = this.keys["shift"] ? 18 : 10;
        if (this.keys["q"]) {
          activeDrum.spinSpeed = Math.max(-14, activeDrum.spinSpeed - accel * dt);
        }
        if (this.keys["r"]) {
          activeDrum.spinSpeed = Math.min(14, activeDrum.spinSpeed + accel * dt);
        }
      }

      // Update loose world ore movement & rotational physics
      for (const o of this.ores) {
        const prevBottom = o.y + o.radius;
        o.vy += this.gravity * 0.85 * dt;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.angle += o.angularVel * dt;

        // Horizontal bounds bounce
        if (o.x - o.radius < 0) {
          o.x = o.radius;
          o.vx = Math.abs(o.vx) * 0.5;
          o.angularVel = o.vx * 0.04;
        } else if (o.x + o.radius > width) {
          o.x = width - o.radius;
          o.vx = -Math.abs(o.vx) * 0.5;
          o.angularVel = o.vx * 0.04;
        }

        // Platform landing with bounce & rolling friction
        const nextBottom = o.y + o.radius;
        if (o.vy >= 0) {
          for (const plat of platforms) {
            const overlapX = o.x + o.radius > plat.x + 2 && o.x - o.radius < plat.x + plat.w - 2;
            if (overlapX && prevBottom <= plat.y + 8 && nextBottom >= plat.y) {
              o.y = plat.y - o.radius;
              o.vy = Math.abs(o.vy) > 90 ? -o.vy * 0.35 : 0;
              o.vx *= 0.86;
              o.angularVel *= 0.88;
              break;
            }
          }
        }
      }

      // Loose ore-to-ore sprite collision detection & momentum exchange
      for (let i = 0; i < this.ores.length; i++) {
        for (let j = i + 1; j < this.ores.length; j++) {
          const a = this.ores[i];
          const b = this.ores[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.radius + b.radius;
          if (dist > 0 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;
            const tempVx = a.vx;
            a.vx = b.vx * 0.7;
            b.vx = tempVx * 0.7;
            a.angularVel = a.vx * 0.04;
            b.angularVel = b.vx * 0.04;
          }
        }
      }

      // Update separated ore distribution stream
      for (let i = this.separatedOres.length - 1; i >= 0; i--) {
        const s = this.separatedOres[i];
        s.life += dt;
        s.vy += this.gravity * 0.78 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.angle += s.angularVel * dt;

        // Check slag splash for impurities
        if (s.impurity) {
          for (const pit of slagPits) {
            if (s.x > pit.x && s.x < pit.x + pit.w && s.y > pit.y) {
              this.addFeedback(s.x, pit.y - 16, "SLAG DISPOSE", "#fb923c");
              this.separatedOres.splice(i, 1);
              break;
            }
          }
        } else {
          // Bounce & settle refined ores onto platforms
          for (const plat of platforms) {
            if (s.vy > 0 && s.x > plat.x && s.x < plat.x + plat.w && s.y + 6 >= plat.y && s.y - 6 <= plat.y + 10) {
              s.y = plat.y - 6;
              s.vy = Math.abs(s.vy) > 70 ? -s.vy * 0.3 : 0;
              s.vx *= 0.78;
              s.angularVel *= 0.75;
              break;
            }
          }
        }

        if (s.life > s.maxLife || s.y > height + 30) {
          this.separatedOres.splice(i, 1);
          continue;
        }

        // Outer collector ring detection & collection logic
        let collected = false;
        if (!s.impurity && s.life > 0.25) {
          for (const d of this.drums) {
            const dcy = d.y - d.h * 0.5;
            const dist = Math.hypot(s.x - d.x, s.y - dcy);
            if (dist >= d.collectorRadius - 14 && dist <= d.collectorRadius + 14) {
              if (s.type.band === d.band) {
                this.combo += 1;
                const bonus = 75 + Math.min(125, (this.combo - 1) * 15);
                this.score += bonus;
                this.totalCollected += 1;
                d.collected += 1;
                d.collectorFlashColor = "#22c55e";
                d.collectorFlashTimer = 0.55;
                const comboText = this.combo > 1 ? ` ×${this.combo}` : "";
                this.addFeedback(s.x, s.y - 12, `COLLECTED +${bonus}${comboText}`, "#34d399");
                this.separatedOres.splice(i, 1);
                collected = true;
                break;
              } else {
                this.combo = 0;
                d.collectorFlashColor = "#ef4444";
                d.collectorFlashTimer = 0.35;
              }
            }
          }
        }
        if (collected) continue;
      }

      // Coupled gear momentum transfer between neighbouring density drums
      if (this.couplings) {
        for (const c of this.couplings) {
          const targetB = c.a.spinSpeed * c.ratio;
          const targetA = c.b.spinSpeed / c.ratio;
          const diff = c.a.spinSpeed - targetA;
          const transfer = 0.85 * dt;

          if (c.a === this.mouse.draggingDrum) {
            c.b.spinSpeed += (targetB - c.b.spinSpeed) * Math.min(1, transfer * 3.0);
          } else if (c.b === this.mouse.draggingDrum) {
            c.a.spinSpeed += (targetA - c.a.spinSpeed) * Math.min(1, transfer * 3.0);
          } else {
            c.a.spinSpeed += (targetA - c.a.spinSpeed) * Math.min(1, transfer);
            c.b.spinSpeed += (targetB - c.b.spinSpeed) * Math.min(1, transfer);
          }

          c.energy = Math.min(1, Math.abs(diff) / 8);
          c.gearAngle += ((c.a.spinSpeed - c.b.spinSpeed) * 0.5) * dt;
        }
      }

      // Update density drums & centrifuge separation physics
      for (const d of this.drums) {
        d.angle += d.spinSpeed * dt;
        if (d.flashTimer > 0) {
          d.flashTimer = Math.max(0, d.flashTimer - dt);
        }
        if (d.collectorFlashTimer > 0) {
          d.collectorFlashTimer = Math.max(0, d.collectorFlashTimer - dt);
        }
        // Smooth damping back toward idle spin speed (1.8)
        if (d !== this.mouse.draggingDrum) {
          const targetIdle = d.spinSpeed < 0 ? -1.8 : 1.8;
          if (Math.abs(d.spinSpeed) > 1.8) {
            d.spinSpeed += (targetIdle - d.spinSpeed) * Math.min(1, dt * 1.1);
          }
        }

        // Update ores actively separating inside this drum chamber
        const omega = Math.abs(d.spinSpeed);
        for (let i = d.chamber.length - 1; i >= 0; i--) {
          const sample = d.chamber[i];
          const densityFactor = sample.type.density / 8.0; // normalized mass proxy
          // Centrifugal force proxy: F = m * omega^2 * r
          const centrifugalForce = densityFactor * omega * omega * Math.max(0.25, sample.radius);
          sample.angle += d.spinSpeed * 1.15 * dt;
          // Push outward radially based on density and rotational speed
          sample.radius = Math.min(1.0, sample.radius + centrifugalForce * 0.012 * dt);
          // Separation progress scales with centrifugal force
          const sepRate = Math.min(1.6, 0.08 + centrifugalForce * 0.045);
          sample.progress = Math.min(1.0, sample.progress + sepRate * dt);

          if (sample.progress >= 1.0) {
            d.chamber.splice(i, 1);
            const dir = d.spinSpeed >= 0 ? 1 : -1;
            const tangentialSpeed = Math.min(240, 80 + omega * 18);
            if (sample.type.band === d.band) {
              const rpmBonus = omega >= 4.0 ? Math.round((omega - 3) * 15) : 0;
              const points = 100 + Math.min(100, rpmBonus);
              this.score += points;
              d.count += 1;
              d.flashColor = "#22c55e";
              d.flashTimer = 0.65;
              const tag = rpmBonus > 0 ? ` +${rpmBonus}G` : "";
              this.addFeedback(d.x, d.y - d.h - 16, `SEPARATED ${sample.type.name} +${points}${tag}`, "#4ade80");
              this.checkPuzzleConditions();
              // Distribute refined ore outward with rotational physics
              this.separatedOres.push({
                x: d.x + dir * (d.w * 0.5 + 4),
                y: d.y - d.h * 0.55,
                vx: dir * (tangentialSpeed * 0.55),
                vy: -220 - Math.random() * 60,
                angle: sample.angle,
                angularVel: dir * (6 + omega * 0.8),
                type: sample.type,
                impurity: false,
                life: 0,
                maxLife: 8.0,
              });
            } else {
              d.flashColor = "#ef4444";
              d.flashTimer = 0.65;
              this.addFeedback(d.x, d.y - d.h - 16, `IMPURITY: ${sample.type.name} Ejected`, "#f87171");
              // Eject impurity toward molten slag pit
              this.separatedOres.push({
                x: d.x + dir * (d.w * 0.5 + 6),
                y: d.y - d.h * 0.6,
                vx: dir * (tangentialSpeed * 0.85),
                vy: -290,
                angle: sample.angle,
                angularVel: dir * 12,
                type: sample.type,
                impurity: true,
                life: 0,
                maxLife: 5.0,
              });
            }
          }
        }
      }

      // Update floating feedback messages
      for (let i = this.feedback.length - 1; i >= 0; i--) {
        const f = this.feedback[i];
        f.y -= 36 * dt;
        f.life += dt;
        if (f.life >= f.maxLife) {
          this.feedback.splice(i, 1);
        }
      }
    },

    findNearestDrum() {
      const pcx = this.player.x + this.player.w * 0.5;
      const pcy = this.player.y + this.player.h * 0.5;
      for (const d of this.drums) {
        const dcx = d.x;
        const dcy = d.y - d.h * 0.5;
        if (Math.hypot(pcx - dcx, pcy - dcy) < 64) {
          return d;
        }
      }
      return null;
    },

    findNearestOreIndex() {
      const pcx = this.player.x + this.player.w * 0.5;
      const pcy = this.player.y + this.player.h * 0.5;
      for (let i = 0; i < this.ores.length; i++) {
        const o = this.ores[i];
        if (Math.hypot(pcx - o.x, pcy - o.y) < 52) {
          return i;
        }
      }
      return -1;
    },

    loadOreIntoDrum(drum, platforms) {
      const p = this.player;
      if (!p || !p.carrying) return;
      const ore = p.carrying;
      drum.chamber.push({
        type: ore.type,
        angle: Math.random() * Math.PI * 2,
        radius: 0.22,
        progress: 0,
      });
      drum.flashColor = ore.type.color;
      drum.flashTimer = 0.3;
      this.addFeedback(drum.x, drum.y - drum.h - 14, `SEPARATING ${ore.type.name}...`, ore.type.color);
      p.carrying = null;
      if (this.ores.length < 4) {
        this.spawnRandomOre(platforms);
      }
    },

    handleInteract(platforms) {
      const p = this.player;
      const nearDrum = this.findNearestDrum();

      if (p.carrying && nearDrum) {
        this.loadOreIntoDrum(nearDrum, platforms);
        return;
      }

      if (!p.carrying) {
        const oreIdx = this.findNearestOreIndex();
        if (oreIdx !== -1) {
          p.carrying = this.ores.splice(oreIdx, 1)[0];
          this.addFeedback(p.x + p.w * 0.5, p.y - 16, `Picked up ${p.carrying.type.name}`, p.carrying.type.color);
        }
      } else {
        // Drop carried ore right in front of the player with tumble momentum
        this.ores.push({
          x: p.x + p.w * 0.5 + p.facing * 20,
          y: p.y + p.h - 18,
          vx: p.vx * 0.6 + p.facing * 95,
          vy: -150,
          angle: 0,
          angularVel: p.facing * 6,
          radius: 12,
          type: p.carrying.type,
        });
        p.carrying = null;
      }
    },

    addFeedback(x, y, text, color) {
      this.feedback.push({ x, y, text, color, life: 0, maxLife: 1.2 });
    },

    render(ctx) {
      this.renderCouplings(ctx);
      this.renderDrums(ctx);
      this.renderOres(ctx);
      this.renderSeparatedOres(ctx);
      this.renderPlayer(ctx);
      this.renderPrompts(ctx);
      this.renderFeedback(ctx);
    },

    renderCouplings(ctx) {
      if (!this.couplings) return;
      for (const c of this.couplings) {
        const ax = c.a.x;
        const ay = c.a.y - c.a.h * 0.5;
        const bx = c.b.x;
        const by = c.b.y - c.b.h * 0.5;
        const mx = (ax + bx) * 0.5;
        const my = (ay + by) * 0.5;

        // Drive linkage shaft
        ctx.save();
        ctx.strokeStyle = c.energy > 0.25 ? "rgba(249, 115, 22, 0.7)" : "rgba(100, 116, 139, 0.45)";
        ctx.lineWidth = c.energy > 0.25 ? 4 : 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.setLineDash([]);

        // Meshing transfer gear at midpoint
        ctx.translate(mx, my);
        ctx.rotate(c.gearAngle);
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c.energy > 0.25 ? "#fb923c" : "#64748b";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Gear teeth spokes
        ctx.strokeStyle = c.energy > 0.25 ? "#fde047" : "#94a3b8";
        ctx.lineWidth = 3;
        for (let t = 0; t < 6; t++) {
          const ang = (t * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 9, Math.sin(ang) * 9);
          ctx.lineTo(Math.cos(ang) * 18, Math.sin(ang) * 18);
          ctx.stroke();
        }
        ctx.restore();
      }
    },

    renderSeparatedOres(ctx) {
      for (const s of this.separatedOres) {
        const fade = s.life > s.maxLife - 1.5 ? Math.max(0, (s.maxLife - s.life) / 1.5) : 1;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);

        ctx.fillStyle = s.impurity ? "#ef4444" : s.type.color;
        ctx.fillRect(-6, -4, 12, 8);
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-6, -4, 12, 8);
        ctx.restore();
      }
    },

    renderDrums(ctx) {
      for (const d of this.drums) {
        const left = d.x - d.w * 0.5;
        const top = d.y - d.h;
        const isHovered = this.mouse.hoveredDrum === d || this.mouse.draggingDrum === d;
        const isTurbo = Math.abs(d.spinSpeed) >= 4.0;

        // Highlight halo when hovered or spinning fast
        if (isHovered || isTurbo) {
          ctx.fillStyle = isTurbo ? "rgba(249, 115, 22, 0.18)" : "rgba(226, 232, 240, 0.1)";
          ctx.fillRect(left - 6, top - 6, d.w + 12, d.h + 12);
        }

        // Drum body
        ctx.fillStyle = "#1e2430";
        ctx.fillRect(left, top, d.w, d.h);
        ctx.strokeStyle = d.flashTimer > 0 ? d.flashColor : isHovered ? "#f97316" : d.color;
        ctx.lineWidth = d.flashTimer > 0 || isHovered ? 3.5 : 2;
        ctx.strokeRect(left, top, d.w, d.h);

        // Outer collector ring around the drum
        const rcx = d.x;
        const rcy = top + d.h * 0.48;
        ctx.save();
        ctx.translate(rcx, rcy);
        ctx.rotate(-d.angle * 0.45);
        ctx.strokeStyle =
          d.collectorFlashTimer > 0 ? d.collectorFlashColor : `${d.color}66`;
        ctx.lineWidth = d.collectorFlashTimer > 0 ? 4 : 2.5;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, d.collectorRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Spinning centrifuge rotor inside drum window
        ctx.save();
        ctx.translate(rcx, rcy);
        ctx.rotate(d.angle);

        ctx.strokeStyle = isTurbo ? "#f97316" : d.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 1.4);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(12, 0);
        ctx.moveTo(0, -12);
        ctx.lineTo(0, 12);
        ctx.stroke();
        ctx.restore();

        // Render ore samples actively spinning & separating outward in chamber
        for (const sample of d.chamber) {
          const dist = 6 + sample.radius * 16;
          const sx = rcx + Math.cos(sample.angle) * dist;
          const sy = rcy + Math.sin(sample.angle) * dist;
          ctx.fillStyle = sample.type.color;
          ctx.beginPath();
          ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Separation progress bar along the bottom edge of the drum
        if (d.chamber.length > 0) {
          const avgProgress =
            d.chamber.reduce((sum, s) => sum + s.progress, 0) / d.chamber.length;
          ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
          ctx.fillRect(left + 4, d.y - 8, d.w - 8, 4);
          ctx.fillStyle = "#22c55e";
          ctx.fillRect(left + 4, d.y - 8, (d.w - 8) * avgProgress, 4);
        }

        // Band label above drum
        ctx.fillStyle = d.color;
        ctx.font = "600 11px ui-monospace, SFMono-Regular, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(d.band, d.x, top - 6);

        // Sorted counter, collected count & live RPM badge
        const rpm = Math.round(Math.abs(d.spinSpeed) * 60);
        ctx.fillStyle = isTurbo ? "#fb923c" : "rgba(226, 232, 240, 0.85)";
        ctx.font = "600 11px ui-monospace, SFMono-Regular, monospace";
        ctx.textBaseline = "top";
        ctx.fillText(`×${d.count} • C:${d.collected} • ${rpm} RPM`, d.x, d.y + 4);
      }
    },

    renderOres(ctx) {
      for (const o of this.ores) {
        ctx.save();
        ctx.translate(o.x, o.y);

        // Glow halo
        ctx.fillStyle = o.type.glow;
        ctx.beginPath();
        ctx.arc(0, 0, o.radius + 7, 0, Math.PI * 2);
        ctx.fill();

        // Angular mixed-ore chunk polygon rotated by live physics angle
        ctx.save();
        ctx.rotate(o.angle || 0);
        ctx.fillStyle = o.type.color;
        ctx.beginPath();
        ctx.moveTo(-10, -4);
        ctx.lineTo(-2, -12);
        ctx.lineTo(10, -7);
        ctx.lineTo(12, 5);
        ctx.lineTo(2, 11);
        ctx.lineTo(-9, 7);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // Tiny density tag
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(o.type.name, 0, -15);
        ctx.restore();
      }
    },

    renderPlayer(ctx) {
      const p = this.player;
      if (!p) return;

      // Foundry suit body
      ctx.fillStyle = "#334155";
      ctx.fillRect(p.x, p.y + 12, p.w, p.h - 12);

      // Boots
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(p.x + 2, p.y + p.h - 8, 9, 8);
      ctx.fillRect(p.x + p.w - 11, p.y + p.h - 8, 9, 8);

      // Helmet
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(p.x + 3, p.y, p.w - 6, 15);

      // Glowing visor pointing in facing direction
      ctx.fillStyle = "#f97316";
      const visorX = p.facing > 0 ? p.x + 12 : p.x + 4;
      ctx.fillRect(visorX, p.y + 4, 10, 6);

      // Carried ore above head
      if (p.carrying) {
        const ox = p.x + p.w * 0.5;
        const oy = p.y - 12;
        ctx.fillStyle = p.carrying.type.color;
        ctx.beginPath();
        ctx.arc(ox, oy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    },

    renderPrompts(ctx) {
      const p = this.player;
      if (!p) return;

      const hovered = this.mouse.hoveredDrum;
      if (hovered && !p.carrying) {
        this.drawPrompt(ctx, hovered.x, hovered.y - hovered.h - 28, "Drag/Scroll/Q/R Spin • Click Impulse");
        return;
      }

      const nearDrum = this.findNearestDrum();
      if (p.carrying && nearDrum) {
        this.drawPrompt(ctx, nearDrum.x, nearDrum.y - nearDrum.h - 28, `[E] or Click Load ${nearDrum.band}`);
        return;
      }

      if (!p.carrying) {
        const oreIdx = this.findNearestOreIndex();
        if (oreIdx !== -1) {
          const o = this.ores[oreIdx];
          this.drawPrompt(ctx, o.x, o.y - 34, `[E] Pick up ${o.type.name}`);
        }
      }
    },

    drawPrompt(ctx, x, y, text) {
      ctx.font = "600 11px system-ui, -apple-system, sans-serif";
      const padX = 8;
      const w = ctx.measureText(text).width + padX * 2;
      const h = 22;

      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.fillRect(x - w * 0.5, y - h, w, h);
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 1;
      ctx.strokeRect(x - w * 0.5, y - h, w, h);

      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x, y - h * 0.5);
    },

    renderFeedback(ctx) {
      ctx.font = "700 13px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const f of this.feedback) {
        const alpha = Math.max(0, 1 - f.life / f.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }
    },
  };

  window.CrucibleEntities = Entities;
})();
