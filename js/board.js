(function () {
  const RTG = window.RTG;

  function roundRect(ctx, x, y, w, h, radius, fill, stroke) {
    const r = Math.min(radius, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  function getSpaceSize(space) {
    const scale = (RTG.layout && RTG.layout.boardScale) || 1;
    if (space.type === "corner") {
      return { w: RTG.CONFIG.cornerSpaceSize * scale, h: RTG.CONFIG.cornerSpaceSize * scale };
    }
    if (space.type === "finish") {
      return { w: RTG.CONFIG.finishWidth * scale, h: RTG.CONFIG.finishHeight * scale };
    }
    return { w: RTG.CONFIG.regularSpaceSize * scale, h: RTG.CONFIG.regularSpaceSize * scale };
  }

  function boardRect(width, height, mode) {
    const titleMode = mode === "title";
    const sidebarWidth = titleMode ? 0 : RTG.CONFIG.sidebarWidth;
    const marginX = titleMode ? 46 : Math.max(8, RTG.CONFIG.boardMargin);
    const marginY = titleMode ? 34 : 24;
    return {
      x: sidebarWidth + marginX,
      y: marginY,
      w: Math.max(titleMode ? 760 : 360, width - sidebarWidth - marginX * 2),
      h: Math.max(titleMode ? 560 : 360, height - marginY * 2),
    };
  }

  function pointOnRectPerimeter(distance, leftX, rightX, topY, bottomY) {
    const topLength = rightX - leftX;
    const sideLength = bottomY - topY;
    let remaining = distance;

    if (remaining <= topLength) return { x: leftX + remaining, y: topY };
    remaining -= topLength;
    if (remaining <= sideLength) return { x: rightX, y: topY + remaining };
    remaining -= sideLength;
    if (remaining <= topLength) return { x: rightX - remaining, y: bottomY };
    remaining -= topLength;
    return { x: leftX, y: bottomY - remaining };
  }

  function layoutBoard(width, height, mode) {
    const rect = boardRect(width, height, mode);
    const titleMode = mode === "title";
    const minScale = titleMode ? 0.62 : 0.64;
    const maxScale = titleMode ? 0.92 : 1;
    const scale = Math.max(minScale, Math.min(maxScale, rect.w / 1260, rect.h / 940));
    const overlayInsetX = Math.min(184 * scale, Math.max(78, rect.w * 0.16));
    const overlayInsetTop = Math.min(176 * scale, Math.max(78, rect.h * 0.18));
    const overlayInsetBottom = Math.min(132 * scale, Math.max(64, rect.h * 0.14));
    const overlayRect = {
      x: rect.x + overlayInsetX,
      y: rect.y + overlayInsetTop,
      w: Math.max(240, rect.w - overlayInsetX * 2),
      h: Math.max(220, rect.h - overlayInsetTop - overlayInsetBottom),
    };
    RTG.layout = {
      boardRect: rect,
      boardScale: scale,
      overlayRect,
    };
    const leftX = rect.x + 164 * scale;
    const rightX = rect.x + rect.w - 164 * scale;
    const topY = rect.y + 176 * scale;
    const bottomY = rect.y + rect.h - 132 * scale;
    const topLength = rightX - leftX;
    const sideLength = bottomY - topY;
    const perimeter = topLength * 2 + sideLength * 2;
    const pathSpaces = RTG.BOARD.slice(1, 33);
    const step = perimeter / pathSpaces.length;
    const startOffset = step * 0.6;

    pathSpaces.forEach((space, index) => {
      const point = pointOnRectPerimeter(startOffset + index * step, leftX, rightX, topY, bottomY);
      space.x = point.x;
      space.y = point.y;
    });

    RTG.BOARD[33].x = RTG.BOARD[32].x - 108 * scale;
    RTG.BOARD[33].y = RTG.BOARD[32].y;
    RTG.BOARD[0].x = leftX - 42 * scale;
    RTG.BOARD[0].y = topY + 72 * scale;
  }

  function wrapText(ctx, text, maxWidth, maxLines) {
    const words = text.split(" ");
    const lines = [];
    let current = "";

    words.forEach((word) => {
      const test = current ? `${current} ${word}` : word;
      if (current && ctx.measureText(test).width > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    });

    if (current) lines.push(current);
    if (!maxLines || lines.length <= maxLines) return lines;

    const trimmed = lines.slice(0, maxLines);
    while (trimmed.length && ctx.measureText(`${trimmed[maxLines - 1]}...`).width > maxWidth) {
      const parts = trimmed[maxLines - 1].split(" ");
      parts.pop();
      trimmed[maxLines - 1] = parts.join(" ");
    }
    trimmed[maxLines - 1] = `${trimmed[maxLines - 1]}...`;
    return trimmed;
  }

  function drawYearZones(ctx, rect) {
    const scale = (RTG.layout && RTG.layout.boardScale) || 1;
    const topZoneHeight = 154 * scale;
    const sideZoneWidth = 164 * scale;
    ctx.save();
    ctx.fillStyle = "rgba(51,168,255,0.08)";
    ctx.fillRect(rect.x + 10, rect.y + 10, rect.w - 20, topZoneHeight);
    ctx.fillStyle = "rgba(34,209,126,0.08)";
    ctx.fillRect(rect.x + rect.w - sideZoneWidth, rect.y + 10, sideZoneWidth - 10, rect.h - 20);
    ctx.fillStyle = "rgba(255,65,93,0.08)";
    ctx.fillRect(rect.x + 10, rect.y + rect.h - topZoneHeight, rect.w - 20, topZoneHeight - 10);
    ctx.fillStyle = "rgba(176,108,255,0.08)";
    ctx.fillRect(rect.x + 10, rect.y + 10, sideZoneWidth - 10, rect.h - 20);

    [
      {
        label: "FRESHMAN YEAR",
        x: rect.x + rect.w / 2 - 130 * scale,
        y: rect.y + 72 * scale,
        w: 260 * scale,
        h: 42 * scale,
        color: RTG.COLORS.freshman,
      },
      {
        label: "JUNIOR YEAR",
        x: rect.x + rect.w / 2 - 108 * scale,
        y: rect.y + rect.h - 66 * scale,
        w: 216 * scale,
        h: 42 * scale,
        color: RTG.COLORS.junior,
      },
    ].forEach((zone) => {
      ctx.fillStyle = `${zone.color}22`;
      roundRect(ctx, zone.x, zone.y, zone.w, zone.h, 18 * scale, true, false);
      ctx.strokeStyle = `${zone.color}66`;
      ctx.lineWidth = 1.5;
      roundRect(ctx, zone.x, zone.y, zone.w, zone.h, 18 * scale, false, true);
      ctx.fillStyle = "#F4F1EA";
      ctx.font = `bold ${Math.floor(18 * scale)}px ${RTG.CONFIG.displayFontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(zone.label, zone.x + zone.w / 2, zone.y + zone.h / 2 + 6 * scale);
    });

    [
      {
        label: "SOPHOMORE YEAR",
        x: rect.x + rect.w - 42 * scale,
        y: rect.y + rect.h / 2,
        w: 250 * scale,
        h: 42 * scale,
        color: RTG.COLORS.sophomore,
        rotation: Math.PI / 2,
      },
      {
        label: "SENIOR YEAR",
        x: rect.x + 42 * scale,
        y: rect.y + rect.h / 2,
        w: 210 * scale,
        h: 42 * scale,
        color: RTG.COLORS.senior,
        rotation: -Math.PI / 2,
      },
    ].forEach((zone) => {
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.rotate(zone.rotation);
      ctx.fillStyle = `${zone.color}22`;
      roundRect(ctx, -zone.w / 2, -zone.h / 2, zone.w, zone.h, 18 * scale, true, false);
      ctx.strokeStyle = `${zone.color}66`;
      ctx.lineWidth = 1.5;
      roundRect(ctx, -zone.w / 2, -zone.h / 2, zone.w, zone.h, 18 * scale, false, true);
      ctx.fillStyle = "#F4F1EA";
      ctx.font = `bold ${Math.floor(18 * scale)}px ${RTG.CONFIG.displayFontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(zone.label, 0, 6 * scale);
      ctx.restore();
    });
    ctx.restore();
  }

  function drawStarIcon(ctx, x, y, radius) {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + i * (Math.PI / 5);
      const r = i % 2 === 0 ? radius : radius * 0.45;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawIcon(ctx, space, cx, cy, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    switch (space.type) {
      case "study":
        ctx.fillRect(cx - 18, cy - 10, 14, 22);
        ctx.fillRect(cx + 4, cy - 10, 14, 22);
        ctx.beginPath();
        ctx.moveTo(cx, cy - 12);
        ctx.lineTo(cx, cy + 14);
        ctx.stroke();
        break;
      case "social":
        ctx.beginPath();
        ctx.arc(cx - 8, cy - 4, 7, 0, Math.PI * 2);
        ctx.arc(cx + 8, cy - 4, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - 16, cy + 4, 12, 10);
        ctx.fillRect(cx + 4, cy + 4, 12, 10);
        break;
      case "opportunity":
        drawStarIcon(ctx, cx, cy, 18);
        break;
      case "setback":
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 18);
        ctx.lineTo(cx + 2, cy - 6);
        ctx.lineTo(cx - 2, cy - 6);
        ctx.lineTo(cx + 8, cy + 18);
        ctx.lineTo(cx - 4, cy + 4);
        ctx.lineTo(cx, cy + 4);
        ctx.closePath();
        ctx.fill();
        break;
      case "milestone":
        ctx.fillRect(cx - 12, cy - 4, 24, 12);
        ctx.beginPath();
        ctx.arc(cx - 14, cy, 7, Math.PI / 2, Math.PI * 1.5);
        ctx.arc(cx + 14, cy, 7, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
        ctx.fillRect(cx - 4, cy + 8, 8, 10);
        ctx.fillRect(cx - 12, cy + 18, 24, 5);
        break;
      case "shortcut":
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy + 6);
        ctx.quadraticCurveTo(cx - 10, cy - 16, cx + 2, cy - 6);
        ctx.lineTo(cx + 2, cy - 14);
        ctx.lineTo(cx + 20, cy);
        ctx.lineTo(cx + 2, cy + 14);
        ctx.lineTo(cx + 2, cy + 6);
        ctx.stroke();
        break;
      case "corner":
        ctx.fillRect(cx - 16, cy - 8, 32, 10);
        ctx.beginPath();
        ctx.moveTo(cx - 20, cy - 8);
        ctx.lineTo(cx, cy - 20);
        ctx.lineTo(cx + 20, cy - 8);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + 15, cy - 8);
        ctx.lineTo(cx + 23, cy + 12);
        ctx.stroke();
        break;
      case "finish":
        const size = 8;
        for (let row = 0; row < 4; row += 1) {
          for (let col = 0; col < 4; col += 1) {
            ctx.fillStyle = (row + col) % 2 === 0 ? "#FFFFFF" : color;
            ctx.fillRect(cx - 16 + col * size, cy - 16 + row * size, size, size);
          }
        }
        break;
      default:
        break;
    }
    ctx.restore();
  }

  function drawPathConnectors(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(51,168,255,0.42)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 1; i < 33; i += 1) {
      const current = RTG.BOARD[i];
      if (i === 1) {
        ctx.moveTo(current.x, current.y);
      } else {
        ctx.lineTo(current.x, current.y);
      }
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(RTG.BOARD[32].x, RTG.BOARD[32].y);
    ctx.lineTo(RTG.BOARD[33].x, RTG.BOARD[33].y);
    ctx.stroke();
    ctx.restore();
  }

  function drawSpace(ctx, space) {
    const palette = RTG.SPACE_COLORS[space.type] || RTG.SPACE_COLORS.start;
    const size = getSpaceSize(space);
    const x = space.x - size.w / 2;
    const y = space.y - size.h / 2;
    ctx.save();
    ctx.shadowBlur = space.type === "corner" || space.type === "finish" ? 18 : 10;
    ctx.shadowColor = palette.border;
    ctx.fillStyle = RTG.COLORS.ink;
    roundRect(ctx, x + 4, y + 5, size.w, size.h, 12, true, false);
    ctx.fillStyle = palette.bg;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = space.type === "finish" ? 5 : 3;
    roundRect(ctx, x, y, size.w, size.h, 12, true, true);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    roundRect(ctx, x + 5, y + 5, size.w - 10, Math.max(8, size.h * 0.22), 8, true, false);
    drawIcon(ctx, space, space.x, space.y - (space.type === "finish" ? 4 : 6), palette.icon);

    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = `bold 13px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "left";
    ctx.fillText(String(space.index), x + 8, y + 16);

    const labelBoxH = 30;
    ctx.fillStyle = "rgba(6,10,18,0.68)";
    roundRect(ctx, x + 5, y + size.h - labelBoxH - 5, size.w - 10, labelBoxH, 9, true, false);
    ctx.fillStyle = RTG.COLORS.text;
    ctx.font = `bold 11px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "center";
    ctx.shadowBlur = 8;
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    const labelLines = wrapText(ctx, space.label.toUpperCase(), size.w - 18, 2);
    const labelY = y + size.h - (labelLines.length === 1 ? 15 : 23);
    labelLines.forEach((line, index) => {
      ctx.fillText(line, space.x, labelY + index * 14);
    });
    ctx.restore();
  }

  function draw(ctx) {
    const rect = RTG.layout && RTG.layout.boardRect ? RTG.layout.boardRect : boardRect(ctx.canvas.width, ctx.canvas.height);
    ctx.save();
    ctx.fillStyle = "rgba(3,7,18,0.7)";
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 28, true, false);
    ctx.strokeStyle = "rgba(51,168,255,0.32)";
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8, 24, false, true);
    ctx.restore();
    drawYearZones(ctx, rect);
    drawPathConnectors(ctx);
    for (let i = 1; i < RTG.BOARD.length; i += 1) {
      drawSpace(ctx, RTG.BOARD[i]);
    }
  }

  function getSpace(index) {
    return RTG.BOARD[index];
  }

  function getTokenBasePosition(index) {
    const space = getSpace(index);
    if (!space) return { x: 0, y: 0 };
    return { x: space.x, y: space.y };
  }

  RTG.board = {
    layoutBoard,
    draw,
    getSpace,
    getSpaceSize,
    getTokenBasePosition,
    getOverlayRect() {
      return RTG.layout && RTG.layout.overlayRect ? RTG.layout.overlayRect : null;
    },
    roundRect,
    drawIcon,
  };
})();
