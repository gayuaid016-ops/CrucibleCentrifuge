(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const Background = window.CrucibleBackground;
  const Platforms = window.CruciblePlatforms;
  const Slag = window.CrucibleSlag;
  const Entities = window.CrucibleEntities;

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    lastTimestamp: 0,
    paused: false,
    fps: 0,
    frameCount: 0,
    fpsTimer: 0,
  };

  function buildWorld() {
    Background.build(state.width, state.height);
    Platforms.build(state.width, state.height);
    Slag.build(state.width, state.height);
    Entities.build(state.width, state.height, Platforms.list);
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

    const calmMode = Entities.puzzleIndex === 0;
    Background.update(dt, state.time);
    Platforms.update(dt, state.time);
    Slag.update(dt, state.time, state.width, state.height, calmMode);
    Entities.update(dt, state.width, state.height, Platforms.list, Slag.pits, Slag.getActiveCrests());
  }

  function renderHUD() {
    ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
    ctx.font = "600 16px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("CRUCIBLE CENTRIFUGE", 20, 18);

    ctx.fillStyle = "rgba(251, 146, 60, 0.85)";
    ctx.font = "400 12px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      "Phase 14 — Level 2 Dual Target, Split Lanes, Coupled Gears & Tight Timer",
      20,
      40
    );

    // Guided instruction banner for Level 1
    const guide = Entities.getGuideStep();
    if (guide) {
      ctx.font = "500 12px system-ui, -apple-system, sans-serif";
      const gw = Math.min(state.width - 40, ctx.measureText(guide).width + 32);
      const gx = (state.width - gw) * 0.5;
      const gy = 18;
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillRect(gx, gy, gw, 28);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
      ctx.lineWidth = 1;
      ctx.strokeRect(gx, gy, gw, 28);
      ctx.fillStyle = "#e0f2fe";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(guide, state.width * 0.5, gy + 14);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
    }

    // Compact puzzle requirements panel
    const puzzle = Entities.getCurrentPuzzle();
    const req = puzzle.requirements;
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fillRect(20, 62, 230, 82);
    ctx.strokeStyle = Entities.puzzleComplete ? "#22c55e" : "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 62, 230, 82);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 12px system-ui, -apple-system, sans-serif";
    const timerTag =
      Entities.levelTimer > 0
        ? `  [${Math.ceil(Entities.levelTimer)}s]`
        : "";
    ctx.fillStyle = Entities.levelTimer > 0 && Entities.levelTimer <= 15 ? "#f87171" : "#e2e8f0";
    ctx.fillText(`${puzzle.name}${timerTag}`, 30, 70);

    ctx.font = "500 11px ui-monospace, SFMono-Regular, monospace";
    let rowY = 90;
    for (const d of Entities.drums) {
      const target = req[d.band] || 0;
      if (target <= 0) continue;
      const done = d.count >= target;
      ctx.fillStyle = done ? "#4ade80" : d.color;
      ctx.fillText(`${done ? "✓" : "○"} ${d.band.padEnd(6)} : ${d.count}/${target}`, 30, rowY);
      rowY += 16;
    }

    ctx.fillStyle = "rgba(148, 163, 184, 0.8)";
    ctx.font = "400 12px ui-monospace, SFMono-Regular, monospace";
    ctx.textAlign = "right";
    ctx.fillText(
      `SCORE ${Entities.score} | COLLECTED ${Entities.totalCollected} | COMBO ×${Entities.combo} | ${state.fps} FPS | ${state.paused ? "PAUSED" : "RUNNING"} (P)`,
      state.width - 20,
      18
    );
  }

  function render() {
    Background.render(ctx, state.width, state.height, state.time);
    Slag.renderPits(ctx, state.time);
    Platforms.render(ctx, state.height);
    Entities.render(ctx);
    Slag.renderEmbers(ctx);
    renderHUD();

    if (state.paused) {
      ctx.fillStyle = "rgba(11, 14, 20, 0.45)";
      ctx.fillRect(0, 0, state.width, state.height);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "600 24px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("PAUSED", state.width * 0.5, state.height * 0.5);
    } else if (Entities.puzzleComplete) {
      ctx.fillStyle = "rgba(11, 14, 20, 0.45)";
      ctx.fillRect(0, 0, state.width, state.height);
      ctx.fillStyle = "#4ade80";
      ctx.font = "700 26px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const title = Entities.allPuzzlesComplete ? "ALL BATCHES COMPLETE!" : "BATCH COMPLETE!";
      const subtitle = Entities.allPuzzlesComplete
        ? `Final Score: ${Entities.score} — Press [ENTER] to Restart`
        : "Press [N] to Start Next Batch";
      ctx.fillText(title, state.width * 0.5, state.height * 0.46);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "500 15px system-ui, -apple-system, sans-serif";
      ctx.fillText(subtitle, state.width * 0.5, state.height * 0.53);
    } else if (Entities.levelFailed) {
      ctx.fillStyle = "rgba(11, 14, 20, 0.55)";
      ctx.fillRect(0, 0, state.width, state.height);
      ctx.fillStyle = "#f87171";
      ctx.font = "700 26px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("TIME UP!", state.width * 0.5, state.height * 0.46);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "500 15px system-ui, -apple-system, sans-serif";
      ctx.fillText("Press [R] to Retry Batch", state.width * 0.5, state.height * 0.53);
    }
  }

  function gameLoop(timestamp) {
    if (state.lastTimestamp === 0) {
      state.lastTimestamp = timestamp;
    }

    const rawDt = (timestamp - state.lastTimestamp) / 1000;
    const dt = Math.min(rawDt, 0.1);
    state.lastTimestamp = timestamp;

    state.frameCount += 1;
    state.fpsTimer += rawDt;
    if (state.fpsTimer >= 0.5) {
      state.fps = Math.round(state.frameCount / state.fpsTimer);
      state.frameCount = 0;
      state.fpsTimer = 0;
    }

    if (!state.paused) {
      update(dt);
    }
    render();

    window.requestAnimationFrame(gameLoop);
  }

  function handleKeyDown(event) {
    if (event.key === "p" || event.key === "P") {
      state.paused = !state.paused;
      return;
    }
    Entities.onKeyDown(event.key);
  }

  function handleKeyUp(event) {
    Entities.onKeyUp(event.key);
  }

  function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  function handleMouseMove(event) {
    const { x, y } = getCanvasCoords(event);
    Entities.onMouseMove(x, y);
  }

  function handleMouseDown(event) {
    const { x, y } = getCanvasCoords(event);
    Entities.onMouseDown(x, y, event.button);
  }

  function handleMouseUp(event) {
    const { x, y } = getCanvasCoords(event);
    Entities.onMouseUp(x, y, Platforms.list);
  }

  function handleWheel(event) {
    const { x, y } = getCanvasCoords(event);
    Entities.onWheel(x, y, event.deltaY);
  }

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  canvas.addEventListener("mousemove", handleMouseMove);
  canvas.addEventListener("mousedown", handleMouseDown);
  window.addEventListener("mouseup", handleMouseUp);
  canvas.addEventListener("wheel", handleWheel, { passive: true });

  resizeCanvas();
  window.requestAnimationFrame(gameLoop);
})();
