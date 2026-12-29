(() => {
  "use strict";

  const HUD = {
    render(ctx, state, Entities, Slag) {
      const w = state.width;
      const h = state.height;
      const puzzle = Entities.getCurrentPuzzle();
      const req = puzzle.requirements;
      const levelNum = Entities.puzzleIndex + 1;

      // Top-left title & level badge
      ctx.fillStyle = "rgba(226, 232, 240, 0.92)";
      ctx.font = "700 16px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("CRUCIBLE CENTRIFUGE", 20, 16);

      const modeText = Entities.puzzleIndex === 0 ? "CALM" : "HAZARD";
      const modeColor = Entities.puzzleIndex === 0 ? "#38bdf8" : "#f97316";
      ctx.fillStyle = modeColor;
      ctx.font = "600 11px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(`LVL ${levelNum}/3 • ${modeText}`, 20, 38);

      // Batch requirements panel with progress bars
      const panelX = 20;
      const panelY = 58;
      const panelW = 248;
      const panelH = 104;
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.fillRect(panelX, panelY, panelW, panelH);
      ctx.strokeStyle = Entities.puzzleComplete ? "#22c55e" : "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(panelX, panelY, panelW, panelH);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "600 12px system-ui, -apple-system, sans-serif";
      ctx.fillText(puzzle.name, panelX + 10, panelY + 8);

      let rowY = panelY + 30;
      for (const d of Entities.drums) {
        const target = req[d.band] || 0;
        if (target <= 0) continue;
        const done = d.count >= target;
        const ratio = Math.min(1, d.count / target);

        ctx.fillStyle = done ? "#4ade80" : d.color;
        ctx.font = "600 11px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(`${done ? "✓" : "○"} ${d.band.padEnd(6)} ${d.count}/${target}`, panelX + 10, rowY);

        // Mini progress bar
        const bx = panelX + 122;
        const bw = 114;
        ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
        ctx.fillRect(bx, rowY + 2, bw, 8);
        ctx.fillStyle = done ? "#22c55e" : d.color;
        ctx.fillRect(bx, rowY + 2, bw * ratio, 8);
        rowY += 20;
      }

      // Guided instruction banner for Level 1
      const guide = Entities.getGuideStep();
      if (guide) {
        ctx.font = "500 12px system-ui, -apple-system, sans-serif";
        const gw = Math.min(w - 40, ctx.measureText(guide).width + 32);
        const gx = (w - gw) * 0.5;
        const gy = 16;
        ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
        ctx.fillRect(gx, gy, gw, 28);
        ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
        ctx.lineWidth = 1;
        ctx.strokeRect(gx, gy, gw, 28);
        ctx.fillStyle = "#e0f2fe";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(guide, w * 0.5, gy + 14);
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
      }

      // Top-right telemetry & timer
      const timerStr =
        Entities.levelTimer > 0
          ? `${Math.ceil(Entities.levelTimer)}s`
          : "∞";
      ctx.textAlign = "right";
      ctx.fillStyle =
        Entities.levelTimer > 0 && Entities.levelTimer <= 15
          ? "#f87171"
          : "rgba(226, 232, 240, 0.9)";
      ctx.font = "600 12px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(
        `TIME ${timerStr} | SCORE ${Entities.score} | COLLECTED ${Entities.totalCollected} | ×${Entities.combo}`,
        w - 20,
        16
      );
      ctx.fillStyle = "rgba(148, 163, 184, 0.75)";
      ctx.font = "400 11px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(
        `${state.fps} FPS | ${state.paused ? "PAUSED" : "RUNNING"} (P)`,
        w - 20,
        36
      );

      // Rotational speed (RPM) gauges in bottom-right
      const gaugeW = 190;
      const gaugeH = 68;
      const gx = w - gaugeW - 18;
      const gy = h - gaugeH - 18;
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.fillRect(gx, gy, gaugeW, gaugeH);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
      ctx.strokeRect(gx, gy, gaugeW, gaugeH);

      ctx.textAlign = "left";
      let gRow = gy + 10;
      for (const d of Entities.drums) {
        const rpm = Math.round(Math.abs(d.spinSpeed) * 60);
        const norm = Math.min(1, Math.abs(d.spinSpeed) / 14);
        ctx.fillStyle = d.color;
        ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(d.band.slice(0, 3), gx + 8, gRow);

        ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
        ctx.fillRect(gx + 36, gRow + 1, 96, 7);
        ctx.fillStyle = Math.abs(d.spinSpeed) >= 4.0 ? "#f97316" : d.color;
        ctx.fillRect(gx + 36, gRow + 1, 96 * norm, 7);

        ctx.fillStyle = "#e2e8f0";
        ctx.textAlign = "right";
        ctx.fillText(`${rpm}`, gx + gaugeW - 8, gRow);
        ctx.textAlign = "left";
        gRow += 18;
      }

      // Active hazard warning pill in bottom-center
      const hazardActive = Slag.pits.some((p) => p.state === "warning" || p.state === "erupt");
      if (hazardActive) {
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(239, 68, 68, 0.9)";
        ctx.font = "700 12px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText("▲ SLAG CREST ACTIVE ▲", w * 0.5, h - 38);
      }

      // Subtle control hint line
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(148, 163, 184, 0.72)";
      ctx.font = "400 11px system-ui, -apple-system, sans-serif";
      ctx.fillText(
        "A/D Move • W/Space Jump • E Interact • Q/R or Drag/Scroll Drums to Spin • P Pause",
        w * 0.5,
        h - 18
      );
    },
  };

  window.CrucibleHUD = HUD;
})();
