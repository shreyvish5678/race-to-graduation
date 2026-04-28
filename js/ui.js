(function () {
  const RTG = window.RTG;

  function centeredText(ctx, text, x, y, size, color, align, alpha) {
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = align || "center";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function strokeText(ctx, text, x, y, size, fill, stroke, align) {
    ctx.save();
    ctx.font = `900 ${size}px ${RTG.CONFIG.displayFontFamily}`;
    ctx.textAlign = align || "center";
    ctx.lineJoin = "round";
    ctx.strokeStyle = stroke || RTG.COLORS.ink;
    ctx.lineWidth = Math.max(4, size * 0.12);
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function displayText(ctx, text, x, y, size, color, align, alpha) {
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = Math.max(6, size * 0.16);
    ctx.shadowOffsetY = 2;
    ctx.font = `900 ${size}px ${RTG.CONFIG.displayFontFamily}`;
    ctx.textAlign = align || "center";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawSectionCard(ctx, x, y, w, h, radius) {
    ctx.save();
    const r = radius || 12;
    ctx.fillStyle = RTG.COLORS.ink;
    RTG.board.roundRect(ctx, x + 5, y + 6, w, h, r, true, false);
    const gradient = ctx.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, "#14264A");
    gradient.addColorStop(0.48, "#0A1530");
    gradient.addColorStop(1, "#070D21");
    ctx.fillStyle = gradient;
    RTG.board.roundRect(ctx, x, y, w, h, r, true, false);
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2;
    RTG.board.roundRect(ctx, x + 4, y + 4, w - 8, h - 8, Math.max(6, r - 3), false, true);
    ctx.strokeStyle = "rgba(51,168,255,0.48)";
    ctx.lineWidth = 3;
    RTG.board.roundRect(ctx, x, y, w, h, r, false, true);
    ctx.restore();
  }

  function drawInfoChip(ctx, x, y, w, text, fill, textColor) {
    ctx.save();
    ctx.fillStyle = RTG.COLORS.ink;
    RTG.board.roundRect(ctx, x + 3, y + 4, w, 36, 10, true, false);
    ctx.fillStyle = fill || "rgba(255,255,255,0.06)";
    RTG.board.roundRect(ctx, x, y, w, 36, 10, true, false);
    ctx.strokeStyle = textColor || "rgba(255,255,255,0.2)";
    ctx.lineWidth = 2;
    RTG.board.roundRect(ctx, x, y, w, 36, 10, false, true);
    ctx.fillStyle = textColor || "#D6E3EF";
    ctx.font = `bold 13px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "center";
    ctx.fillText(text, x + w / 2, y + 23);
    ctx.restore();
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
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
      const wordsInLine = trimmed[maxLines - 1].split(" ");
      wordsInLine.pop();
      trimmed[maxLines - 1] = wordsInLine.join(" ");
    }
    trimmed[maxLines - 1] = `${trimmed[maxLines - 1]}...`;
    return trimmed;
  }

  function wrapCenteredBlock(ctx, text, centerX, startY, maxWidth, lineHeight, maxLines) {
    const lines = wrapLines(ctx, text, maxWidth, maxLines);
    lines.forEach((line, index) => {
      ctx.fillText(line, centerX, startY + index * lineHeight);
    });
  }

  function getOverlayRect(ctx) {
    if (RTG.board.getOverlayRect && RTG.board.getOverlayRect()) return RTG.board.getOverlayRect();
    if (RTG.layout && RTG.layout.boardRect) return RTG.layout.boardRect;
    return {
      x: RTG.CONFIG.sidebarWidth,
      y: 24,
      w: ctx.canvas.width - RTG.CONFIG.sidebarWidth - 48,
      h: ctx.canvas.height - 48,
    };
  }

  function fitText(ctx, text, maxWidth, startSize, minSize, weight, family) {
    let size = startSize;
    ctx.save();
    while (size > minSize) {
      ctx.font = `${weight || "bold"} ${size}px ${family || RTG.CONFIG.fontFamily}`;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 1;
    }
    ctx.restore();
    return size;
  }

  function addClickTarget(clickTargets, target) {
    clickTargets.push(target);
  }

  function drawStudentPortrait(ctx, player, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = `${player.color}20`;
    RTG.board.roundRect(ctx, x, y, w, h, 10, true, false);
    ctx.strokeStyle = player.color;
    ctx.lineWidth = 2;
    RTG.board.roundRect(ctx, x, y, w, h, 10, false, true);
    ctx.translate(x + w / 2, y + h * 0.57);
    ctx.shadowBlur = 18;
    ctx.shadowColor = player.color;
    ctx.fillStyle = player.color;
    ctx.strokeStyle = "#FFE7BF";
    ctx.lineWidth = 3;
    RTG.tokens.drawTokenShape(ctx, 0, 0, w * 0.48, h * 0.66);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFE7BF";
    ctx.beginPath();
    ctx.arc(0, -h * 0.24, w * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = RTG.COLORS.ink;
    ctx.fillRect(-w * 0.05, -h * 0.27, w * 0.03, w * 0.03);
    ctx.fillRect(w * 0.05, -h * 0.27, w * 0.03, w * 0.03);
    ctx.strokeStyle = RTG.COLORS.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -h * 0.21, w * 0.06, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  function drawButton(ctx, state, clickTargets, options) {
    const {
      id,
      x,
      y,
      w,
      h,
      label,
      action,
      fill,
      textColor,
      disabled,
      primary,
    } = options;
    const locked = !!(state.turn && state.turn.finalizing);
    const hovered =
      !disabled &&
      !locked &&
      state.mouseX >= x &&
      state.mouseX <= x + w &&
      state.mouseY >= y &&
      state.mouseY <= y + h;
    const pressed = !disabled && !locked && state.pressedTargetId === id && Date.now() - state.buttonPressAt < 220;
    const hoverScale = hovered ? 1.02 : 1;
    const pressScale = pressed ? 0.95 : 1;
    const scale = hoverScale * pressScale;
    const isDisabled = disabled || locked;
    const bg = isDisabled ? "#1A2230" : fill;
    const fg = isDisabled ? "#5F7282" : textColor;

    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-(x + w / 2), -(y + h / 2));
    ctx.fillStyle = RTG.COLORS.ink;
    RTG.board.roundRect(ctx, x + 4, y + 5, w, h, 10, true, false);
    ctx.fillStyle = bg;
    if (hovered && !isDisabled) {
      ctx.shadowBlur = 24;
      ctx.shadowColor = fill;
    }
    RTG.board.roundRect(ctx, x, y, w, h, 10, true, false);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    RTG.board.roundRect(ctx, x + 5, y + 5, w - 10, Math.max(8, h * 0.28), 7, true, false);
    ctx.strokeStyle = hovered && !isDisabled ? "#FFFFFF" : "rgba(255,255,255,0.28)";
    ctx.lineWidth = hovered && !isDisabled ? 3 : 2;
    RTG.board.roundRect(ctx, x, y, w, h, 10, false, true);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.font = `900 ${Math.min(17, Math.max(12, h * 0.36))}px ${RTG.CONFIG.fontFamily}`;
    ctx.shadowBlur = 0;
    ctx.fillText(label, x + w / 2, y + h / 2 + 6);
    ctx.restore();

    if (!isDisabled) {
      addClickTarget(clickTargets, { id, x, y, w, h, action, label, primary: !!primary });
    }
  }

  function drawCoin(ctx, x, y, size) {
    ctx.save();
    ctx.fillStyle = RTG.COLORS.tokens;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFF2A8";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#413400";
    ctx.font = `bold ${size}px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "center";
    ctx.fillText("*", x, y + size * 0.35);
    ctx.restore();
  }

  function drawSidebarIcons(ctx, type, x, y, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    if (type === "stress") {
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 10);
      ctx.lineTo(x + 2, y - 2);
      ctx.lineTo(x - 1, y - 2);
      ctx.lineTo(x + 7, y + 10);
      ctx.lineTo(x - 3, y + 3);
      ctx.lineTo(x, y + 3);
      ctx.closePath();
      ctx.fill();
    } else if (type === "knowledge") {
      ctx.fillRect(x - 11, y - 8, 8, 16);
      ctx.fillRect(x + 3, y - 8, 8, 16);
      ctx.beginPath();
      ctx.moveTo(x, y - 10);
      ctx.lineTo(x, y + 10);
      ctx.stroke();
    } else if (type === "social") {
      ctx.beginPath();
      ctx.arc(x - 6, y - 2, 5, 0, Math.PI * 2);
      ctx.arc(x + 6, y - 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 11, y + 4, 8, 8);
      ctx.fillRect(x + 3, y + 4, 8, 8);
    } else if (type === "tokens") {
      drawCoin(ctx, x, y, 10);
    } else if (type === "cards") {
      RTG.board.roundRect(ctx, x - 12, y - 12, 24, 24, 5, false, true);
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 12);
      ctx.lineTo(x + 12, y + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSidebarTurnOrder(ctx, state, panelPadding, innerW, y) {
    const order = state.players.map((_, offset) => state.players[(state.currentPlayerIndex + offset) % state.players.length]);
    const cardH = 34 + order.length * 30;
    drawSectionCard(ctx, panelPadding, y, innerW, cardH, 18);
    ctx.fillStyle = RTG.COLORS.textMuted;
    ctx.font = `bold 11px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "left";
    ctx.fillText("TURN ORDER", panelPadding + 12, y + 18);

    order.forEach((player, index) => {
      const rowY = y + 38 + index * 30;
      const badgeLabel = index === 0 ? "NOW" : index === 1 ? "NEXT" : String(index + 1);
      const badgeFill = index === 0 ? player.color : index === 1 ? player.colorLight || player.color : "rgba(255,255,255,0.12)";
      ctx.fillStyle = badgeFill;
      RTG.board.roundRect(ctx, panelPadding + 12, rowY - 13, 38, 20, 10, true, false);
      ctx.fillStyle = index <= 1 ? "#0A1522" : "#BFD0DE";
      ctx.font = `bold 10px ${RTG.CONFIG.fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(badgeLabel, panelPadding + 31, rowY + 1);

      ctx.fillStyle = player.color;
      ctx.beginPath();
      ctx.arc(panelPadding + 62, rowY - 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = RTG.COLORS.text;
      ctx.font = `11px ${RTG.CONFIG.fontFamily}`;
      ctx.textAlign = "left";
      ctx.fillText(player.username, panelPadding + 74, rowY + 1);
      ctx.fillStyle = "#A1B4C5";
      ctx.fillText(`${player.position}/${RTG.CONFIG.boardLength}`, panelPadding + innerW - 56, rowY + 1);
    });

    return cardH;
  }

  function displayedStressForSidebar(state, player) {
    if (!player) return 0;
    if (["DICE_ROLL", "TOKEN_MOVE", "YEAR_TRANSITION"].includes(state.gameState) && state.turn && state.turn.stressSnapshot != null) {
      return state.turn.stressSnapshot;
    }
    return player.stress;
  }

  function drawSidebarPips(ctx, x, y, value, max, color) {
    const count = Math.min(max, 10);
    for (let i = 0; i < count; i += 1) {
      ctx.fillStyle = i < value ? color : "rgba(255,255,255,0.1)";
      RTG.board.roundRect(ctx, x + i * 6, y, 5, 8, 3, true, false);
    }
  }

  function drawCompactSidebar(ctx, state, clickTargets) {
    if (!state.players.length) return;
    const player = state.players[state.currentPlayerIndex];
    const displayedStress = displayedStressForSidebar(state, player);
    const w = RTG.CONFIG.sidebarWidth;
    const x = 6;
    const y = 8;
    const panelW = w - 12;
    const panelH = ctx.canvas.height - 24;
    const yearKey = RTG.rules.yearForPosition(Math.max(1, player.position));
    ctx.save();
    ctx.fillStyle = "rgba(4,6,12,0.96)";
    ctx.fillRect(0, 0, w, ctx.canvas.height);
    ctx.strokeStyle = player.color;
    ctx.lineWidth = 2;
    RTG.board.roundRect(ctx, x, y, panelW, panelH, 8, false, true);
    ctx.fillStyle = player.color;
    ctx.font = `900 12px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "left";
    ctx.fillText(`PLAYER ${state.currentPlayerIndex + 1}`, x + 14, y + 22);
    const name = player.username.toUpperCase();
    ctx.font = `900 ${fitText(ctx, name, panelW - 28, 24, 16, "900", RTG.CONFIG.displayFontFamily)}px ${RTG.CONFIG.displayFontFamily}`;
    ctx.fillText(name, x + 14, y + 50);
    drawStudentPortrait(ctx, player, x + 22, y + 60, panelW - 44, 92);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    RTG.board.roundRect(ctx, x + 16, y + 158, panelW - 32, 24, 5, true, false);
    ctx.strokeStyle = RTG.COLORS[yearKey];
    RTG.board.roundRect(ctx, x + 16, y + 158, panelW - 32, 24, 5, false, true);
    centeredText(ctx, RTG.YEAR_LABELS[yearKey].toUpperCase(), x + panelW / 2, y + 175, 12, RTG.COLORS[yearKey]);
    const rows = [
      { key: "stress", label: "STRESS", value: displayedStress, max: 5, color: RTG.COLORS.stress, text: `${displayedStress}/5` },
      { key: "knowledge", label: "KNOWLEDGE", value: player.knowledge, max: 10, color: RTG.COLORS.knowledge, text: String(player.knowledge) },
      { key: "social", label: "SOCIAL", value: player.social, max: 10, color: RTG.COLORS.social, text: String(player.social) },
      { key: "tokens", label: "TOKENS", value: player.opportunityTokens, max: RTG.CONFIG.maxTokens, color: RTG.COLORS.tokens, text: `${player.opportunityTokens}/${RTG.CONFIG.maxTokens}` },
      { key: "cards", label: "CARDS", value: player.cards.length, max: RTG.CONFIG.maxCards, color: "#C56CFF", text: String(player.cards.length) },
    ];
    rows.forEach((row, index) => {
      const rowY = y + 196 + index * 42;
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      RTG.board.roundRect(ctx, x + 10, rowY - 4, panelW - 20, 36, 6, true, false);
      ctx.strokeStyle = `${row.color}66`;
      ctx.lineWidth = 1;
      RTG.board.roundRect(ctx, x + 10, rowY - 4, panelW - 20, 36, 6, false, true);
      drawSidebarIcons(ctx, row.key, x + 22, rowY + 14, row.color);
      ctx.fillStyle = row.color;
      ctx.font = `900 11px ${RTG.CONFIG.fontFamily}`;
      ctx.textAlign = "left";
      ctx.fillText(row.label, x + 39, rowY + 10);
      ctx.fillStyle = RTG.COLORS.text;
      ctx.font = `900 13px ${RTG.CONFIG.fontFamily}`;
      ctx.fillText(row.text, x + 39, rowY + 27);
      drawSidebarPips(ctx, x + 70, rowY + 19, row.value, row.max, row.color);
    });
    const tipY = ctx.canvas.height - 90;
    ctx.fillStyle = state.gameState === "TURN_ACTIONS" ? "rgba(45,125,255,0.11)" : "rgba(255,65,93,0.11)";
    RTG.board.roundRect(ctx, x + 10, tipY, panelW - 20, 72, 6, true, false);
    ctx.strokeStyle = `${player.color}66`;
    RTG.board.roundRect(ctx, x + 10, tipY, panelW - 20, 72, 6, false, true);
    ctx.fillStyle = "#FFE7CF";
    ctx.font = `900 10px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "left";
    wrapLines(ctx, state.turnMessage || "Pick smart risks and keep moving.", panelW - 40, 4).forEach((line, index) => {
      ctx.fillText(line, x + 20, tipY + 20 + index * 13);
    });
    ctx.restore();
  }

  function drawStatsPanel(ctx, state, clickTargets) {
    if (!state.players.length) return;
    drawCompactSidebar(ctx, state, clickTargets);
    return;
    const player = state.players[state.currentPlayerIndex];
    const displayedStress = displayedStressForSidebar(state, player);
    const panelX = 0;
    const panelW = RTG.CONFIG.sidebarWidth;
    const panelPadding = 14;
    const innerW = panelW - panelPadding * 2;
    const headerY = 14;
    const headerH = 80;
    const statsY = headerY + headerH + 12;
    const statsH = 212;
    const handH = 170;
    const handY = ctx.canvas.height - handH - 16;
    const inActionPhase = state.gameState === "TURN_ACTIONS";
    const buttonCount = 5;
    const actionH = 40 + buttonCount * 40;
    const actionY = Math.max(statsY + statsH + 12, handY - actionH - 14);
    ctx.save();
    ctx.fillStyle = "rgba(10, 12, 20, 0.92)";
    ctx.fillRect(panelX, 0, panelW, ctx.canvas.height);
    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(panelW, 0);
    ctx.lineTo(panelW, ctx.canvas.height);
    ctx.stroke();

    drawSectionCard(ctx, panelPadding, headerY, innerW, headerH, 18);
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(panelPadding + 24, headerY + 28, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `22px ${RTG.CONFIG.displayFontFamily}`;
    ctx.textAlign = "left";
    ctx.fillText(player.username, panelPadding + 46, headerY + 38);
    ctx.fillStyle = player.color;
    ctx.font = `bold 11px ${RTG.CONFIG.fontFamily}`;
    ctx.fillText("ACTIVE PLAYER", panelPadding + 46, headerY + 56);

    const yearKey = RTG.rules.yearForPosition(Math.max(1, player.position));
    ctx.fillStyle = `${RTG.COLORS[yearKey]}22`;
    RTG.board.roundRect(ctx, panelPadding + 12, headerY + 58, 114, 16, 8, true, false);
    ctx.fillStyle = RTG.COLORS[yearKey];
    ctx.font = `bold 10px ${RTG.CONFIG.fontFamily}`;
    ctx.fillText(RTG.YEAR_LABELS[yearKey].toUpperCase(), panelPadding + 20, headerY + 70);

    if (player.hasSlipstream) {
      const pulse = 0.82 + Math.sin(Date.now() * 0.006) * 0.18;
      ctx.fillStyle = `rgba(74,255,237,${pulse})`;
      RTG.board.roundRect(ctx, panelPadding + innerW - 106, headerY + 54, 94, 20, 10, true, false);
      ctx.fillStyle = "#071520";
      ctx.font = `bold 10px ${RTG.CONFIG.fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText("SLIPSTREAM", panelPadding + innerW - 59, headerY + 67);
    }

    const rows = [
      { key: "stress", label: "Stress", value: displayedStress, color: RTG.COLORS.stress },
      { key: "knowledge", label: "Knowledge", value: player.knowledge, color: RTG.COLORS.knowledge },
      { key: "social", label: "Social", value: player.social, color: RTG.COLORS.social },
      { key: "tokens", label: "Tokens", value: player.opportunityTokens, color: RTG.COLORS.tokens },
      { key: "cards", label: "Cards", value: player.cards.length, color: RTG.COLORS.text },
    ];

    drawSectionCard(ctx, panelPadding, statsY, innerW, statsH, 18);
    rows.forEach((row, index) => {
      const rowTop = statsY + 10 + index * 40;
      const centerY = rowTop + 18;
      if (index > 0) {
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.beginPath();
        ctx.moveTo(panelPadding + 14, rowTop - 8);
        ctx.lineTo(panelPadding + innerW - 14, rowTop - 8);
        ctx.stroke();
      }
      drawSidebarIcons(ctx, row.key, panelPadding + 18, centerY, row.color);
      ctx.fillStyle = RTG.COLORS.textMuted;
      ctx.font = `bold 11px ${RTG.CONFIG.fontFamily}`;
      ctx.textAlign = "left";
      ctx.fillText(row.label.toUpperCase(), panelPadding + 42, rowTop + 4);
      ctx.fillStyle = RTG.COLORS.text;
      ctx.font = `bold 28px ${RTG.CONFIG.displayFontFamily}`;
      ctx.fillText(String(row.value), panelPadding + 40, rowTop + 30);

      if (row.key === "stress") {
        for (let i = 0; i < 5; i += 1) {
          const pulse = i >= 3 ? 0.75 + Math.sin(Date.now() * 0.01 + i) * 0.25 : 1;
          ctx.fillStyle = i < displayedStress ? `rgba(255,74,74,${pulse})` : "rgba(255,255,255,0.09)";
          RTG.board.roundRect(ctx, panelPadding + 120 + i * 22, rowTop + 6, 16, 14, 5, true, false);
        }
      } else if (row.key === "knowledge") {
        const maxBar = Math.min(6, player.knowledge);
        for (let i = 0; i < 6; i += 1) {
          ctx.fillStyle = i < maxBar ? "rgba(74,158,255,0.95)" : "rgba(255,255,255,0.09)";
          RTG.board.roundRect(ctx, panelPadding + 120 + i * 16, rowTop + 6, 12, 14, 4, true, false);
        }
        if (player.knowledge > 6) {
          ctx.fillStyle = RTG.COLORS.knowledge;
          ctx.font = `12px ${RTG.CONFIG.fontFamily}`;
          ctx.fillText("+", panelPadding + innerW - 14, rowTop + 18);
        }
      } else if (row.key === "social") {
        for (let i = 0; i < Math.max(player.social, 1); i += 1) {
          ctx.fillStyle = i < player.social ? "rgba(74,255,145,0.95)" : "rgba(255,255,255,0.09)";
          ctx.beginPath();
          ctx.arc(panelPadding + 126 + i * 17, rowTop + 13, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (row.key === "tokens") {
        for (let i = 0; i < 3; i += 1) {
          if (i < player.opportunityTokens) drawCoin(ctx, panelPadding + 126 + i * 22, rowTop + 12, 8);
          else {
            ctx.strokeStyle = "rgba(255,255,255,0.12)";
            ctx.beginPath();
            ctx.arc(panelPadding + 126 + i * 22, rowTop + 12, 8, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    });

    drawSectionCard(ctx, panelPadding, handY, innerW, handH, 18);
    ctx.fillStyle = RTG.COLORS.textMuted;
    ctx.font = `bold 11px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "left";
    ctx.fillText("CARDS IN HAND", panelPadding + 12, handY + 18);

    const handSlots = Math.max(RTG.CONFIG.maxCards, 2);
    const gap = 10;
    const cardWidth = Math.floor((innerW - 24 - gap * (handSlots - 1)) / handSlots);
    const cardHeight = 108;
    player.cards.forEach((card, index) => {
      const cardX = panelPadding + 12 + index * (cardWidth + gap);
      const cardY = handY + 30;
      RTG.cards.drawCard(ctx, card, cardX, cardY, cardWidth, cardHeight, {
        highlight: player.color,
        compact: true,
      });
      ctx.fillStyle = "#C8D4E0";
      ctx.font = `bold 10px ${RTG.CONFIG.fontFamily}`;
      ctx.fillText("TAP TO PLAY", cardX + 10, cardY + cardHeight + 18);
      if (state.gameState === "TURN_ACTIONS" && !player.playedCardThisTurn) {
        addClickTarget(clickTargets, {
          id: `sidebar-card-${index}`,
          x: cardX,
          y: cardY,
          w: cardWidth,
          h: cardHeight,
          action: RTG.game.openCardPlay,
        });
      }
    });

    if (!player.cards.length) {
      ctx.fillStyle = "#8292A4";
      ctx.font = `13px ${RTG.CONFIG.fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText("No cards yet.", panelPadding + innerW / 2, handY + 76);
      ctx.fillText("Opportunity spaces and support buys add them.", panelPadding + innerW / 2, handY + 98);
    }

    if (state.gameState === "TURN_ACTIONS") {
      const buttons = [
            {
              id: "action-end-turn",
              label: "End Turn",
              fill: RTG.COLORS.primary,
              action: RTG.game.finalizeTurn,
              disabled: false,
            },
            {
              id: "action-play-card",
              label: "Play Card",
              fill: "#2A2A3A",
              action: RTG.game.openCardPlay,
              disabled: player.cards.length === 0 || player.playedCardThisTurn,
            },
            {
              id: "action-buy-support",
              label: "Buy Support (2 Knowledge)",
              fill: RTG.COLORS.knowledge,
              action: RTG.game.buySupportCard,
              disabled: player.knowledge < 2 || state.turn.supportPurchaseUsed,
            },
            {
              id: "action-use-social",
              label: "Spend 1 Social: -2 Stress",
              fill: RTG.COLORS.success,
              action: RTG.game.useSocialRelief,
              disabled: player.social <= 0 || player.usedSocialRelief || player.stress <= 0,
            },
            {
              id: "action-token-boost",
              label: "Spend Token (+2 Next Turn)",
              fill: RTG.COLORS.warn,
              action: RTG.game.spendTokenForMomentum,
              disabled: player.opportunityTokens <= 0 || player.spentTokenThisTurn,
            },
          ];

      drawSectionCard(ctx, panelPadding, actionY, innerW, 38 + buttons.length * 40, 18);
      ctx.fillStyle = RTG.COLORS.textMuted;
      ctx.font = `bold 11px ${RTG.CONFIG.fontFamily}`;
      ctx.textAlign = "left";
      ctx.fillText("POST-MOVE ACTIONS", panelPadding + 12, actionY + 18);
      buttons.forEach((button, index) => {
        drawButton(ctx, state, clickTargets, {
          ...button,
          x: panelPadding + 12,
          y: actionY + 28 + index * 40,
          w: innerW - 24,
          h: 34,
          textColor: button.disabled ? "#555" : button.fill === "#2A2A3A" ? "#CCCCCC" : "#FFFFFF",
          primary: index === 0,
        });
      });
    }

    if (state.turnMessage && state.gameState !== "GAME_OVER") {
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      RTG.board.roundRect(ctx, panelPadding, ctx.canvas.height - 28, innerW, 16, 8, true, false);
      ctx.fillStyle = "#D6E4F0";
      ctx.font = `10px ${RTG.CONFIG.fontFamily}`;
      ctx.textAlign = "left";
      ctx.fillText(state.turnMessage, panelPadding + 10, ctx.canvas.height - 16);
    }

    ctx.restore();
  }

  function drawTimer(ctx, state) {
    if (!state.timerEnabled || !state.timerStarted || !RTG.layout || !RTG.layout.boardRect) return;
    if (["TURN_START", "TOKEN_MOVE", "ENERGY_PICK", "DICE_ROLL", "TURN_ACTIONS"].includes(state.gameState)) return;
    const total = Math.max(0, Math.ceil(state.timerRemainingMs / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = String(total % 60).padStart(2, "0");
    const rect = RTG.layout.boardRect;
    const overlayRect = getOverlayRect(ctx);
    ctx.save();
    ctx.fillStyle = "rgba(13,21,32,0.85)";
    RTG.board.roundRect(ctx, overlayRect.x + overlayRect.w - 156, rect.y + 18, 150, 34, 10, true, false);
    ctx.fillStyle = RTG.COLORS.text;
    ctx.font = `bold 15px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "center";
    ctx.fillText(`${minutes}:${seconds} remaining`, overlayRect.x + overlayRect.w - 81, rect.y + 41);
    ctx.restore();
  }

  function drawTitle(ctx, state, clickTargets) {
    ctx.save();
    ctx.fillStyle = "#030716";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    state.titleStars.forEach((star) => {
      ctx.fillStyle = `rgba(255,255,255,${star.alpha})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    });
    const panelW = Math.min(720, ctx.canvas.width - 80);
    const panelX = ctx.canvas.width / 2 - panelW / 2;
    const panelY = Math.max(28, ctx.canvas.height / 2 - 300);
    drawSectionCard(ctx, panelX, panelY, panelW, 430, 26);
    strokeText(ctx, "RACE", ctx.canvas.width / 2, panelY + 92, 78, RTG.COLORS.tokens, "#5B2C00");
    strokeText(ctx, "TO", ctx.canvas.width / 2, panelY + 138, 34, "#FFFFFF", "#123162");
    strokeText(ctx, "GRADUATION", ctx.canvas.width / 2, panelY + 206, 62, "#33A8FF", "#041C54");
    ctx.fillStyle = "#5C2F8F";
    RTG.board.roundRect(ctx, ctx.canvas.width / 2 - 178, panelY + 224, 356, 34, 8, true, false);
    ctx.strokeStyle = RTG.COLORS.tokens;
    ctx.lineWidth = 2;
    RTG.board.roundRect(ctx, ctx.canvas.width / 2 - 178, panelY + 224, 356, 34, 8, false, true);
    centeredText(ctx, "A HIGH SCHOOL STORY", ctx.canvas.width / 2, panelY + 247, 18, RTG.COLORS.tokens);
    RTG.PLAYER_COLORS.forEach((colorInfo, index) => {
      const px = ctx.canvas.width / 2 - 144 + index * 96;
      const py = panelY + 330 + Math.sin(Date.now() * 0.003 + index) * 5;
      drawStudentPortrait(ctx, { color: colorInfo.hex, id: index }, px - 36, py - 58, 72, 104);
    });
    drawButton(ctx, state, clickTargets, {
      id: "title-start",
      x: ctx.canvas.width / 2 - 150,
      y: panelY + 454,
      w: 300,
      h: 70,
      label: "START",
      fill: RTG.COLORS.tokens,
      textColor: "#261700",
      action: RTG.game.startSetupCount,
      primary: true,
    });
    drawButton(ctx, state, clickTargets, {
      id: "toggle-timer",
      x: ctx.canvas.width / 2 + 192,
      y: panelY + 480,
      w: 156,
      h: 44,
      label: state.timerEnabled ? "TIMER ON" : "TIMER OFF",
      fill: state.timerEnabled ? RTG.COLORS.success : "#233246",
      textColor: state.timerEnabled ? "#04150D" : "#C9D9EE",
      action: RTG.game.toggleTimer,
    });
    ctx.restore();
  }

  function drawSetupCount(ctx, state, clickTargets) {
    ctx.save();
    ctx.fillStyle = "#030716";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const panelW = Math.min(720, ctx.canvas.width - 80);
    const panelH = 520;
    const x = ctx.canvas.width / 2 - panelW / 2;
    const y = ctx.canvas.height / 2 - panelH / 2;
    drawSectionCard(ctx, x, y, panelW, panelH, 26);
    centeredText(ctx, "SETUP", ctx.canvas.width / 2, y + 34, 22, RTG.COLORS.knowledge);
    strokeText(ctx, "HOW MANY PLAYERS?", ctx.canvas.width / 2, y + 112, 42, RTG.COLORS.text, RTG.COLORS.ink);
    centeredText(ctx, "CHOOSE 2, 3, OR 4 PLAYERS", ctx.canvas.width / 2, y + 150, 18, "#B7C9E4");
    [2, 3, 4].forEach((count, index) => {
      const cardW = Math.min(172, (panelW - 140) / 3);
      const bx = x + (panelW - (cardW * 3 + 28 * 2)) / 2 + index * (cardW + 28);
      const by = y + 190;
      const color = RTG.PLAYER_COLORS[index].hex;
      ctx.fillStyle = `${color}22`;
      RTG.board.roundRect(ctx, bx, by, cardW, 224, 14, true, false);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      RTG.board.roundRect(ctx, bx, by, cardW, 224, 14, false, true);
      strokeText(ctx, String(count), bx + cardW / 2, by + 76, 76, "#FFF8E5", color);
      for (let i = 0; i < count; i += 1) {
        ctx.save();
        ctx.translate(bx + cardW / 2 - (count - 1) * 20 + i * 40, by + 148);
        ctx.fillStyle = RTG.PLAYER_COLORS[i].hex;
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2;
        RTG.tokens.drawTokenShape(ctx, 0, 0, 26, 36);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      centeredText(ctx, `${count} PLAYERS`, bx + cardW / 2, by + 198, 15, "#E7F0FF");
      addClickTarget(clickTargets, {
        id: `player-count-${count}`,
        x: bx,
        y: by,
        w: cardW,
        h: 224,
        action: () => RTG.game.pickPlayerCount(count),
        primary: count === 2,
      });
    });
    centeredText(ctx, "* MORE PLAYERS = MORE CHAOS! *", ctx.canvas.width / 2, y + 462, 16, RTG.COLORS.tokens);
    ctx.restore();
  }

  function drawSetupNames(ctx, state, clickTargets) {
    const colorInfo = RTG.PLAYER_COLORS[state.nameEntryIndex];
    ctx.save();
    ctx.fillStyle = "#030716";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const panelW = Math.min(720, ctx.canvas.width - 80);
    const panelH = 520;
    const panelX = ctx.canvas.width / 2 - panelW / 2;
    const panelY = ctx.canvas.height / 2 - panelH / 2;
    drawSectionCard(ctx, panelX, panelY, panelW, panelH, 26);
    ctx.strokeStyle = colorInfo.hex;
    ctx.lineWidth = 4;
    RTG.board.roundRect(ctx, panelX + 10, panelY + 10, panelW - 20, panelH - 20, 20, false, true);
    centeredText(ctx, "SETUP", ctx.canvas.width / 2, panelY + 34, 22, colorInfo.hex);
    strokeText(ctx, `PLAYER ${state.nameEntryIndex + 1}`, panelX + panelW * 0.68, panelY + 104, 48, colorInfo.hex, RTG.COLORS.ink);
    centeredText(ctx, "ENTER YOUR NAME", panelX + panelW * 0.68, panelY + 142, 20, RTG.COLORS.text);
    drawStudentPortrait(ctx, { color: colorInfo.hex, id: state.nameEntryIndex }, panelX + 66, panelY + 118, 220, 300);
    const input = {
      x: panelX + panelW * 0.49,
      y: panelY + 178,
      w: panelW * 0.42,
      h: 78,
    };
    ctx.fillStyle = "#0C0A10";
    RTG.board.roundRect(ctx, input.x, input.y, input.w, input.h, 14, true, false);
    ctx.strokeStyle = colorInfo.hex;
    ctx.lineWidth = 3;
    RTG.board.roundRect(ctx, input.x, input.y, input.w, input.h, 14, false, true);
    ctx.fillStyle = RTG.COLORS.text;
    ctx.font = `900 34px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "left";
    const cursor = Math.floor(Date.now() / 500) % 2 === 0 ? "|" : "";
    if (state.inputBuffer) {
      ctx.fillText(`${state.inputBuffer.toUpperCase()} ${cursor}`, input.x + 24, input.y + 50);
    } else {
      ctx.fillStyle = "#736D79";
      ctx.fillText(cursor, input.x + 24, input.y + 50);
    }
    centeredText(ctx, "MAX 12 CHARACTERS", panelX + panelW * 0.68, panelY + 294, 14, "#A9BBCB");
    drawButton(ctx, state, clickTargets, {
      id: "name-ready",
      x: panelX + panelW * 0.53,
      y: panelY + 342,
      w: panelW * 0.32,
      h: 68,
      label: "READY!",
      fill: colorInfo.hex,
      textColor: colorInfo.name === "Gold" ? "#281900" : "#FFFFFF",
      action: RTG.game.confirmName,
      primary: true,
    });
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = i === state.nameEntryIndex ? colorInfo.hex : "rgba(255,255,255,0.08)";
      ctx.strokeStyle = i === state.nameEntryIndex ? colorInfo.light : "rgba(255,255,255,0.2)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ctx.canvas.width / 2 - 54 + i * 36, panelY + panelH - 54, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPassScreen(ctx, state, clickTargets, nextState) {
    const targetIndex = state.nextPlayerIndex == null ? (state.currentPlayerIndex + 1) % state.players.length : state.nextPlayerIndex;
    const player =
      nextState === "TURN_START"
        ? state.players[state.currentPlayerIndex]
        : state.players[targetIndex];
    const yearKey = RTG.rules.yearForPosition(Math.max(1, player.position));
    ctx.save();
    ctx.fillStyle = "#050814";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const panelW = Math.min(760, ctx.canvas.width - 80);
    const panelH = Math.min(500, ctx.canvas.height - 80);
    const panelX = ctx.canvas.width / 2 - panelW / 2;
    const panelY = ctx.canvas.height / 2 - panelH / 2;
    drawSectionCard(ctx, panelX, panelY, panelW, panelH, 26);
    ctx.strokeStyle = player.color;
    ctx.lineWidth = 4;
    RTG.board.roundRect(ctx, panelX + 10, panelY + 10, panelW - 20, panelH - 20, 20, false, true);
    centeredText(ctx, "* PASS THE COMPUTER TO *", panelX + panelW * 0.66, panelY + 54, 23, player.colorLight || player.color);
    strokeText(ctx, player.username.toUpperCase(), panelX + panelW * 0.66, panelY + 132, 62, player.colorLight || player.color, "#220605");
    drawStudentPortrait(ctx, player, panelX + 64, panelY + 84, panelW * 0.25, panelH * 0.5);
    drawInfoChip(ctx, panelX + panelW * 0.48, panelY + 154, panelW * 0.36, RTG.YEAR_LABELS[yearKey].toUpperCase(), `${RTG.COLORS[yearKey]}22`, RTG.COLORS[yearKey]);
    centeredText(ctx, "It's your turn!", panelX + panelW * 0.66, panelY + 242, 22, RTG.COLORS.text);
    centeredText(ctx, "Make smart choices and enjoy the ride.", panelX + panelW * 0.66, panelY + 270, 16, "#FFE9A8");
    const stats = [
      { label: "STRESS", value: `${player.stress}/5`, color: RTG.COLORS.stress },
      { label: "KNOWLEDGE", value: String(player.knowledge), color: RTG.COLORS.knowledge },
      { label: "SOCIAL", value: String(player.social), color: RTG.COLORS.social },
      { label: "TOKENS", value: `${player.opportunityTokens}/${RTG.CONFIG.maxTokens}`, color: RTG.COLORS.tokens },
      { label: "CARDS", value: player.cards.length, color: "#C56CFF" },
    ];
    const statX = panelX + panelW * 0.46;
    const statY = panelY + 278;
    const statGap = 10;
    const statW = (panelW * 0.47 - statGap * 2) / 3;
    const statH = 58;
    stats.forEach((stat, index) => {
      const row = index < 3 ? 0 : 1;
      const col = index < 3 ? index : index - 3;
      const rowCount = row === 0 ? 3 : 2;
      const rowOffset = row === 0 ? 0 : (statW + statGap) / 2;
      const sx = statX + rowOffset + col * (statW + statGap);
      const sy = statY + row * (statH + 10);
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      RTG.board.roundRect(ctx, sx, sy, statW, statH, 8, true, false);
      ctx.strokeStyle = stat.color;
      ctx.lineWidth = 2;
      RTG.board.roundRect(ctx, sx, sy, statW, statH, 8, false, true);
      centeredText(ctx, stat.label, sx + statW / 2, sy + 20, 11, stat.color);
      centeredText(ctx, String(stat.value), sx + statW / 2, sy + 45, 19, RTG.COLORS.text);
    });
    centeredText(ctx, "TAP TO BEGIN YOUR TURN!", panelX + panelW / 2, panelY + panelH - 42, 30, player.colorLight || player.color);
    if (nextState !== "PASS_DEVICE") {
      addClickTarget(clickTargets, {
        id: nextState === "TURN_START" ? "pass-start" : "pass-device",
        x: 0,
        y: 0,
        w: ctx.canvas.width,
        h: ctx.canvas.height,
        action: nextState === "TURN_START" ? RTG.game.beginTurn : RTG.game.advancePlayer,
        primary: true,
      });
    }
    ctx.restore();
  }

  function drawEnergyPick(ctx, state, clickTargets) {
    const player = state.players[state.currentPlayerIndex];
    drawStatsPanel(ctx, state, clickTargets);
    drawBoardHeader(ctx, state, clickTargets);
    const overlayRect = getOverlayRect(ctx);
    const safeMax = RTG.rules.safeMaxEnergy(player.knowledge);
    const availableWidth = overlayRect.w - 30;
    const gap = Math.max(8, Math.min(12, overlayRect.w * 0.015));
    const cardWidth = Math.min(108, Math.floor((availableWidth - gap * 4) / 5));
    const cardHeight = Math.max(176, Math.min(220, overlayRect.h - 150));
    const totalWidth = cardWidth * 5 + gap * 4;
    const startX = overlayRect.x + (overlayRect.w - totalWidth) / 2;
    const panelH = cardHeight + 148;
    const panelY = overlayRect.y + Math.max(20, (overlayRect.h - panelH) / 2);
    drawSectionCard(ctx, startX - 16, panelY, totalWidth + 32, panelH, 22);
    displayText(ctx, "PICK YOUR ENERGY!", startX + totalWidth / 2, panelY + 42, Math.min(34, Math.max(24, overlayRect.w * 0.05)), RTG.COLORS.text);
    centeredText(ctx, "ROLL THE DIE TO MOVE", startX + totalWidth / 2, panelY + 70, 14, RTG.COLORS.knowledge);
    for (let energy = 1; energy <= 5; energy += 1) {
      const x = startX + (energy - 1) * (cardWidth + gap);
      const y = panelY + 104;
      const palette = [RTG.COLORS.social, RTG.COLORS.tokens, RTG.COLORS.knowledge, RTG.COLORS.senior, RTG.COLORS.stress][energy - 1];
      const hovered = state.mouseX >= x && state.mouseX <= x + cardWidth && state.mouseY >= y && state.mouseY <= y + cardHeight;
      ctx.save();
      ctx.shadowBlur = hovered ? 24 : 12;
      ctx.shadowColor = palette;
      ctx.fillStyle = `${palette}22`;
      RTG.board.roundRect(ctx, x, y, cardWidth, cardHeight, 12, true, false);
      ctx.strokeStyle = palette;
      ctx.lineWidth = hovered ? 4 : 3;
      RTG.board.roundRect(ctx, x, y, cardWidth, cardHeight, 12, false, true);
      strokeText(ctx, String(energy), x + cardWidth / 2, y + Math.min(64, cardHeight * 0.34), Math.min(58, Math.max(34, cardWidth * 0.55)), "#FFF8E5", palette);
      centeredText(ctx, rangePreview(energy), x + cardWidth / 2, y + Math.min(104, cardHeight * 0.52), 11, "#D8E8F5");
      centeredText(ctx, formulaPreview(energy), x + cardWidth / 2, y + Math.min(136, cardHeight * 0.68), 12, "#FFF3BC");
      centeredText(ctx, stressPreview(energy), x + cardWidth / 2, y + Math.min(166, cardHeight * 0.82), 11, energy > safeMax ? RTG.COLORS.stress : "#BDEACB");
      ctx.restore();
      addClickTarget(clickTargets, {
        id: `energy-${energy}`,
        x,
        y,
        w: cardWidth,
        h: cardHeight,
        action: () => RTG.game.selectEnergy(energy),
        primary: energy === 3,
      });
    }
    drawInfoChip(ctx, startX + totalWidth / 2 - Math.min(190, totalWidth * 0.38), panelY + panelH - 42, Math.min(380, totalWidth * 0.76), `KNOWLEDGE ${player.knowledge}  |  SAFE MAX ENERGY: ${safeMax}`, "rgba(255,255,255,0.08)", RTG.COLORS.knowledge);
    drawButton(ctx, state, clickTargets, {
      id: "energy-cancel",
      x: startX + totalWidth - 96,
      y: panelY + panelH - 48,
      w: 92,
      h: 34,
      label: "CANCEL",
      fill: "#2A2A3A",
      textColor: "#CCCCCC",
      action: RTG.game.cancelEnergyPick,
    });
  }

  function formulaPreview(energy) {
    if (energy === 1) return "LOW RISK";
    if (energy === 2) return "STEADY";
    if (energy === 3) return "SOLID PUSH";
    if (energy === 4) return "BIG MOVE";
    return "ALL OUT";
  }

  function rangePreview(energy) {
    const ranges = {
      1: "2-3 SPACES",
      2: "2-4 SPACES",
      3: "3-5 SPACES",
      4: "5-8 SPACES",
      5: "6-9 SPACES",
    };
    return ranges[energy];
  }

  function stressPreview(energy) {
    if (energy === 1) return "-1 STRESS";
    if (energy === 4) return "+1 STRESS";
    if (energy === 5) return "+2 STRESS";
    return "+0 STRESS";
  }

  function drawRollDecision(ctx, state, clickTargets) {
    drawStatsPanel(ctx, state, clickTargets);
    drawTimer(ctx, state);
    drawBoardHeader(ctx, state, clickTargets);
    RTG.dice.drawRollOverlay(ctx, state.turn.roll, RTG.layout);

    if (state.turn.roll.readyToMove) {
      centeredText(ctx, `Moving ${state.turn.roll.movement} spaces...`, ctx.canvas.width / 2, ctx.canvas.height / 2 + 332, 18, "#F0F7FF");
      centeredText(ctx, "Movement starts automatically.", ctx.canvas.width / 2, ctx.canvas.height / 2 + 356, 14, "#C8D7E4");
    }
  }

  function modalRect(ctx) {
    const t = RTG.clamp((performance.now() - (window.RTG.gameStateRef.stateStartTime || performance.now())) / RTG.CONFIG.modalSlideDuration, 0, 1);
    const eased = RTG.easeOut(t);
    const overlayRect = getOverlayRect(ctx);
    const width = Math.min(RTG.CONFIG.modalWidth, overlayRect.w - 20);
    const height = Math.min(RTG.CONFIG.modalHeight, overlayRect.h - 20);
    const x = overlayRect.x + (overlayRect.w - width) / 2;
    const targetY = overlayRect.y + (overlayRect.h - height) / 2;
    const startY = ctx.canvas.height;
    return {
      x,
      y: RTG.lerp(startY, targetY, eased),
      w: width,
      h: height,
    };
  }

  function drawModalShell(ctx, themeColor) {
    const rect = modalRect(ctx);
    ctx.fillStyle = "rgba(5,10,16,0.56)";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = "#0D1117";
    RTG.board.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 20, true, false);
    ctx.strokeStyle = themeColor;
    ctx.lineWidth = 2;
    RTG.board.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 20, false, true);
    return rect;
  }

  function drawSpaceResolve(ctx, state, clickTargets) {
    drawStatsPanel(ctx, state, clickTargets);
    drawBoardHeader(ctx, state, clickTargets);
    const space = state.turn.space;
    const effect = state.turn.spaceEffect || { choices: [] };
    const palette = RTG.SPACE_COLORS[space.type] || RTG.SPACE_COLORS.study;
    const themeColor = palette.border || RTG.COLORS.primary;
    const baseRect = modalRect(ctx);
    const overlayRect = getOverlayRect(ctx);
    const rect = {
      x: baseRect.x,
      y: Math.max(overlayRect.y + 54, baseRect.y - 24),
      w: baseRect.w,
      h: Math.min(baseRect.h + 54, overlayRect.h - 70),
    };
    ctx.fillStyle = "rgba(5,10,16,0.62)";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    drawSectionCard(ctx, rect.x, rect.y, rect.w, rect.h, 22);
    ctx.strokeStyle = themeColor;
    ctx.lineWidth = 4;
    RTG.board.roundRect(ctx, rect.x + 6, rect.y + 6, rect.w - 12, rect.h - 12, 18, false, true);
    centeredText(ctx, "SPACE RESOLVE", rect.x + rect.w / 2, rect.y + 34, 16, themeColor);
    displayText(ctx, space.label.toUpperCase(), rect.x + rect.w / 2, rect.y + 78, 32, RTG.COLORS.text);
    ctx.fillStyle = themeColor + "22";
    ctx.beginPath();
    ctx.arc(rect.x + 82, rect.y + 148, 42, 0, Math.PI * 2);
    ctx.fill();
    RTG.board.drawIcon(ctx, space, rect.x + 82, rect.y + 148, palette.icon);
    ctx.save();
    ctx.fillStyle = "#F8F2DE";
    ctx.font = "900 15px " + RTG.CONFIG.fontFamily;
    ctx.textAlign = "center";
    wrapCenteredBlock(ctx, space.description, rect.x + rect.w / 2 + 88, rect.y + 126, rect.w - 278, 19, 3);
    ctx.restore();
    effect.choices.forEach((choice, index) => {
      const compact = effect.choices.length > 2 || rect.w < 560;
      const gap = 12;
      const sidePadding = rect.w < 560 ? 28 : 46;
      const boxW = compact ? (rect.w - sidePadding * 2 - gap * (effect.choices.length - 1)) / effect.choices.length : (rect.w - sidePadding * 2 - gap) / 2;
      const boxH = compact ? 92 : 88;
      const boxX = rect.x + sidePadding + index * (boxW + gap);
      const boxY = rect.y + rect.h - boxH - 58;
      const hovered = !choice.disabled && state.mouseX >= boxX && state.mouseX <= boxX + boxW && state.mouseY >= boxY && state.mouseY <= boxY + boxH;
      ctx.fillStyle = choice.disabled ? "rgba(255,255,255,0.04)" : hovered ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.08)";
      RTG.board.roundRect(ctx, boxX, boxY, boxW, boxH, 12, true, false);
      ctx.strokeStyle = choice.disabled ? "rgba(255,255,255,0.08)" : hovered ? "#FFFFFF" : themeColor + "AA";
      ctx.lineWidth = hovered ? 2.5 : 1.5;
      RTG.board.roundRect(ctx, boxX, boxY, boxW, boxH, 12, false, true);
      ctx.fillStyle = choice.disabled ? "#7A8896" : "#FFFFFF";
      ctx.font = "900 " + (compact ? 13 : 16) + "px " + RTG.CONFIG.fontFamily;
      ctx.textAlign = compact ? "center" : "left";
      ctx.fillText(choice.label.toUpperCase(), compact ? boxX + boxW / 2 : boxX + 14, boxY + 26);
      ctx.fillStyle = choice.disabled ? "#6F7C88" : "#C7D3DE";
      ctx.font = (compact ? 11 : 13) + "px " + RTG.CONFIG.fontFamily;
      ctx.textAlign = "center";
      wrapCenteredBlock(ctx, choice.text, boxX + boxW / 2, boxY + 52, boxW - 18, 16, compact ? 3 : 2);
      if (choice.disabled && choice.reason) {
        ctx.fillStyle = RTG.COLORS.warn;
        ctx.textAlign = "right";
        ctx.fillText(choice.reason.toUpperCase(), boxX + boxW - 10, boxY + 26);
      }
      if (!choice.disabled) {
        addClickTarget(clickTargets, {
          id: "space-choice-" + index,
          x: boxX,
          y: boxY,
          w: boxW,
          h: boxH,
          action: () => RTG.game.chooseSpaceOption(index),
          primary: index === 0,
        });
      }
    });
  }

  function drawCardDraw(ctx, state, clickTargets) {
    drawStatsPanel(ctx, state, clickTargets);
    drawBoardHeader(ctx, state, clickTargets);
    const drawState = state.turn.cardDraw;
    const handFull = state.players[state.currentPlayerIndex].cards.length >= RTG.CONFIG.maxCards;
    const theme = drawState.card.category === "attack" ? RTG.COLORS.danger : RTG.COLORS.knowledge;
    const rect = drawModalShell(ctx, theme);
    displayText(ctx, handFull ? "HAND FULL!" : "YOU DREW A CARD!", rect.x + rect.w / 2, rect.y + 48, 30, RTG.COLORS.text);
    const progress = RTG.clamp((performance.now() - drawState.startedAt) / RTG.CONFIG.cardFlipDuration, 0, 1);
    const flipScale = progress < 0.5 ? 1 - progress * 2 : (progress - 0.5) * 2;
    const cardW = handFull ? Math.min(128, rect.w * 0.2) : Math.min(160, rect.w * 0.34);
    const cardH = handFull ? Math.min(176, rect.h * 0.5) : Math.min(220, rect.h * 0.62);
    const cardX = rect.x + rect.w / 2 - cardW / 2;
    const cardY = rect.y + 86;
    RTG.cards.drawCard(ctx, drawState.card, cardX, cardY, cardW, cardH, { scaleX: Math.max(0.02, flipScale), highlight: theme });
    if (progress >= 1) {
      if (state.players[state.currentPlayerIndex].cards.length < RTG.CONFIG.maxCards) {
        drawButton(ctx, state, clickTargets, {
          id: "card-add",
          x: rect.x + rect.w / 2 - 120,
          y: rect.y + rect.h - 64,
          w: 240,
          h: 46,
          label: "ADD TO HAND",
          fill: drawState.card.category === "attack" ? RTG.COLORS.danger : RTG.COLORS.success,
          textColor: "#FFFFFF",
          action: RTG.game.finishCardDraw,
          primary: true,
        });
      } else {
        const player = state.players[state.currentPlayerIndex];
        const allCards = player.cards.concat(drawState.card);
        centeredText(ctx, "Choose one card to discard.", rect.x + rect.w / 2, rect.y + 82, 14, "#D7E4EF");
        const gap = Math.max(6, Math.min(10, rect.w * 0.015));
        const discardCardW = Math.min(126, (rect.w - 42 - gap * (allCards.length - 1)) / allCards.length);
        const discardCardH = discardCardW * 1.38;
        const discardStartX = rect.x + (rect.w - (discardCardW * allCards.length + gap * (allCards.length - 1))) / 2;
        allCards.forEach((card, index) => {
          const x = discardStartX + index * (discardCardW + gap);
          const y = rect.y + 108;
          RTG.cards.drawCard(ctx, card, x, y, discardCardW, discardCardH, {
            highlight: index === state.turn.discardChoiceIndex ? RTG.COLORS.danger : "#314055",
            selected: index === state.turn.discardChoiceIndex,
          });
          addClickTarget(clickTargets, {
            id: "discard-card-" + index,
            x,
            y,
            w: discardCardW,
            h: discardCardH,
            action: () => RTG.game.setDiscardChoice(index),
          });
        });
        drawButton(ctx, state, clickTargets, {
          id: "confirm-discard",
          x: rect.x + rect.w / 2 - 120,
          y: rect.y + rect.h - 54,
          w: 240,
          h: 38,
          label: "DISCARD SELECTED",
          fill: RTG.COLORS.danger,
          textColor: "#FFFFFF",
          disabled: state.turn.discardChoiceIndex == null,
          action: RTG.game.finishCardDraw,
          primary: true,
        });
      }
    }
  }

  function drawCardPlay(ctx, state, clickTargets) {
    drawStatsPanel(ctx, state, clickTargets);
    drawTimer(ctx, state);
    const rect = drawModalShell(ctx, "#FF7A7A");
    const player = state.players[state.currentPlayerIndex];
    centeredText(ctx, "PLAY A CARD", rect.x + rect.w / 2, rect.y + 42, 28, RTG.COLORS.text);

    const cardGap = Math.max(12, Math.min(18, rect.w * 0.025));
    const cardW = Math.min(160, Math.floor((rect.w - 72 - cardGap * Math.max(0, player.cards.length - 1)) / Math.max(1, player.cards.length)));
    const cardH = Math.min(220, rect.h < 420 ? 180 : 220);
    const cardsTotalW = cardW * player.cards.length + cardGap * Math.max(0, player.cards.length - 1);
    const cardStartX = rect.x + (rect.w - cardsTotalW) / 2;
    player.cards.forEach((card, index) => {
      const x = cardStartX + index * (cardW + cardGap);
      const y = rect.y + 86;
      RTG.cards.drawCard(ctx, card, x, y, cardW, cardH, {
        highlight: state.turn.selectedCardIndex === index ? player.color : "#314055",
        selected: state.turn.selectedCardIndex === index,
      });
      addClickTarget(clickTargets, {
        id: `play-card-${index}`,
        x,
        y,
        w: cardW,
        h: cardH,
        action: () => RTG.game.selectCardToPlay(index),
      });
    });

    const selectedCard = player.cards[state.turn.selectedCardIndex];
    if (selectedCard) {
      drawSectionCard(ctx, rect.x + 34, rect.y + 320, rect.w - 68, 74, 18);
      centeredText(ctx, selectedCard.title.toUpperCase(), rect.x + rect.w / 2, rect.y + 346, 18, "#F4F8FB");
      centeredText(ctx, selectedCard.text, rect.x + rect.w / 2, rect.y + 374, 15, "#C9D8E5");
      centeredText(
        ctx,
        selectedCard.category === "attack" ? "Choose a target" : "Choose how to resolve it",
        rect.x + rect.w / 2,
        rect.y + 402,
        14,
        "#9DB2C4"
      );

      if (selectedCard.category === "attack") {
        const targets = state.players.filter((entry) => entry.id !== player.id);
        const targetGap = 12;
        const targetW = Math.min(156, Math.floor((rect.w - 60 - targetGap * Math.max(0, targets.length - 1)) / Math.max(1, targets.length)));
        const targetStartX = rect.x + (rect.w - (targetW * targets.length + targetGap * Math.max(0, targets.length - 1))) / 2;
        targets.forEach((targetPlayer, index) => {
            drawButton(ctx, state, clickTargets, {
              id: `target-player-${targetPlayer.id}`,
              x: targetStartX + index * (targetW + targetGap),
              y: rect.y + rect.h - 56,
              w: targetW,
              h: 46,
              label: targetPlayer.username,
              fill: targetPlayer.color,
              textColor: "#FFFFFF",
              disabled: player.social < selectedCard.cost,
              action: () => RTG.game.playSelectedCard(targetPlayer.id),
              primary: index === 0,
            });
          });
      } else if (selectedCard.effect === "self_knowledge_or_token") {
        drawButton(ctx, state, clickTargets, {
          id: "choice-knowledge",
          x: rect.x + Math.max(34, rect.w * 0.12),
          y: rect.y + rect.h - 56,
          w: Math.min(180, rect.w * 0.32),
          h: 46,
          label: "+1 Knowledge",
          fill: RTG.COLORS.primary,
          textColor: "#FFFFFF",
          action: () => RTG.game.playSelectedCard(player.id, "+1 Knowledge"),
          primary: true,
        });
        drawButton(ctx, state, clickTargets, {
          id: "choice-token",
          x: rect.x + rect.w - Math.max(34, rect.w * 0.12) - Math.min(180, rect.w * 0.32),
          y: rect.y + rect.h - 56,
          w: Math.min(180, rect.w * 0.32),
          h: 46,
          label: "+1 Token",
          fill: RTG.COLORS.warn,
          textColor: "#201700",
          action: () => RTG.game.playSelectedCard(player.id, "+1 Token"),
        });
      } else {
        drawButton(ctx, state, clickTargets, {
          id: "confirm-buff",
          x: rect.x + rect.w / 2 - 110,
          y: rect.y + rect.h - 56,
          w: 220,
          h: 46,
          label: "PLAY CARD",
          fill: RTG.COLORS.success,
          textColor: "#FFFFFF",
          action: () => RTG.game.playSelectedCard(player.id),
          primary: true,
        });
      }
    }

    drawButton(ctx, state, clickTargets, {
      id: "cancel-card-play",
      x: rect.x + rect.w - 142,
      y: rect.y + 18,
      w: 110,
      h: 34,
      label: "BACK",
      fill: "#2A2A3A",
      textColor: "#CCCCCC",
      action: RTG.game.cancelCardPlay,
    });
  }

  function drawFinals(ctx, state, clickTargets) {
    drawStatsPanel(ctx, state, clickTargets);
    drawBoardHeader(ctx, state, clickTargets);
    const player = state.players[state.currentPlayerIndex];
    const finals = state.turn.finals;
    const finalsStress = state.turn.stressSnapshot == null ? player.stress : state.turn.stressSnapshot;
    const rect = drawModalShell(ctx, RTG.COLORS.warn);
    displayText(ctx, "FINALS TIME!", rect.x + rect.w / 2, rect.y + 48, 34, RTG.COLORS.tokens);
    centeredText(ctx, finals.space.label + " - " + RTG.YEAR_LABELS[finals.space.year].toUpperCase(), rect.x + rect.w / 2, rect.y + 76, 15, "#FFE9A8");
    const modX = rect.x + rect.w - 226;
    drawSectionCard(ctx, modX, rect.y + 112, 178, 150, 14);
    centeredText(ctx, "FINAL MODIFIERS", modX + 89, rect.y + 140, 13, RTG.COLORS.tokens);
    centeredText(ctx, "+" + RTG.rules.knowledgeBonus(player.knowledge) + " KNOWLEDGE", modX + 89, rect.y + 174, 15, RTG.COLORS.knowledge);
    centeredText(ctx, "-" + RTG.rules.finalsStressPenalty(finalsStress) + " STRESS", modX + 89, rect.y + 208, 15, RTG.COLORS.stress);
    const net = RTG.rules.knowledgeBonus(player.knowledge) - RTG.rules.finalsStressPenalty(finalsStress);
    centeredText(ctx, "NET " + (net >= 0 ? "+" : "") + net, modX + 89, rect.y + 246, 20, RTG.COLORS.text);
    const dieX = rect.x + 180;
    const dieY = rect.y + 194;
    if (!finals.rolled) {
      RTG.dice.drawDie(ctx, dieX, dieY, 112, 1 + (Math.floor(Date.now() / 110) % 6), Math.sin(Date.now() * 0.02) * 0.18, 1);
      centeredText(ctx, "Roll to see if the work pays off.", rect.x + 180, rect.y + 286, 15, "#FFE9A8");
      drawButton(ctx, state, clickTargets, {
        id: "roll-finals",
        x: rect.x + rect.w / 2 - 130,
        y: rect.y + rect.h - 68,
        w: 260,
        h: 48,
        label: "ROLL FINALS DIE",
        fill: RTG.COLORS.warn,
        textColor: "#251900",
        action: RTG.game.rollFinals,
        primary: true,
      });
      return;
    }
    const progress = RTG.clamp((performance.now() - finals.rollStartedAt) / RTG.CONFIG.finalsRollDuration, 0, 1);
    const value = progress < 1 ? 1 + (Math.floor(Date.now() / 90) % 6) : finals.rawRoll;
    RTG.dice.drawDie(ctx, dieX, dieY, 112, value, progress < 1 ? Math.sin(Date.now() * 0.02) * 0.12 : 0, 1);
    if (progress < 1) return;
    const resultColor = finals.outcome.result === "FAIL" ? RTG.COLORS.stress : finals.outcome.result === "PASS" ? RTG.COLORS.knowledge : RTG.COLORS.warn;
    centeredText(ctx, "ROLL " + finals.rawRoll + " -> TOTAL " + finals.outcome.modified, rect.x + rect.w / 2, rect.y + 294, 17, "#D6E3EE");
    displayText(ctx, finals.outcome.result, rect.x + rect.w / 2, rect.y + 334, 30, resultColor);
    if (finals.outcome.result === "FAIL" || finals.outcome.result === "PASS") {
      drawButton(ctx, state, clickTargets, {
        id: "finals-confirm",
        x: rect.x + rect.w / 2 - 110,
        y: rect.y + rect.h - 54,
        w: 220,
        h: 40,
        label: finals.outcome.result === "FAIL" ? "TAKE THE HIT" : "CONTINUE",
        fill: finals.outcome.result === "FAIL" ? RTG.COLORS.danger : RTG.COLORS.primary,
        textColor: "#FFFFFF",
        action: RTG.game.finishFinals,
        primary: true,
      });
      return;
    }
    const choices = finals.outcome.effect.choice;
    const buttonWidth = 180;
    const totalWidth = choices.length * buttonWidth + (choices.length - 1) * 16;
    const startX = rect.x + (rect.w - totalWidth) / 2;
    choices.forEach((choice, index) => {
      drawButton(ctx, state, clickTargets, {
        id: "final-choice-" + index,
        x: startX + index * (buttonWidth + 16),
        y: rect.y + rect.h - 54,
        w: buttonWidth,
        h: 40,
        label: choice.toUpperCase(),
        fill: index === 0 ? RTG.COLORS.warn : RTG.COLORS.success,
        textColor: index === 0 ? "#251900" : "#FFFFFF",
        action: () => RTG.game.finishFinals(choice),
        primary: index === 0,
      });
    });
  }

  function drawBoardHeader(ctx, state, clickTargets) {
    if (!RTG.layout || !RTG.layout.boardRect || !state.players.length) return;
    const rect = RTG.layout.boardRect;
    const player = state.players[state.currentPlayerIndex];
    const plaqueW = Math.min(220, rect.w * 0.36);
    const plaqueH = 36;
    const x = rect.x + rect.w / 2 - plaqueW / 2;
    const y = rect.y + 6;
    ctx.save();
    ctx.fillStyle = "#0D0B16";
    RTG.board.roundRect(ctx, x + 4, y + 4, plaqueW, plaqueH, 8, true, false);
    ctx.fillStyle = "#20182B";
    RTG.board.roundRect(ctx, x, y, plaqueW, plaqueH, 8, true, false);
    ctx.strokeStyle = "#4B3B5C";
    ctx.lineWidth = 2;
    RTG.board.roundRect(ctx, x, y, plaqueW, plaqueH, 8, false, true);
    centeredText(ctx, `* TURN ${state.turnCount || 1} OF 20 *`, x + plaqueW / 2, y + 24, 16, RTG.COLORS.tokens);
    const helpLabel = state.tutorialOpen ? "CLOSE HELP" : "HELP";
    const helpW = 112;
    const helpX = rect.x + rect.w - helpW - 12;
    const timerEnabled = state.timerEnabled && state.timerStarted;
    const timerW = 124;
    const timerX = helpX - timerW - 10;
    const nameMaxWidth = Math.max(96, timerEnabled ? timerX - rect.x - 26 : helpX - rect.x - 26);
    drawButton(ctx, state, clickTargets, {
      id: "header-help",
      x: helpX,
      y: y + 2,
      w: helpW,
      h: 28,
      label: helpLabel,
      fill: "#233246",
      textColor: "#E7EEF5",
      action: RTG.game.toggleTutorial,
    });
    const total = Math.max(0, Math.ceil(state.timerRemainingMs / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = String(total % 60).padStart(2, "0");
    if (timerEnabled) {
      drawInfoChip(ctx, timerX, y + 1, timerW, `${minutes}:${seconds}`, "rgba(255,255,255,0.08)", "#F5F8FB");
    }
    ctx.fillStyle = player.color;
    ctx.font = `900 ${fitText(ctx, player.username.toUpperCase(), nameMaxWidth, 12, 9, "900", RTG.CONFIG.fontFamily)}px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "left";
    ctx.fillText(player.username.toUpperCase(), rect.x + 14, y + 22);
    ctx.restore();
  }

  function turnActionButtons(state, player) {
    return [
      { id: "action-end-turn", label: "END TURN", fill: RTG.COLORS.primary, action: RTG.game.finalizeTurn },
      { id: "action-play-card", label: "PLAY CARD", fill: "#7A31C9", action: RTG.game.openCardPlay, disabled: player.cards.length === 0 || player.playedCardThisTurn },
      { id: "action-buy-support", label: "BUY CARD", fill: RTG.COLORS.knowledge, action: RTG.game.buySupportCard, disabled: player.knowledge < 2 || state.turn.supportPurchaseUsed },
      { id: "action-use-social", label: "USE SOCIAL", fill: RTG.COLORS.success, action: RTG.game.useSocialRelief, disabled: player.social <= 0 || player.usedSocialRelief || player.stress <= 0 },
      { id: "action-token-boost", label: "SAVE A BOOST", fill: RTG.COLORS.warn, action: RTG.game.spendTokenForMomentum, disabled: player.opportunityTokens <= 0 || player.spentTokenThisTurn },
    ];
  }

  function drawTurnActions(ctx, state, clickTargets) {
    drawStatsPanel(ctx, state, clickTargets);
    drawTimer(ctx, state);
    drawBoardHeader(ctx, state, clickTargets);
    const player = state.players[state.currentPlayerIndex];
    const overlayRect = getOverlayRect(ctx);
    const rect = {
      x: overlayRect.x + (overlayRect.w - Math.min(620, overlayRect.w - 24)) / 2,
      y: overlayRect.y + (overlayRect.h - Math.min(470, overlayRect.h - 18)) / 2,
      w: Math.min(620, overlayRect.w - 24),
      h: Math.min(470, overlayRect.h - 18),
    };
    drawSectionCard(ctx, rect.x, rect.y, rect.w, rect.h, 30);
    displayText(ctx, "POST-MOVE ACTIONS", rect.x + rect.w / 2, rect.y + 44, 26, RTG.COLORS.text);
    centeredText(ctx, state.turn.summaryTitle || "Turn summary", rect.x + rect.w / 2, rect.y + 82, 18, player.colorLight);
    ctx.fillStyle = "#D9E4ED";
    ctx.font = `15px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "center";
    wrapCenteredBlock(ctx, state.turn.summaryBody || "Choose one more move, or wrap up the turn.", rect.x + rect.w / 2, rect.y + 108, rect.w - 80, 18, 2);

    const snapshots = [
      {
        label: "Stress",
        value: `Next turn: ${player.stress}/5 stress, -${RTG.rules.stressPenalty(player.stress)} move`,
        color: RTG.COLORS.stress,
      },
      {
        label: "Knowledge",
        value: `Safe max next turn: ${RTG.rules.safeMaxEnergy(player.knowledge)}`,
        color: RTG.COLORS.knowledge,
      },
      {
        label: "Tempo",
        value: `${player.opportunityTokens} token${player.opportunityTokens === 1 ? "" : "s"} for shortcuts or +2 next turn`,
        color: RTG.COLORS.tokens,
      },
    ];
    snapshots.forEach((snapshot, index) => {
      const gap = 14;
      const boxW = (rect.w - 84 - gap * (snapshots.length - 1)) / snapshots.length;
      const boxX = rect.x + 42 + index * (boxW + gap);
      drawSectionCard(ctx, boxX, rect.y + 152, boxW, 112, 18);
      centeredText(ctx, snapshot.label.toUpperCase(), boxX + boxW / 2, rect.y + 182, 12, snapshot.color);
      ctx.fillStyle = "#F2F7FB";
      ctx.font = `bold 13px ${RTG.CONFIG.fontFamily}`;
      ctx.textAlign = "center";
      wrapCenteredBlock(ctx, snapshot.value, boxX + boxW / 2, rect.y + 214, boxW - 24, 17, 3);
    });

    drawSectionCard(ctx, rect.x + 42, rect.y + 282, rect.w - 84, 70, 18);
    ctx.fillStyle = "#DCE8F3";
    ctx.font = `bold 14px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "center";
    wrapCenteredBlock(ctx, "Use a card, buy help, calm down, or spend 1 token now to get +2 movement on your next turn.", rect.x + rect.w / 2, rect.y + 308, rect.w - 116, 17, 2);
    centeredText(ctx, "If you do not need any of that, end the turn.", rect.x + rect.w / 2, rect.y + 340, 13, "#AFC3D4");
    const buttons = turnActionButtons(state, player);
    const gap = 12;
    const topButtonW = (rect.w - 84 - gap * 2) / 3;
    const bottomButtonW = (rect.w - 84 - gap) / 2;
    buttons.forEach((button, index) => {
      const topRow = index < 3;
      const buttonW = topRow ? topButtonW : bottomButtonW;
      const rowX = topRow ? rect.x + 42 + index * (topButtonW + gap) : rect.x + 42 + (index - 3) * (bottomButtonW + gap);
      const rowY = topRow ? rect.y + 368 : rect.y + 416;
      drawButton(ctx, state, clickTargets, {
        ...button,
        x: rowX,
        y: rowY,
        w: buttonW,
        h: 38,
        textColor: button.fill === RTG.COLORS.warn || button.fill === RTG.COLORS.success ? "#04120A" : "#FFFFFF",
        primary: index === 0,
      });
    });
  }

  function drawTurnStartOverlay(ctx, state, clickTargets) {
    const player = state.players[state.currentPlayerIndex];
    const overlayRect = getOverlayRect(ctx);
    const highStress = player.stress >= 5;
    const hasCards = player.cards.length > 0 && !player.playedCardThisTurn;
    const panelW = Math.min(420, overlayRect.w - 42);
    const buttonH = 58;
    const buttonCount = hasCards ? 4 : 3;
    const panelH = 74 + buttonCount * 68 + (highStress ? 42 : 0);
    const x = overlayRect.x + (overlayRect.w - panelW) / 2;
    const y = overlayRect.y + (overlayRect.h - panelH) / 2;
    const theme = highStress ? RTG.COLORS.stress : player.color;
    drawSectionCard(ctx, x, y, panelW, panelH, 22);
    ctx.strokeStyle = theme;
    ctx.lineWidth = 3;
    RTG.board.roundRect(ctx, x + 6, y + 6, panelW - 12, panelH - 12, 18, false, true);
    centeredText(ctx, highStress ? "HIGH STRESS!" : "YOUR TURN, " + player.username.toUpperCase() + "!", x + panelW / 2, y + 34, 18, highStress ? RTG.COLORS.stress : RTG.COLORS.tokens);
    if (highStress) centeredText(ctx, "STRESS 5: ROLL 1 DIE ONLY", x + panelW / 2, y + 62, 14, "#FFD1D7");
    const buttons = [
      { id: "turn-choose-energy", label: "CHOOSE ENERGY", sub: "ROLL THE DIE TO MOVE", fill: RTG.COLORS.danger, textColor: "#FFFFFF", action: RTG.game.chooseEnergyScreen, primary: true },
    ];
    if (hasCards) buttons.push({ id: "turn-play-card", label: "PLAY CARD", sub: "USE A CARD FROM HAND", fill: "#7A31C9", textColor: "#FFFFFF", action: RTG.game.openCardPlay });
    buttons.push(
      { id: "turn-skip", label: "SKIP TURN", sub: "PASS AND SAVE ENERGY", fill: RTG.COLORS.warn, textColor: "#2A1700", action: RTG.game.skipTurn },
      { id: "turn-use-social", label: "USE SOCIAL", sub: "REDUCE STRESS", fill: RTG.COLORS.success, textColor: "#03180C", disabled: player.social <= 0 || player.usedSocialRelief || player.stress <= 0, action: RTG.game.useSocialRelief }
    );
    const startY = y + 72 + (highStress ? 24 : 0);
    buttons.forEach((button, index) => {
      drawButton(ctx, state, clickTargets, {
        id: button.id,
        x: x + 42,
        y: startY + index * 68,
        w: panelW - 84,
        h: buttonH,
        label: button.label,
        fill: button.fill,
        textColor: button.textColor,
        disabled: button.disabled,
        action: button.action,
        primary: button.primary,
      });
      centeredText(ctx, button.sub, x + panelW / 2, startY + index * 68 + 43, 11, button.textColor === "#03180C" || button.textColor === "#2A1700" ? "rgba(0,0,0,0.72)" : "rgba(255,255,255,0.8)");
    });
  }

  function drawTutorialOverlay(ctx, state, clickTargets) {
    const pages = [
      {
        title: "Goal",
        body: "Reach Graduation before everyone else. The path runs from Freshman Year to Senior Year. Corner spaces are finals checks, and if the timer runs out, the player furthest along the path wins.",
      },
      {
        title: "What You See",
        body: "Left panel: your current Stress, Knowledge, Social, Tokens, and Cards. Center board: the path to Graduation. Top right: turn order. Top bar: current turn and Help. Big pop-up in the middle: the choice you need to make right now.",
      },
      {
        title: "Your Turn",
        body: "Each turn follows the same order: 1) choose Energy, 2) roll and move, 3) resolve the space you landed on, 4) take any extra actions if you want, 5) end your turn. If Stress is 5, you only roll 1 die instead of 2.",
      },
      {
        title: "Stats And Resources",
        body: "Stress is danger: high stress slows movement and hurts finals. Knowledge makes bigger energy choices safer and helps in finals. Social pays for stress relief and attack cards. Tokens are speed currency for shortcuts or a saved +2 boost next turn. Cards give one-time special effects.",
      },
      {
        title: "Spaces",
        body: "Study spaces usually build Knowledge. Social spaces help with Stress or Social. Opportunity spaces give Tokens or Cards. Setback spaces force a tradeoff. Milestone spaces give a small reward. Shortcut spaces let you spend a Token to leap forward. Corner spaces trigger Finals.",
      },
      {
        title: "Energy",
        body: "Energy is how hard you push this turn. Low energy is safer and can even lower Stress. High energy moves farther, but it can raise Stress. A good default for new players is Energy 2 or 3 unless you really need a big move.",
      },
      {
        title: "Tokens And Cards",
        body: "Spend Tokens on shortcut spaces to jump ahead, or use SAVE A BOOST after moving to get +2 movement next turn. Cards are one-time abilities. Some help you, some hurt opponents. Buy a support card by spending 2 Knowledge in the post-move actions screen.",
      },
      {
        title: "Finals",
        body: "At each corner, you roll a finals die. Knowledge helps the roll. Stress hurts it. If the modified total is too low, you fail finals, move back 2 spaces, gain 2 Stress, and lose 1 Knowledge.",
      },
    ];
    const page = pages[state.tutorialPage] || pages[0];
    const rect = drawModalShell(ctx, RTG.COLORS.primary);
    displayText(ctx, page.title.toUpperCase(), rect.x + rect.w / 2, rect.y + 50, 24, RTG.COLORS.text);
    ctx.fillStyle = "#D7E4EF";
    ctx.font = `14px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "center";
    wrapCenteredBlock(ctx, page.body, rect.x + rect.w / 2, rect.y + 108, rect.w - 86, 23, 8);
    centeredText(ctx, `${state.tutorialPage + 1} / ${pages.length}`, rect.x + rect.w / 2, rect.y + rect.h - 92, 14, "#93A8BD");
    addClickTarget(clickTargets, {
      id: "tutorial-backdrop",
      x: 0,
      y: 0,
      w: ctx.canvas.width,
      h: ctx.canvas.height,
      action: RTG.game.toggleTutorial,
    });

    if (state.tutorialPage > 0) {
      drawButton(ctx, state, clickTargets, {
        id: "tutorial-prev",
        x: rect.x + 28,
        y: rect.y + rect.h - 70,
        w: 118,
        h: 42,
        label: "BACK",
        fill: "#253449",
        textColor: "#E5EEF6",
        action: RTG.game.previousTutorialPage,
      });
    }
    drawButton(ctx, state, clickTargets, {
      id: "tutorial-close",
      x: rect.x + rect.w / 2 - 80,
      y: rect.y + rect.h - 70,
      w: 160,
      h: 42,
      label: "CLOSE",
      fill: "#253449",
      textColor: "#E5EEF6",
      action: RTG.game.toggleTutorial,
    });
    if (state.tutorialPage < pages.length - 1) {
      drawButton(ctx, state, clickTargets, {
        id: "tutorial-next",
        x: rect.x + rect.w - 146,
        y: rect.y + rect.h - 70,
        w: 118,
        h: 42,
        label: "NEXT",
        fill: RTG.COLORS.primary,
        textColor: "#FFFFFF",
        action: RTG.game.nextTutorialPage,
        primary: true,
      });
    }
  }

  function drawYearTransition(ctx, state) {
    const transition = state.turn.yearTransition;
    if (!transition) return;
    const t = RTG.clamp((performance.now() - transition.startedAt) / 1100, 0, 1);
    const eased = RTG.easeOut(t);
    const color = RTG.COLORS[transition.to] || RTG.COLORS.primary;
    const panelW = 540;
    const panelH = 240;
    const panelX = ctx.canvas.width / 2 - panelW / 2;
    const panelY = ctx.canvas.height / 2 - panelH / 2 - (1 - eased) * 40;
    ctx.save();
    ctx.fillStyle = `rgba(5,10,16,${0.32 + eased * 0.24})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    drawSectionCard(ctx, panelX, panelY, panelW, panelH, 30);
    ctx.fillStyle = `${color}22`;
    RTG.board.roundRect(ctx, panelX + 26, panelY + 24, panelW - 52, 78, 24, true, false);
    centeredText(ctx, "NEW YEAR UNLOCKED", ctx.canvas.width / 2, panelY + 62, 16, "#E3EEF7");
    displayText(ctx, RTG.YEAR_LABELS[transition.to].toUpperCase(), ctx.canvas.width / 2, panelY + 116, 34, color);
    centeredText(ctx, "Big checkpoint. Bigger stakes. Keep the momentum alive.", ctx.canvas.width / 2, panelY + 164, 18, "#F4F8FB");
    centeredText(ctx, "Resolving your landing...", ctx.canvas.width / 2, panelY + 198, 14, "#B7C9D8");
    ctx.restore();
  }

  function drawGameOver(ctx, state, clickTargets) {
    ctx.save();
    ctx.fillStyle = "rgba(5,8,16,0.94)";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const rankings = state.rankings || [];
    const winner = rankings[0];
    centeredText(ctx, "GAME OVER", ctx.canvas.width / 2, 58, 26, state.timeUp ? RTG.COLORS.knowledge : RTG.COLORS.tokens);
    strokeText(ctx, state.timeUp ? "TIME'S UP!" : "GRADUATION ACHIEVED!", ctx.canvas.width / 2, 122, state.timeUp ? 58 : 52, state.timeUp ? "#59B7FF" : RTG.COLORS.tokens, RTG.COLORS.ink);
    if (winner) drawStudentPortrait(ctx, winner, ctx.canvas.width / 2 - 72, 150, 144, 160);
    const tableW = Math.min(680, ctx.canvas.width - 80);
    const tableX = ctx.canvas.width / 2 - tableW / 2;
    const tableY = Math.min(ctx.canvas.height / 2 + 94, ctx.canvas.height - 250);
    drawSectionCard(ctx, tableX, tableY, tableW, 154, 18);
    ["POS", "PLAYER", "POINTS", "KNOW", "STRESS", "SOCIAL", "TOKENS"].forEach((label, index) => {
      const cols = [34, 128, 250, 350, 452, 552, 638];
      centeredText(ctx, label, tableX + cols[index] * (tableW / 680), tableY + 30, 13, "#9EB0C1");
    });
    rankings.forEach((player, index) => {
      const y = tableY + 56 + index * 26;
      ctx.fillStyle = player.color + "22";
      RTG.board.roundRect(ctx, tableX + 14, y - 18, tableW - 28, 24, 6, true, false);
      centeredText(ctx, String(index + 1), tableX + 34 * (tableW / 680), y, 17, player.color);
      centeredText(ctx, player.username.toUpperCase(), tableX + 128 * (tableW / 680), y, 15, player.color);
      centeredText(ctx, String(player.position), tableX + 250 * (tableW / 680), y, 18, RTG.COLORS.tokens);
      centeredText(ctx, String(player.knowledge), tableX + 350 * (tableW / 680), y, 15, RTG.COLORS.knowledge);
      centeredText(ctx, String(player.stress), tableX + 452 * (tableW / 680), y, 15, RTG.COLORS.stress);
      centeredText(ctx, String(player.social), tableX + 552 * (tableW / 680), y, 15, RTG.COLORS.social);
      centeredText(ctx, player.opportunityTokens + "/" + RTG.CONFIG.maxTokens, tableX + 638 * (tableW / 680), y, 15, RTG.COLORS.tokens);
    });
    drawButton(ctx, state, clickTargets, {
      id: "play-again",
      x: ctx.canvas.width / 2 - 120,
      y: ctx.canvas.height - 64,
      w: 240,
      h: 44,
      label: "PLAY AGAIN",
      fill: RTG.COLORS.primary,
      textColor: "#FFFFFF",
      action: () => window.location.reload(),
      primary: true,
    });
    ctx.restore();
  }

  function drawTransition(ctx, state) {
    if (!state.transition) return;
    const elapsed = performance.now() - state.transition.startedAt;
    if (elapsed > RTG.CONFIG.transitionDuration) return;
    const t = RTG.clamp(elapsed / RTG.CONFIG.transitionDuration, 0, 1);
    const alpha = Math.sin(t * Math.PI) * 0.4;
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${alpha * 0.34})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }

  function draw(ctx, state, mouseX, mouseY, clickTargets) {
    clickTargets.length = 0;
    state.mouseX = mouseX;
    state.mouseY = mouseY;

    if (["TURN_START", "TOKEN_MOVE"].includes(state.gameState)) {
      drawStatsPanel(ctx, state, clickTargets);
      drawTimer(ctx, state);
      drawBoardHeader(ctx, state, clickTargets);
    }

    if (state.gameState === "TITLE") drawTitle(ctx, state, clickTargets);
    if (state.gameState === "SETUP_COUNT") drawSetupCount(ctx, state, clickTargets);
    if (state.gameState === "SETUP_NAMES") drawSetupNames(ctx, state, clickTargets);
    if (state.gameState === "PASS_TO_START") drawPassScreen(ctx, state, clickTargets, "TURN_START");
    if (state.gameState === "PASS_DEVICE") drawPassScreen(ctx, state, clickTargets, "PASS_DEVICE");
    if (state.gameState === "TURN_START") drawTurnStartOverlay(ctx, state, clickTargets);
    if (state.gameState === "ENERGY_PICK") drawEnergyPick(ctx, state, clickTargets);
    if (state.gameState === "DICE_ROLL" && state.turn.roll) drawRollDecision(ctx, state, clickTargets);
    if (state.gameState === "YEAR_TRANSITION" && state.turn.yearTransition) drawYearTransition(ctx, state);
    if (state.gameState === "SPACE_RESOLVE" && state.turn.space) drawSpaceResolve(ctx, state, clickTargets);
    if (state.gameState === "CARD_DRAW" && state.turn.cardDraw) drawCardDraw(ctx, state, clickTargets);
    if (state.gameState === "CARD_PLAY") drawCardPlay(ctx, state, clickTargets);
    if (state.gameState === "FINALS_ROLL" && state.turn.finals) drawFinals(ctx, state, clickTargets);
    if (state.gameState === "TURN_ACTIONS") drawTurnActions(ctx, state, clickTargets);
    if (state.gameState === "GAME_OVER") drawGameOver(ctx, state, clickTargets);
    if (state.tutorialOpen && state.gameState !== "TITLE" && state.gameState !== "GAME_OVER") {
      clickTargets.length = 0;
      drawTutorialOverlay(ctx, state, clickTargets);
    }

    drawTransition(ctx, state);
  }

  RTG.ui = {
    draw,
    tutorialPageCount() {
      return 8;
    },
  };
})();
