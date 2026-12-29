(() => {
  "use strict";

  const Background = {
    columns: [],
    furnaces: [],
    cranePhase: 0,

    build(width, height) {
      const floorY = height * 0.86;

      this.columns = [
        { x: width * 0.08, width: Math.max(22, width * 0.024) },
        { x: width * 0.30, width: Math.max(20, width * 0.02) },
        { x: width * 0.70, width: Math.max(20, width * 0.02) },
        { x: width * 0.92, width: Math.max(22, width * 0.024) },
      ];

      this.furnaces = [
        { x: width * 0.19, y: floorY - height * 0.36, w: width * 0.12, h: height * 0.36 },
        { x: width * 0.50, y: floorY - height * 0.44, w: width * 0.16, h: height * 0.44 },
        { x: width * 0.81, y: floorY - height * 0.36, w: width * 0.12, h: height * 0.36 },
      ];
    },

    update(dt) {
      this.cranePhase += dt * 0.25;
    },

    render(ctx, width, height, time) {
      const floorY = height * 0.86;

      // Smoky hall gradient backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, "#0b0e14");
      bgGrad.addColorStop(0.55, "#151922");
      bgGrad.addColorStop(0.84, "#231a18");
      bgGrad.addColorStop(1, "#3b1d12");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Corrugated wall paneling
      ctx.fillStyle = "rgba(255, 255, 255, 0.015)";
      const panelW = 36;
      for (let x = 0; x < width; x += panelW * 2) {
        ctx.fillRect(x, 0, panelW, floorY);
      }

      // Background smelting furnaces with pulsing vents
      for (let i = 0; i < this.furnaces.length; i++) {
        const f = this.furnaces[i];
        const fx = f.x - f.w * 0.5;
        const pulse = 0.72 + Math.sin(time * 2.2 + i * 1.4) * 0.18;

        ctx.fillStyle = "#191d26";
        ctx.fillRect(fx, f.y, f.w, f.h);
        ctx.strokeStyle = "#2b3242";
        ctx.lineWidth = 2;
        ctx.strokeRect(fx, f.y, f.w, f.h);

        const boxW = f.w * 0.52;
        const boxH = f.h * 0.34;
        const bx = f.x - boxW * 0.5;
        const by = f.y + f.h * 0.32;

        const glow = ctx.createRadialGradient(
          f.x,
          by + boxH * 0.5,
          boxW * 0.08,
          f.x,
          by + boxH * 0.5,
          boxW * 1.6
        );
        glow.addColorStop(0, `rgba(251, 146, 60, ${0.42 * pulse})`);
        glow.addColorStop(1, "rgba(251, 146, 60, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(fx - boxW, by - boxH, f.w + boxW * 2, boxH * 3);

        const coreGrad = ctx.createLinearGradient(bx, by, bx, by + boxH);
        coreGrad.addColorStop(0, "#7c2d12");
        coreGrad.addColorStop(0.55, "#ea580c");
        coreGrad.addColorStop(1, "#fde047");
        ctx.fillStyle = coreGrad;
        ctx.fillRect(bx, by, boxW, boxH);

        ctx.strokeStyle = "#11151d";
        ctx.lineWidth = 3;
        const bars = 4;
        for (let b = 1; b < bars; b++) {
          const barX = bx + (boxW / bars) * b;
          ctx.beginPath();
          ctx.moveTo(barX, by);
          ctx.lineTo(barX, by + boxH);
          ctx.stroke();
        }
      }

      // Overhead gantry girder
      const girderY = height * 0.14;
      ctx.fillStyle = "#1d2330";
      ctx.fillRect(0, girderY, width, 24);
      ctx.fillStyle = "#2b3344";
      ctx.fillRect(0, girderY, width, 4);
      ctx.fillRect(0, girderY + 20, width, 4);

      ctx.strokeStyle = "#2d3648";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x < width; x += 48) {
        ctx.moveTo(x, girderY + 4);
        ctx.lineTo(x + 24, girderY + 20);
        ctx.lineTo(x + 48, girderY + 4);
      }
      ctx.stroke();

      // Moving gantry crane hook
      const craneX = width * 0.5 + Math.sin(this.cranePhase) * width * 0.16;
      ctx.fillStyle = "#252c3b";
      ctx.fillRect(craneX - 24, girderY - 6, 48, 36);
      ctx.strokeStyle = "#394256";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(craneX - 8, girderY + 30);
      ctx.lineTo(craneX - 8, height * 0.30);
      ctx.moveTo(craneX + 8, girderY + 30);
      ctx.lineTo(craneX + 8, height * 0.30);
      ctx.stroke();
      ctx.fillStyle = "#252c3b";
      ctx.fillRect(craneX - 16, height * 0.30, 32, 16);

      // Vertical structural steel columns
      for (const col of this.columns) {
        const cx = col.x - col.width * 0.5;
        ctx.fillStyle = "#161b24";
        ctx.fillRect(cx, 0, col.width, floorY);
        ctx.fillStyle = "#242c3b";
        ctx.fillRect(cx, 0, 4, floorY);
        ctx.fillRect(cx + col.width - 4, 0, 4, floorY);

        ctx.fillStyle = "#333d52";
        for (let ry = 28; ry < floorY; ry += 42) {
          ctx.fillRect(cx + col.width * 0.5 - 2, ry, 4, 4);
        }
      }

      // Conduit pipes
      ctx.strokeStyle = "#202634";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.26);
      ctx.lineTo(width, height * 0.26);
      ctx.moveTo(0, height * 0.74);
      ctx.lineTo(width, height * 0.74);
      ctx.stroke();
    },
  };

  window.CrucibleBackground = Background;
})();
