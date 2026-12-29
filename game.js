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

    Background.update(dt, state.time);
    Platforms.update(dt, state.time);
    Slag.update(dt, state.time, state.width, state.height);
    Entities.update(dt, state.width, state.height, Platforms.list, Slag.pits);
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
      "Phase 8 — Outer Collector Rings, Ore Detection, Collection & Combo Scoring",
      20,
      40
    );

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
