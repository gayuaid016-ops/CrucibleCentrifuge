(() => {
  "use strict";

  const ORE_TYPES = [
    { id: "quartz", name: "Quartz", density: 2.6, band: "LIGHT", color: "#38bdf8", glow: "rgba(56, 189, 248, 0.35)" },
    { id: "iron", name: "Iron", density: 7.8, band: "MEDIUM", color: "#94a3b8", glow: "rgba(148, 163, 184, 0.35)" },
    { id: "gold", name: "Gold", density: 19.3, band: "HEAVY", color: "#facc15", glow: "rgba(250, 204, 21, 0.4)" },
  ];

  const Entities = {
    player: null,
    ores: [],
    drums: [],
    feedback: [],
    score: 0,
    keys: {},
    interactQueued: false,
    gravity: 1200,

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
        },
      ];

      this.ores = [];
      this.feedback = [];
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
        vx: 0,
        vy: 0,
        radius: 12,
        type,
      });
    },

    onKeyDown(key) {
      const k = key.toLowerCase();
      this.keys[k] = true;
      if (k === "e") {
        this.interactQueued = true;
      }
    },

    onKeyUp(key) {
      this.keys[key.toLowerCase()] = false;
    },

    update(dt, width, height, platforms, slagPits) {
      const p = this.player;
      if (!p) return;

      // Horizontal input
      let move = 0;
      if (this.keys["a"] || this.keys["arrowleft"]) move -= 1;
      if (this.keys["d"] || this.keys["arrowright"]) move += 1;
      p.vx = move * p.speed;
      if (move !== 0) p.facing = move;

      // Jump input
      const jumpPressed = this.keys["w"] || this.keys["arrowup"] || this.keys[" "];
      if (jumpPressed && p.onGround) {
        p.vy = -p.jumpForce;
        p.onGround = false;
      }

      // Gravity and position integration
      const prevBottom = p.y + p.h;
      p.vy += this.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Clamp to screen bounds
      p.x = Math.max(0, Math.min(width - p.w, p.x));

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

      // Update density drums
      for (const d of this.drums) {
        d.angle += d.spinSpeed * dt;
        if (d.flashTimer > 0) {
          d.flashTimer = Math.max(0, d.flashTimer - dt);
        }
        d.spinSpeed = Math.max(1.8, d.spinSpeed - dt * 1.4);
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

    handleInteract(platforms) {
      const p = this.player;
      const nearDrum = this.findNearestDrum();

      if (p.carrying && nearDrum) {
        const ore = p.carrying;
        if (ore.type.band === nearDrum.band) {
          this.score += 100;
          nearDrum.count += 1;
          nearDrum.spinSpeed = 10;
          nearDrum.flashColor = "#22c55e";
          nearDrum.flashTimer = 0.65;
          this.addFeedback(nearDrum.x, nearDrum.y - nearDrum.h - 14, `+100 ${ore.type.name} Sorted!`, "#4ade80");
        } else {
          nearDrum.flashColor = "#ef4444";
          nearDrum.flashTimer = 0.65;
          this.addFeedback(nearDrum.x, nearDrum.y - nearDrum.h - 14, `Wrong Drum (${nearDrum.band})`, "#f87171");
        }
        p.carrying = null;
        if (this.ores.length < 4) {
          this.spawnRandomOre(platforms);
        }
        return;
      }

      if (!p.carrying) {
        const oreIdx = this.findNearestOreIndex();
        if (oreIdx !== -1) {
          p.carrying = this.ores.splice(oreIdx, 1)[0];
          this.addFeedback(p.x + p.w * 0.5, p.y - 16, `Picked up ${p.carrying.type.name}`, p.carrying.type.color);
        }
      } else {
        // Drop carried ore right in front of the player
        this.ores.push({
          x: p.x + p.w * 0.5 + p.facing * 20,
          y: p.y + p.h - 12,
          vx: 0,
          vy: 0,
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
      this.renderDrums(ctx);
      this.renderOres(ctx);
      this.renderPlayer(ctx);
      this.renderPrompts(ctx);
      this.renderFeedback(ctx);
    },

    renderDrums(ctx) {
      for (const d of this.drums) {
        const left = d.x - d.w * 0.5;
        const top = d.y - d.h;

        // Drum body
        ctx.fillStyle = "#1e2430";
        ctx.fillRect(left, top, d.w, d.h);
        ctx.strokeStyle = d.flashTimer > 0 ? d.flashColor : d.color;
        ctx.lineWidth = d.flashTimer > 0 ? 3.5 : 2;
        ctx.strokeRect(left, top, d.w, d.h);

        // Spinning centrifuge rotor inside drum window
        const rcx = d.x;
        const rcy = top + d.h * 0.48;
        ctx.save();
        ctx.translate(rcx, rcy);
        ctx.rotate(d.angle);

        ctx.strokeStyle = d.color;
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

        // Band label above drum
        ctx.fillStyle = d.color;
        ctx.font = "600 11px ui-monospace, SFMono-Regular, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(d.band, d.x, top - 6);

        // Sorted counter badge
        ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
        ctx.font = "600 11px ui-monospace, SFMono-Regular, monospace";
        ctx.textBaseline = "top";
        ctx.fillText(`×${d.count}`, d.x, d.y + 4);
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

        // Angular mixed-ore chunk polygon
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

      const nearDrum = this.findNearestDrum();
      if (p.carrying && nearDrum) {
        this.drawPrompt(ctx, nearDrum.x, nearDrum.y - nearDrum.h - 28, `[E] Load ${nearDrum.band}`);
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
