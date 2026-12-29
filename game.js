(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const Background = window.CrucibleBackground;
  const Platforms = window.CruciblePlatforms;
  const Slag = window.CrucibleSlag;
  const Entities = window.CrucibleEntities;
  const HUD = window.CrucibleHUD;

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    lastTimestamp: 0,
    started: false,
    paused: false,
    fps: 0,
    frameCount: 0,
    fpsTimer: 0,
  };

  const frontPage = document.getElementById("frontPage");
  const startBtn = document.getElementById("startBtn");
  const levelsBtn = document.getElementById("levelsBtn");
  const instructionsBtn = document.getElementById("instructionsBtn");
  const levelsPanel = document.getElementById("levelsPanel");
  const instructionsPanel = document.getElementById("instructionsPanel");

  function startLevel(levelIndex = 0) {
    Entities.restartGame(Platforms.list);
    Entities.puzzleIndex = levelIndex;
    Entities.levelTimer = Entities.getCurrentPuzzle().timeLimit || 0;
    state.started = true;
    state.paused = false;
    frontPage.classList.add("hidden");
  }

  startBtn.addEventListener("click", () => startLevel(0));
  levelsBtn.addEventListener("click", () => {
    levelsPanel.classList.toggle("hidden");
    instructionsPanel.classList.add("hidden");
  });
  instructionsBtn.addEventListener("click", () => {
    instructionsPanel.classList.toggle("hidden");
    levelsPanel.classList.add("hidden");
  });
  document.querySelectorAll(".level-card").forEach((card) => {
    card.addEventListener("click", () => {
      startLevel(Number(card.dataset.level) || 0);
    });
  });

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
    HUD.render(ctx, state, Entities, Slag);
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
        ? `Final Score: ${Entities.score} • Collected: ${Entities.totalCollected} — Press [ENTER] or [Shift+R] to Restart`
        : "Press [N] or [ENTER] to Start Next Batch";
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
      if (state.started) {
        update(dt);
      } else {
        state.time += dt;
        Background.update(dt, state.time);
        Slag.update(dt, state.time, state.width, state.height, true);
      }
    }
    render();

    window.requestAnimationFrame(gameLoop);
  }

  function handleKeyDown(event) {
    if (!state.started) return;
    if (event.key === "p" || event.key === "P") {
      state.paused = !state.paused;
      return;
    }
    if ((event.key === "R" && event.shiftKey)) {
      state.paused = false;
      Entities.restartGame(Platforms.list);
      return;
    }
    if (event.key === "Enter" && Entities.puzzleComplete && !Entities.allPuzzlesComplete) {
      Entities.nextPuzzle();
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
