(function () {
  const RTG = window.RTG;

  function buildOccupancy(players) {
    const map = new Map();
    players.forEach((player) => {
      if (!map.has(player.position)) map.set(player.position, []);
      map.get(player.position).push(player);
    });
    return map;
  }

  function getAnimatedPosition(player, players, animState, now) {
    const occupancy = buildOccupancy(players);
    const stack = occupancy.get(player.position) || [player];
    const stackIndex = stack.findIndex((entry) => entry.id === player.id);
    const scale = (RTG.layout && RTG.layout.boardScale) || 1;
    const slotOffsets = [
      { x: -24, y: -20 },
      { x: 24, y: -20 },
      { x: -24, y: 18 },
      { x: 24, y: 18 },
    ];
    const slot = slotOffsets[stackIndex] || {
      x: -24 + (stackIndex % 2) * 48,
      y: -20 + Math.floor(stackIndex / 2) * 26,
    };
    const idleBob = Math.sin(now * 0.003 + player.id) * 2;
    let base = RTG.board.getTokenBasePosition(player.position);
    let squashX = 1;
    let squashY = 1;
    const movement = animState.tokenMove;

    if (movement && movement.active && movement.playerId === player.id) {
      const from = RTG.board.getTokenBasePosition(movement.fromIndex);
      const to = RTG.board.getTokenBasePosition(movement.toIndex);
      const eased = RTG.easeInOut(movement.progress);
      base = {
        x: RTG.lerp(from.x, to.x, eased),
        y: RTG.lerp(from.y, to.y, eased) - Math.sin(movement.progress * Math.PI) * 40,
      };
    } else if (animState.lastLanding && animState.lastLanding.playerId === player.id) {
      const t = Math.min(1, (now - animState.lastLanding.at) / RTG.CONFIG.tokenSquashDuration);
      if (t < 1) {
        const squash = Math.sin(t * Math.PI);
        squashX = 1 + squash * 0.3;
        squashY = 1 - squash * 0.3;
      }
    }

    return {
      x: base.x + slot.x * scale,
      y: base.y - 14 + slot.y * scale + idleBob,
      squashX,
      squashY,
    };
  }

  function getFloatAnchor(player, players, animState, now) {
    const pos = getAnimatedPosition(player, players, animState, now || Date.now());
    const minFloatY = RTG.layout && RTG.layout.boardRect ? RTG.layout.boardRect.y + 152 : 152;
    return {
      x: pos.x,
      y: Math.max(pos.y - 42, minFloatY),
    };
  }

  function drawTokenShape(ctx, x, y, width, height) {
    const topY = y - height / 2;
    const bottomY = y + height / 2;
    const halfW = width / 2;
    ctx.beginPath();
    ctx.moveTo(x, bottomY);
    ctx.bezierCurveTo(x - halfW, y + height * 0.22, x - halfW, topY, x, topY);
    ctx.bezierCurveTo(x + halfW, topY, x + halfW, y + height * 0.22, x, bottomY);
    ctx.closePath();
  }

  function drawToken(ctx, player, pos, isCurrent) {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(pos.squashX, pos.squashY);
    if (isCurrent) {
      ctx.shadowBlur = 20 + Math.sin(Date.now() * 0.005) * 8;
      ctx.shadowColor = player.color;
    }
    ctx.fillStyle = player.color;
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 3;
    drawTokenShape(ctx, 0, 0, RTG.CONFIG.tokenWidth, RTG.CONFIG.tokenHeight);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `bold 16px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((player.username || "P").charAt(0).toUpperCase(), 0, -4);
    ctx.restore();
  }

  function draw(ctx, players, animState, currentPlayerId) {
    const now = Date.now();
    if (animState.tokenMove && animState.tokenMove.active) {
      const movement = animState.tokenMove;
      const player = players.find((entry) => entry.id === movement.playerId);
      const from = RTG.board.getTokenBasePosition(movement.fromIndex);
      const to = RTG.board.getTokenBasePosition(movement.toIndex);
      const eased = RTG.easeInOut(movement.progress);
      const current = {
        x: RTG.lerp(from.x, to.x, eased),
        y: RTG.lerp(from.y, to.y, eased) - Math.sin(movement.progress * Math.PI) * 40,
      };
      if (player) {
        ctx.save();
        ctx.strokeStyle = player.colorLight || player.color;
        ctx.lineWidth = 5;
        ctx.shadowBlur = 18;
        ctx.shadowColor = player.color;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y - 16);
        ctx.quadraticCurveTo((from.x + to.x) / 2, Math.min(from.y, to.y) - 70, current.x, current.y - 16);
        ctx.stroke();
        ctx.restore();
      }
    }
    players.forEach((player) => {
      const pos = getAnimatedPosition(player, players, animState, now);
      drawToken(ctx, player, pos, currentPlayerId === player.id);
    });
  }

  RTG.tokens = {
    draw,
    drawTokenShape,
    getAnimatedPosition,
    getFloatAnchor,
  };
})();
