(function () {
  const RTG = window.RTG;

  const baseDeck = [
    { id: "C01", title: "Group Project Disaster", category: "attack", cost: 1, effect: "target_stress_plus2", text: "Target player +2 Stress and -1 Social" },
    { id: "C02", title: "All-Nighter", category: "attack", cost: 1, effect: "target_move_minus2", text: "Target player -2 Movement next turn and +1 Stress" },
    { id: "C03", title: "Social Drama", category: "attack", cost: 1, effect: "target_drama_hit", text: "Steal 1 Knowledge if possible and give target +1 Stress" },
    { id: "C04", title: "Schedule Conflict", category: "attack", cost: 1, effect: "target_no_shortcut", text: "Target player loses shortcuts next turn and gains +1 Stress" },
    { id: "C05", title: "Lucky Break", category: "buff", cost: 0, effect: "self_move_plus2", text: "You gain +2 Movement next turn" },
    { id: "C06", title: "Helpful Teacher", category: "buff", cost: 0, effect: "self_stress_minus2", text: "Reduce your Stress by 2 and gain +1 Knowledge" },
    { id: "C07", title: "Club Recognition", category: "buff", cost: 0, effect: "self_knowledge_or_token", text: "Gain +1 Knowledge OR +1 Token" },
    { id: "C08", title: "Group Tutor Session", category: "buff", cost: 0, effect: "self_knowledge_plus2", text: "+2 Knowledge" },
    { id: "C09", title: "Peer Support", category: "buff", cost: 0, effect: "self_social_plus2", text: "+2 Social and -1 Stress" },
    { id: "C10", title: "Mentor Meeting", category: "buff", cost: 0, effect: "self_token_plus1_stress_minus1", text: "+1 Token and -1 Stress" },
  ];

  const CARD_DECK = baseDeck.concat(
    baseDeck.map((card, index) => ({
      ...card,
      id: `${card.id}-D${index + 1}`,
    }))
  );

  const SUPPORT_DECK = CARD_DECK.filter((card) => card.category === "buff");

  function shuffle(deck) {
    const clone = deck.slice();
    for (let i = clone.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = clone[i];
      clone[i] = clone[j];
      clone[j] = temp;
    }
    return clone;
  }

  function createDeck(type) {
    return shuffle(type === "support" ? SUPPORT_DECK : CARD_DECK);
  }

  function categoryColor(category) {
    return category === "attack" ? "#8B0000" : "#004B23";
  }

  function wrapLines(ctx, text, maxWidth) {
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
    return lines;
  }

  function drawCompactCard(ctx, card, x, y, width, height) {
    ctx.fillStyle = "#111520";
    RTG.board.roundRect(ctx, x, y, width, height, 14, true, true);

    ctx.fillStyle = categoryColor(card.category);
    RTG.board.roundRect(ctx, x, y, width, 28, 14, true, false);
    ctx.fillRect(x, y + 14, width, 14);

    ctx.textAlign = "left";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `bold ${Math.max(11, Math.floor(width * 0.12))}px ${RTG.CONFIG.fontFamily}`;
    const titleLines = wrapLines(ctx, card.title.toUpperCase(), width - 18).slice(0, 2);
    titleLines.forEach((line, index) => {
      ctx.fillText(line, x + 10, y + 46 + index * 14);
    });

    ctx.fillStyle = "#D7E2EC";
    ctx.font = `12px ${RTG.CONFIG.fontFamily}`;
    const textLines = wrapLines(ctx, card.text, width - 18).slice(0, 3);
    textLines.forEach((line, index) => {
      ctx.fillText(line, x + 10, y + 80 + index * 14);
    });

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    RTG.board.roundRect(ctx, x + 8, y + height - 28, width - 16, 20, 10, true, false);
    ctx.fillStyle = "#F4F1EA";
    ctx.font = `bold 11px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "center";
    ctx.fillText(card.cost > 0 ? `${card.cost} SOCIAL` : "FREE", x + width / 2, y + height - 14);
  }

  function drawCard(ctx, card, x, y, width, height, options) {
    const opts = options || {};
    const scaleX = opts.scaleX == null ? 1 : opts.scaleX;
    ctx.save();
    ctx.translate(x + width / 2, y + height / 2);
    ctx.scale(scaleX, 1);
    ctx.translate(-(x + width / 2), -(y + height / 2));

    if (opts.compact) {
      ctx.strokeStyle = opts.highlight ? opts.highlight : "#314055";
      ctx.lineWidth = opts.selected ? 4 : 2;
      drawCompactCard(ctx, card, x, y, width, height);
      ctx.restore();
      return;
    }

    ctx.fillStyle = "#111520";
    ctx.strokeStyle = opts.highlight ? opts.highlight : "#314055";
    ctx.lineWidth = opts.selected ? 4 : 2;
    RTG.board.roundRect(ctx, x, y, width, height, 14, true, true);

    ctx.fillStyle = categoryColor(card.category);
    RTG.board.roundRect(ctx, x, y, width, 44, 14, true, false);
    ctx.fillRect(x, y + 20, width, 24);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `bold ${Math.max(11, Math.floor(width * 0.08))}px ${RTG.CONFIG.fontFamily}`;
    ctx.textAlign = "center";
    ctx.fillText(card.title.toUpperCase(), x + width / 2, y + 26);

    ctx.fillStyle = "#DDDDDD";
    ctx.font = `15px ${RTG.CONFIG.fontFamily}`;
    wrapCenteredText(ctx, card.text, x + width / 2, y + height / 2 - 8, width - 28, 22);

    ctx.fillStyle = "#0A0D14";
    ctx.fillRect(x, y + height - 34, width, 34);
    ctx.fillStyle = "#C9D3DE";
    ctx.font = `12px ${RTG.CONFIG.fontFamily}`;
    ctx.fillText(card.cost > 0 ? `COST: ${card.cost} SOCIAL` : "FREE", x + width / 2, y + height - 12);
    ctx.restore();
  }

  function wrapCenteredText(ctx, text, centerX, startY, maxWidth, lineHeight) {
    const lines = wrapLines(ctx, text, maxWidth);
    lines.forEach((line, index) => {
      ctx.fillText(line, centerX, startY + index * lineHeight);
    });
  }

  function applyCardEffect(card, sourcePlayer, targetPlayer) {
    const result = { floats: [], sparkColor: sourcePlayer.colorLight || sourcePlayer.color };
    switch (card.effect) {
      case "target_stress_plus2":
        targetPlayer.stress += 2;
        result.floats.push({ target: targetPlayer, text: "+2 Stress", color: RTG.COLORS.stress });
        targetPlayer.social -= 1;
        result.floats.push({ target: targetPlayer, text: "-1 Social", color: RTG.COLORS.warn });
        result.sparkColor = RTG.COLORS.stress;
        break;
      case "target_move_minus2":
        targetPlayer.nextTurnMovePenalty += 2;
        targetPlayer.pendingMovePenaltyText = "-2 movement next turn";
        result.floats.push({ target: targetPlayer, text: "-2 Move Next", color: RTG.COLORS.warn });
        targetPlayer.stress += 1;
        result.floats.push({ target: targetPlayer, text: "+1 Stress", color: RTG.COLORS.stress });
        result.sparkColor = RTG.COLORS.warn;
        break;
      case "target_drama_hit":
        if (targetPlayer.knowledge > 0) {
          targetPlayer.knowledge -= 1;
          sourcePlayer.knowledge += 1;
          result.floats.push({ target: sourcePlayer, text: "+1 Knowledge", color: RTG.COLORS.knowledge });
          result.floats.push({ target: targetPlayer, text: "-1 Knowledge", color: RTG.COLORS.warn });
        } else {
          targetPlayer.social -= 1;
          result.floats.push({ target: targetPlayer, text: "-1 Social", color: RTG.COLORS.warn });
        }
        targetPlayer.stress += 1;
        result.floats.push({ target: targetPlayer, text: "+1 Stress", color: RTG.COLORS.stress });
        result.sparkColor = RTG.COLORS.stress;
        break;
      case "target_no_shortcut":
        targetPlayer.noShortcutNextTurn = true;
        result.floats.push({ target: targetPlayer, text: "Shortcut Locked", color: RTG.COLORS.warn });
        targetPlayer.stress += 1;
        result.floats.push({ target: targetPlayer, text: "+1 Stress", color: RTG.COLORS.stress });
        result.sparkColor = RTG.COLORS.warn;
        break;
      case "self_move_plus2":
        sourcePlayer.pendingMoveBonus += 2;
        result.floats.push({ target: sourcePlayer, text: "+2 Move Next", color: RTG.COLORS.success });
        break;
      case "self_stress_minus2":
        sourcePlayer.stress -= 2;
        result.floats.push({ target: sourcePlayer, text: "-2 Stress", color: RTG.COLORS.social });
        sourcePlayer.knowledge += 1;
        result.floats.push({ target: sourcePlayer, text: "+1 Knowledge", color: RTG.COLORS.knowledge });
        break;
      case "self_knowledge_or_token":
        result.choice = ["+1 Knowledge", "+1 Token"];
        break;
      case "self_knowledge_plus2":
        sourcePlayer.knowledge += 2;
        result.floats.push({ target: sourcePlayer, text: "+2 Knowledge", color: RTG.COLORS.knowledge });
        break;
      case "self_social_plus2":
        sourcePlayer.social += 2;
        result.floats.push({ target: sourcePlayer, text: "+2 Social", color: RTG.COLORS.social });
        sourcePlayer.stress -= 1;
        result.floats.push({ target: sourcePlayer, text: "-1 Stress", color: RTG.COLORS.social });
        break;
      case "self_token_plus1_stress_minus1":
        sourcePlayer.opportunityTokens += 1;
        sourcePlayer.stress -= 1;
        result.floats.push({ target: sourcePlayer, text: "+1 Token", color: RTG.COLORS.tokens });
        result.floats.push({ target: sourcePlayer, text: "-1 Stress", color: RTG.COLORS.social });
        break;
      default:
        break;
    }
    RTG.rules.clampPlayer(sourcePlayer);
    if (targetPlayer) RTG.rules.clampPlayer(targetPlayer);
    return result;
  }

  RTG.cards = {
    CARD_DECK,
    SUPPORT_DECK,
    createDeck,
    drawCard,
    applyCardEffect,
  };
})();
