(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    lastTimestamp: 0,
  };

  const world = {
    platforms: [],
    slagPits: [],
    columns: [],
    furnaces: [],
    embers: [],
  };

  const EMBER_COUNT = 65;

  function buildWorld() {
    const w = state.width;
    const h = state.height;
    const floorY = h * 0.86;

    // Industrial steel columns spanning the smelting hall
    world.columns = [
      { x: w * 0.08, width: Math.max(22, w * 0.024) },
      { x: w * 0.30, width: Math.max(20, w * 0.02) },
      { x: w * 0.70, width: Math.max(20, w * 0.02) },
      { x: w * 0.92, width: Math.max(22, w * 0.024) },
    ];

    // Background smelting furnace alcoves
    world.furnaces = [
      { x: w * 0.19, y: floorY - h * 0.36, w: w * 0.12, h: h * 0.36 },
      { x: w * 0.50, y: floorY - h * 0.44, w: w * 0.16, h: h * 0.44 },
      { x: w * 0.81, y: floorY - h * 0.36, w: w * 0.12, h: h * 0.36 },
    ];

    // Molten slag pits carved into the foundry floor
    world.slagPits = [
      { x: w * 0.0, y: floorY, w: w * 0.24, h: h - floorY, phase: 0.0 },
      { x: w * 0.38, y: floorY + 8, w: w * 0.24, h: h - floorY, phase: 1.7 },
      { x: w * 0.76, y: floorY, w: w * 0.24, h: h - floorY, phase: 3.1 },
    ];

    // Multi-level industrial platforms (catwalks & decks)
    world.platforms = [
      // Lower main floor decks bordering the slag pits
      { x: w * 0.23, y: floorY, w: w * 0.16, h: 22, type: "deck", struts: true },
      { x: w * 0.61, y: floorY, w: w * 0.16, h: 22, type: "deck", struts: true },
      // Mid-level side catwalks
      { x: w * 0.04, y: h * 0.62, w: w * 0.24, h: 18, type: "catwalk", struts: true },
      { x: w * 0.72, y: h * 0.62, w: w * 0.24, h: 18, type: "catwalk", struts: true },
      // Central elevated foundry bridge
      { x: w * 0.35, y: h * 0.52, w: w * 0.30, h: 20, type: "bridge", struts: false },
      // Upper maintenance ledges
      { x: w * 0.16, y: h * 0.36, w: w * 0.18, h: 16, type: "catwalk", struts: false },
      { x: w * 0.66, y: h * 0.36, w: w * 0.18, h: 16, type: "catwalk", struts: false },
    ];

    // Reset embers on resize
    world.embers = Array.from({ length: EMBER_COUNT }, () => createEmber(true));
  }

  function createEmber(randomY = false) {
    const pit =
      world.slagPits.length > 0
        ? world.slagPits[Math.floor(Math.random() * world.slagPits.length)]
        : { x: 0, w: state.width, y: state.height * 0.86 };

    return {
      x: pit.x + Math.random() * pit.w,
      y: randomY ? Math.random() * state.height : pit.y + Math.random() * 14,
      vx: (Math.random() - 0.5) * 28,
      vy: -(25 + Math.random() * 55),
      size: 1.5 + Math.random() * 2.8,
      life: randomY ? Math.random() * 4 : 0,
      maxLife: 2.5 + Math.random() * 3.5,
    };
  }

  function resizeCanvas() {
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = window.innerWidth;
    state.height = window.innerHeight;

    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    buildWorld();
  }

  function update(dt) {
    state.time += dt;

    for (let i = 0; i < world.embers.length; i++) {
      const e = world.embers[i];
      e.life += dt;
      e.x += (e.vx + Math.sin(state.time * 2 + i) * 14) * dt;
      e.y += e.vy * dt;

      if (e.life >= e.maxLife || e.y < -10) {
        world.embers[i] = createEmber(false);
      }
    }
  }

  function renderBackground() {
    const { width: w, height: h, time } = state;
    const floorY = h * 0.86;

    // Smoky hall gradient backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, "#0b0e14");
    bgGrad.addColorStop(0.55, "#151922");
    bgGrad.addColorStop(0.84, "#231a18");
    bgGrad.addColorStop(1, "#3b1d12");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical corrugated wall paneling
    ctx.fillStyle = "rgba(255, 255, 255, 0.015)";
    const panelW = 36;
    for (let x = 0; x < w; x += panelW * 2) {
      ctx.fillRect(x, 0, panelW, floorY);
    }

    // Background smelting furnaces with pulsing vents
    for (let i = 0; i < world.furnaces.length; i++) {
      const f = world.furnaces[i];
      const fx = f.x - f.w * 0.5;
      const pulse = 0.72 + Math.sin(time * 2.2 + i * 1.4) * 0.18;

      // Furnace casing
      ctx.fillStyle = "#191d26";
      ctx.fillRect(fx, f.y, f.w, f.h);
      ctx.strokeStyle = "#2b3242";
      ctx.lineWidth = 2;
      ctx.strokeRect(fx, f.y, f.w, f.h);

      // Glowing arched firebox window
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

      // Furnace grate bars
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
    const girderY = h * 0.14;
    ctx.fillStyle = "#1d2330";
    ctx.fillRect(0, girderY, w, 24);
    ctx.fillStyle = "#2b3344";
    ctx.fillRect(0, girderY, w, 4);
    ctx.fillRect(0, girderY + 20, w, 4);

    // Truss cross-bracing inside gantry
    ctx.strokeStyle = "#2d3648";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x < w; x += 48) {
      ctx.moveTo(x, girderY + 4);
      ctx.lineTo(x + 24, girderY + 20);
      ctx.lineTo(x + 48, girderY + 4);
    }
    ctx.stroke();

    // Hanging chain/hook silhouette
    const craneX = w * 0.5 + Math.sin(time * 0.25) * w * 0.16;
    ctx.fillStyle = "#252c3b";
    ctx.fillRect(craneX - 24, girderY - 6, 48, 36);
    ctx.strokeStyle = "#394256";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(craneX - 8, girderY + 30);
    ctx.lineTo(craneX - 8, h * 0.30);
    ctx.moveTo(craneX + 8, girderY + 30);
    ctx.lineTo(craneX + 8, h * 0.30);
    ctx.stroke();
    ctx.fillStyle = "#252c3b";
    ctx.fillRect(craneX - 16, h * 0.30, 32, 16);

    // Vertical structural steel columns
    for (const col of world.columns) {
      const cx = col.x - col.width * 0.5;
      ctx.fillStyle = "#161b24";
      ctx.fillRect(cx, 0, col.width, floorY);
      ctx.fillStyle = "#242c3b";
      ctx.fillRect(cx, 0, 4, floorY);
      ctx.fillRect(cx + col.width - 4, 0, 4, floorY);

      // Subtle rivets
      ctx.fillStyle = "#333d52";
      for (let ry = 28; ry < floorY; ry += 42) {
        ctx.fillRect(cx + col.width * 0.5 - 2, ry, 4, 4);
      }
    }

    // Distant horizontal conduit pipes
    ctx.strokeStyle = "#202634";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.26);
    ctx.lineTo(w, h * 0.26);
    ctx.moveTo(0, h * 0.74);
    ctx.lineTo(w, h * 0.74);
    ctx.stroke();
  }

  function renderMoltenSlag() {
    const { time } = state;

    for (const pit of world.slagPits) {
      // Upward ambient slag heat glow
      const glow = ctx.createLinearGradient(0, pit.y - 120, 0, pit.y + 10);
      glow.addColorStop(0, "rgba(249, 115, 22, 0)");
      glow.addColorStop(1, "rgba(249, 115, 22, 0.28)");
      ctx.fillStyle = glow;
      ctx.fillRect(pit.x, pit.y - 120, pit.w, 130);

      // Slag basin fill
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

      // Bright incandescent surface crust line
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

      // Drifting dark slag crust chunks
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
  }

  function renderPlatforms() {
    const h = state.height;

    for (const p of world.platforms) {
      // Support struts going down to the floor
      if (p.struts) {
        ctx.fillStyle = "#181d27";
        ctx.fillRect(p.x + 12, p.y + p.h, 10, h - (p.y + p.h));
        ctx.fillRect(p.x + p.w - 22, p.y + p.h, 10, h - (p.y + p.h));
      }

      // Main steel platform body
      ctx.fillStyle = "#262d3b";
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Top steel deck highlight
      ctx.fillStyle = "#4b5563";
      ctx.fillRect(p.x, p.y, p.w, 4);

      // Industrial hazard stripes on the platform lip
      ctx.save();
      ctx.beginPath();
      ctx.rect(p.x, p.y + 4, p.w, 5);
      ctx.clip();
      ctx.fillStyle = "#ca8a04";
      ctx.fillRect(p.x, p.y + 4, p.w, 5);
      ctx.fillStyle = "#111827";
      for (let sx = p.x - 10; sx < p.x + p.w + 10; sx += 16) {
        ctx.beginPath();
        ctx.moveTo(sx, p.y + 9);
        ctx.lineTo(sx + 6, p.y + 4);
        ctx.lineTo(sx + 12, p.y + 4);
        ctx.lineTo(sx + 6, p.y + 9);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Underside orange reflection from molten slag below
      ctx.fillStyle = "rgba(249, 115, 22, 0.25)";
      ctx.fillRect(p.x, p.y + p.h - 2, p.w, 2);

      // Riveted border
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
    }
  }

  function renderEmbers() {
    for (const e of world.embers) {
      const t = e.life / e.maxLife;
      const alpha = Math.max(0, 1 - t) * 0.9;
      ctx.fillStyle = t < 0.35 ? `rgba(254, 240, 138, ${alpha})` : `rgba(249, 115, 22, ${alpha})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderHUD() {
    ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
    ctx.font = "600 16px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("CRUCIBLE CENTRIFUGE", 20, 18);

    ctx.fillStyle = "rgba(251, 146, 60, 0.85)";
    ctx.font = "400 12px system-ui, -apple-system, sans-serif";
    ctx.fillText("Phase 2 — Foundry Smelting Hall", 20, 40);
  }

  function render() {
    renderBackground();
    renderMoltenSlag();
    renderPlatforms();
    renderEmbers();
    renderHUD();
  }

  function gameLoop(timestamp) {
    if (state.lastTimestamp === 0) {
      state.lastTimestamp = timestamp;
    }
    const dt = Math.min((timestamp - state.lastTimestamp) / 1000, 0.1);
    state.lastTimestamp = timestamp;

    update(dt);
    render();

    window.requestAnimationFrame(gameLoop);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  window.requestAnimationFrame(gameLoop);
})();
