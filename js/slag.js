(() => {
  "use strict";

  const EMBER_COUNT = 65;

  const Slag = {
    pits: [],
    embers: [],

    build(width, height) {
      const floorY = height * 0.86;

      this.pits = [
        { x: width * 0.0, y: floorY, w: width * 0.24, h: height - floorY, phase: 0.0, timer: 1.5, state: "calm", crestH: 0, maxCrestH: 135 },
        { x: width * 0.38, y: floorY + 8, w: width * 0.24, h: height - floorY, phase: 1.7, timer: 3.4, state: "calm", crestH: 0, maxCrestH: 155 },
        { x: width * 0.76, y: floorY, w: width * 0.24, h: height - floorY, phase: 3.1, timer: 2.3, state: "calm", crestH: 0, maxCrestH: 135 },
      ];

      this.embers = Array.from({ length: EMBER_COUNT }, () => this.createEmber(width, height, true));
    },

    createEmber(width, height, randomY = false) {
      const pit =
        this.pits.length > 0
          ? this.pits[Math.floor(Math.random() * this.pits.length)]
          : { x: 0, w: width, y: height * 0.86 };

      return {
        x: pit.x + Math.random() * pit.w,
        y: randomY ? Math.random() * height : pit.y + Math.random() * 14,
        vx: (Math.random() - 0.5) * 28,
        vy: -(25 + Math.random() * 55),
        size: 1.5 + Math.random() * 2.8,
        life: randomY ? Math.random() * 4 : 0,
        maxLife: 2.5 + Math.random() * 3.5,
      };
    },

    getActiveCrests() {
      const crests = [];
      for (const pit of this.pits) {
        if (pit.state === "erupt" && pit.crestH > 12) {
          crests.push({
            x: pit.x + pit.w * 0.12,
            y: pit.y - pit.crestH,
            w: pit.w * 0.76,
            h: pit.crestH,
          });
        }
      }
      return crests;
    },

    update(dt, time, width, height, calmMode = false) {
      // Timed slag crest hazard cycle: calm -> warning -> erupt -> calm
      for (const pit of this.pits) {
        if (calmMode) {
          pit.state = "calm";
          pit.crestH = Math.max(0, pit.crestH - 180 * dt);
          continue;
        }
        pit.timer -= dt;
        if (pit.state === "calm") {
          pit.crestH = Math.max(0, pit.crestH - 180 * dt);
          if (pit.timer <= 0) {
            pit.state = "warning";
            pit.timer = 1.1;
          }
        } else if (pit.state === "warning") {
          if (pit.timer <= 0) {
            pit.state = "erupt";
            pit.timer = 1.25;
          }
        } else if (pit.state === "erupt") {
          pit.crestH = Math.min(pit.maxCrestH, pit.crestH + 420 * dt);
          if (pit.timer <= 0) {
            pit.state = "calm";
            pit.timer = 3.2 + Math.random() * 2.2;
          }
        }
      }

      for (let i = 0; i < this.embers.length; i++) {
        const e = this.embers[i];
        e.life += dt;
        e.x += (e.vx + Math.sin(time * 2 + i) * 14) * dt;
        e.y += e.vy * dt;

        if (e.life >= e.maxLife || e.y < -10) {
          this.embers[i] = this.createEmber(width, height, false);
        }
      }
    },

    renderPits(ctx, time) {
      for (const pit of this.pits) {
        // Warning telegraph glow before slag crest erupts
        if (pit.state === "warning") {
          const pulse = 0.45 + Math.sin(time * 24) * 0.35;
          ctx.fillStyle = `rgba(254, 240, 138, ${pulse})`;
          ctx.fillRect(pit.x + pit.w * 0.12, pit.y - 6, pit.w * 0.76, 6);
        }

        // Active erupting slag crest hazard column
        if (pit.crestH > 4) {
          const cx = pit.x + pit.w * 0.12;
          const cw = pit.w * 0.76;
          const cy = pit.y - pit.crestH;
          const crestGrad = ctx.createLinearGradient(0, cy, 0, pit.y);
          crestGrad.addColorStop(0, "rgba(254, 240, 138, 0.92)");
          crestGrad.addColorStop(0.45, "rgba(249, 115, 22, 0.88)");
          crestGrad.addColorStop(1, "rgba(185, 28, 28, 0.95)");
          ctx.fillStyle = crestGrad;
          ctx.fillRect(cx, cy, cw, pit.crestH + 4);

          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(cx + cw * 0.5, cy, cw * 0.28, Math.PI, 0);
          ctx.fill();
        }

        const glow = ctx.createLinearGradient(0, pit.y - 120, 0, pit.y + 10);
        glow.addColorStop(0, "rgba(249, 115, 22, 0)");
        glow.addColorStop(1, "rgba(249, 115, 22, 0.28)");
        ctx.fillStyle = glow;
        ctx.fillRect(pit.x, pit.y - 120, pit.w, 130);

        const slagGrad = ctx.createLinearGradient(0, pit.y, 0, pit.y + pit.h);
        slagGrad.addColorStop(0, "#fde047");
        slagGrad.addColorStop(0.2, "#f97316");
        slagGrad.addColorStop(0.65, "#b91c1c");
        slagGrad.addColorStop(1, "#450a0a");

        ctx.fillStyle = slagGrad;
        ctx.beginPath();
        ctx.moveTo(pit.x, pit.y + pit.h);
        const step = 12;
        for (let x = 0; x <= pit.w + step; x += step) {
          const px = Math.min(pit.x + x, pit.x + pit.w);
          const wave =
            Math.sin(px * 0.04 + time * 2.4 + pit.phase) * 3.5 +
            Math.sin(px * 0.09 - time * 1.6 + pit.phase) * 1.8;
          ctx.lineTo(px, pit.y + wave);
        }
        ctx.lineTo(pit.x + pit.w, pit.y + pit.h);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= pit.w + step; x += step) {
          const px = Math.min(pit.x + x, pit.x + pit.w);
          const wave =
            Math.sin(px * 0.04 + time * 2.4 + pit.phase) * 3.5 +
            Math.sin(px * 0.09 - time * 1.6 + pit.phase) * 1.8;
          if (x === 0) ctx.moveTo(px, pit.y + wave);
          else ctx.lineTo(px, pit.y + wave);
        }
        ctx.stroke();

        ctx.fillStyle = "rgba(69, 10, 10, 0.72)";
        const chunkCount = 3;
        for (let c = 0; c < chunkCount; c++) {
          const cw = 26 + ((c * 17) % 24);
          const offset = ((time * (14 + c * 4) + c * 70 + pit.phase * 30) % (pit.w + cw)) - cw;
          const cx = Math.max(pit.x, pit.x + offset);
          const drawW = Math.min(cw, pit.x + pit.w - cx);
          if (drawW > 4) {
            ctx.fillRect(cx, pit.y + 4 + (c % 2) * 3, drawW, 6);
          }
        }
      }
    },

    renderEmbers(ctx) {
      for (const e of this.embers) {
        const t = e.life / e.maxLife;
        const alpha = Math.max(0, 1 - t) * 0.9;
        ctx.fillStyle =
          t < 0.35 ? `rgba(254, 240, 138, ${alpha})` : `rgba(249, 115, 22, ${alpha})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  };

  window.CrucibleSlag = Slag;
})();
