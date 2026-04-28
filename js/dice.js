(function () {
  const RTG = window.RTG;

  function pipPositions(value) {
    const map = {
      1: [[0, 0]],
      2: [[-0.24, -0.24], [0.24, 0.24]],
      3: [[-0.24, -0.24], [0, 0], [0.24, 0.24]],
      4: [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]],
      5: [[-0.24, -0.24], [0.24, -0.24], [0, 0], [-0.24, 0.24], [0.24, 0.24]],
      6: [[-0.24, -0.28], [0.24, -0.28], [-0.24, 0], [0.24, 0], [-0.24, 0.28], [0.24, 0.28]],
    };
    return map[value] || map[1];
  }

  function drawDie(ctx, x, y, size, value, rotation, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation || 0);
    ctx.scale(scale || 1, scale || 1);
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#333333";
    ctx.lineWidth = 3;
    RTG.board.roundRect(ctx, -size / 2, -size / 2, size, size, 12, true, true);
    ctx.fillStyle = "#1A1A2E";
    pipPositions(value).forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px * size, py * size, 8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawRollOverlay(ctx, rollState, layout) {
    const now = performance.now();
    const elapsed = now - rollState.startedAt;
    const totalDuration = RTG.CONFIG.diceRollDuration + RTG.CONFIG.diceSettleDuration + RTG.CONFIG.diceResultDuration;
    const isOneDie = rollState.oneDie;
    const centerX = layout.boardRect.x + layout.boardRect.w / 2;
    const centerY = ctx.canvas.height / 2 - 20;
    const panelW = Math.min(640, layout.overlayRect ? layout.overlayRect.w - 20 : 640);
    const panelH = rollState.oneDie ? 430 : 390;
    const panelX = centerX - panelW / 2;
    const panelY = centerY - 170;
    const theme = rollState.oneDie ? RTG.COLORS.stress : RTG.COLORS.primary;
    const rollDuration = RTG.CONFIG.diceRollDuration;
    const settleDuration = RTG.CONFIG.diceSettleDuration;
    const settling = elapsed > rollDuration;
    const resultPhase = elapsed > rollDuration + settleDuration;
    const settleT = RTG.clamp((elapsed - rollDuration) / settleDuration, 0, 1);
    const resultT = RTG.clamp((elapsed - rollDuration - settleDuration) / RTG.CONFIG.diceResultDuration, 0, 1);
    const current1 = settling ? rollState.final1 : 1 + (Math.floor(elapsed / 80) % 6);
    const current2 = settling ? rollState.final2 : 1 + (Math.floor(elapsed / 60 + 2) % 6);
    const rotation = settling ? (1 - RTG.easeOut(settleT)) * 0.22 : Math.sin(elapsed * 0.02) * 0.26;
    const scale = resultPhase ? 1 + RTG.easeOut(resultT) * 0.166 : 1;
    const size = resultPhase ? 120 + RTG.easeOut(resultT) * 20 : 120;

    ctx.save();
    ctx.fillStyle = "rgba(6,11,18,0.62)";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = RTG.COLORS.ink;
    RTG.board.roundRect(ctx, panelX + 6, panelY + 7, panelW, panelH, 20, true, false);
    const gradient = ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelH);
    gradient.addColorStop(0, rollState.oneDie ? "#2E0712" : "#071633");
    gradient.addColorStop(1, "#050711");
    ctx.fillStyle = gradient;
    RTG.board.roundRect(ctx, panelX, panelY, panelW, panelH, 20, true, false);
    ctx.strokeStyle = theme;
    ctx.lineWidth = 4;
    RTG.board.roundRect(ctx, panelX, panelY, panelW, panelH, 20, false, true);
    ctx.textAlign = "center";
    ctx.fillStyle = RTG.COLORS.text;
    ctx.font = "900 42px " + RTG.CONFIG.displayFontFamily;
    ctx.fillText(rollState.oneDie ? "STRESS 5!" : "DICE ROLL!", centerX, panelY + 58);
    ctx.fillStyle = rollState.oneDie ? "#FFD1D7" : "#8BD7FF";
    ctx.font = "bold 18px " + RTG.CONFIG.fontFamily;
    ctx.fillText(rollState.oneDie ? "ROLL 1 DIE ONLY" : "ROLL BOTH DICE TO MOVE", centerX, panelY + 88);
    drawDie(ctx, centerX - (isOneDie ? 0 : 86), centerY, size, current1, rotation, scale);
    if (!isOneDie) {
      drawDie(ctx, centerX + 86, centerY, size, current2, -rotation * 0.9, scale);
    }

    if (settling) {
      const stressPenalty = RTG.rules.stressPenalty(rollState.stress);
      ctx.textAlign = "center";
      ctx.fillStyle = RTG.COLORS.text;
      ctx.font = `bold 40px ${RTG.CONFIG.fontFamily}`;
      ctx.fillStyle = RTG.COLORS.tokens;
      ctx.fillText(`TOTAL: ${rollState.sum}`, centerX, centerY + 128);

      ctx.font = `18px ${RTG.CONFIG.fontFamily}`;
      const formula = `Energy ${rollState.energy}: base move ${rollState.baseBeforePenalty} before stress and turn bonuses`;
      ctx.fillText(formula, centerX, centerY + 158);

      if (rollState.stress >= 3) {
        ctx.fillStyle = RTG.COLORS.stress;
        ctx.fillText(
          `Turn-start stress ${rollState.stress}: -${stressPenalty} space${stressPenalty === 1 ? "" : "s"}${rollState.oneDie ? " and one die" : ""}`,
          centerX,
          centerY + 184
        );
      }

      if (rollState.stressAfter !== rollState.stress) {
        ctx.fillStyle = rollState.stressAfter > rollState.stress ? RTG.COLORS.warn : RTG.COLORS.social;
        ctx.fillText(`Next turn starts at stress ${rollState.stressAfter}`, centerX, centerY + 210);
      }

      ctx.fillStyle = RTG.COLORS.tokens;
      ctx.font = `bold 36px ${RTG.CONFIG.fontFamily}`;
      ctx.fillText(`MOVING ${rollState.movement} SPACES`, centerX, centerY + 246);
    } else {
      ctx.textAlign = "center";
      ctx.fillStyle = theme;
      ctx.font = `bold 26px ${RTG.CONFIG.fontFamily}`;
      ctx.fillText("ROLLING...", centerX, panelY + panelH - 40);
    }
    ctx.restore();

    return elapsed >= totalDuration;
  }

  RTG.dice = {
    drawDie,
    drawRollOverlay,
  };
})();
