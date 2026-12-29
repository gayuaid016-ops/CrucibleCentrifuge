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

  function resizeCanvas() {
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = window.innerWidth;
    state.height = window.innerHeight;

    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }

  function update(dt) {
    state.time += dt;
  }

  function render() {
    const { width, height, time } = state;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const radius = Math.min(width, height) * 0.28;

    // Clear canvas
    ctx.fillStyle = "#10151f";
    ctx.fillRect(0, 0, width, height);

    // Subtle radial background glow
    const glow = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius * 1.6);
    glow.addColorStop(0, "rgba(249, 115, 22, 0.12)");
    glow.addColorStop(1, "rgba(16, 21, 31, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Rotating crucible ring placeholder
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.4);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, radius, -0.3, 0.3);
    ctx.stroke();

    ctx.restore();

    // Status label
    ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
    ctx.font = "600 18px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CRUCIBLE CENTRIFUGE", cx, cy - 10);

    ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
    ctx.font = "400 13px system-ui, -apple-system, sans-serif";
    ctx.fillText("Canvas Initialized — Phase 1", cx, cy + 16);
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
