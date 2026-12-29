(() => {
  "use strict";

  const Platforms = {
    list: [],

    build(width, height) {
      const floorY = height * 0.86;

      this.list = [
        // Lower main floor decks bordering the slag pits
        { x: width * 0.23, y: floorY, w: width * 0.16, h: 22, type: "deck", struts: true },
        { x: width * 0.61, y: floorY, w: width * 0.16, h: 22, type: "deck", struts: true },
        // Mid-level side catwalks
        { x: width * 0.04, y: height * 0.62, w: width * 0.24, h: 18, type: "catwalk", struts: true },
        { x: width * 0.72, y: height * 0.62, w: width * 0.24, h: 18, type: "catwalk", struts: true },
        // Central elevated foundry bridge
        { x: width * 0.35, y: height * 0.52, w: width * 0.30, h: 20, type: "bridge", struts: false },
        // Upper maintenance ledges
        { x: width * 0.16, y: height * 0.36, w: width * 0.18, h: 16, type: "catwalk", struts: false },
        { x: width * 0.66, y: height * 0.36, w: width * 0.18, h: 16, type: "catwalk", struts: false },
      ];
    },

    update(_dt) {
      // Reserved for moving platforms / conveyors in future phases
    },

    render(ctx, height) {
      for (const p of this.list) {
        if (p.struts) {
          ctx.fillStyle = "#181d27";
          ctx.fillRect(p.x + 12, p.y + p.h, 10, height - (p.y + p.h));
          ctx.fillRect(p.x + p.w - 22, p.y + p.h, 10, height - (p.y + p.h));
        }

        ctx.fillStyle = "#262d3b";
        ctx.fillRect(p.x, p.y, p.w, p.h);

        ctx.fillStyle = "#4b5563";
        ctx.fillRect(p.x, p.y, p.w, 4);

        // Industrial hazard stripes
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

        // Warm underside reflection from molten slag below
        ctx.fillStyle = "rgba(249, 115, 22, 0.25)";
        ctx.fillRect(p.x, p.y + p.h - 2, p.w, 2);

        ctx.strokeStyle = "#111827";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
      }
    },
  };

  window.CruciblePlatforms = Platforms;
})();
