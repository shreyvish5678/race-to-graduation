(function () {
  const RTG = window.RTG;

  let canvas;
  let ctx;
  let lastTimestamp = 0;
  let mouseX = 0;
  let mouseY = 0;

  const state = {
    gameState: "TITLE",
    players: [],
    playerCount: 2,
    currentPlayerIndex: 0,
    turnCount: 0,
    nextPlayerIndex: null,
    inputBuffer: "",
    nameEntryIndex: 0,
    clickTargets: [],
    hoveredTargetId: null,
    pressedTargetId: null,
    buttonPressAt: 0,
    mouseX: 0,
    mouseY: 0,
    deck: [],
    supportDeck: [],
    discardPile: [],
    timerEnabled: false,
    timerStarted: false,
    timerRemainingMs: RTG.CONFIG.presentationTimerSeconds * 1000,
    timeUp: false,
    winnerId: null,
    rankings: [],
    titleStartTime: performance.now(),
    stateStartTime: performance.now(),
    titleStars: [],
    caps: [],
    turnMessage: "",
    turn: {},
    transition: null,
    tutorialOpen: false,
    tutorialPage: 0,
    tutorialSeen: false,
  };

  const animState = {
    tokenMove: null,
    lastLanding: null,
    update(dt) {
      if (!this.tokenMove || !this.tokenMove.active) return;
      this.tokenMove.progress += dt / RTG.CONFIG.tokenHopDuration;
      if (this.tokenMove.progress >= 1) {
        const move = this.tokenMove;
        const player = getCurrentPlayer();
        move.progress = 1;
        player.position = move.toIndex;
        RTG.audio.playHop();
        this.lastLanding = { playerId: player.id, at: Date.now() };
        move.stepIndex += 1;
        if (move.stepIndex >= move.path.length) {
          this.tokenMove = null;
          RTG.audio.playLand();
          const pos = RTG.board.getTokenBasePosition(player.position);
          RTG.particles.spawnDustPuff(pos.x, pos.y + 12);
          window.setTimeout(() => move.onComplete && move.onComplete(), 140);
        } else {
          move.fromIndex = move.toIndex;
          move.toIndex = move.path[move.stepIndex];
          move.progress = 0;
        }
      }
    },
  };

  RTG.gameStateRef = state;

  function init() {
    canvas = document.createElement("canvas");
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    resizeCanvas();
    ctx.imageSmoothingEnabled = false;
    window.addEventListener("resize", resizeCanvas);
    canvas.addEventListener("click", handleClick);
    canvas.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("keydown", handleKeyDown);
    buildTitleAmbient();
    requestAnimationFrame(gameLoop);
  }

  function resizeCanvas() {
    if (!canvas) return;
    RTG.CONFIG.sidebarWidth = Math.max(132, Math.min(220, Math.floor(window.innerWidth * 0.2)));
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    RTG.board.layoutBoard(canvas.width, canvas.height, state.gameState === "TITLE" ? "title" : "game");
    if (ctx) ctx.imageSmoothingEnabled = false;
  }

  function buildTitleAmbient() {
    state.titleStars = [];
    for (let i = 0; i < 200; i += 1) {
      state.titleStars.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        size: Math.random() < 0.85 ? 2 : 3,
        speed: 0.01 + Math.random() * 0.03,
        alpha: 0.35 + Math.random() * 0.55,
      });
    }
    state.caps = [];
    for (let i = 0; i < 5; i += 1) {
      state.caps.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: 0.03 + Math.random() * 0.04,
        vy: 0.02 + Math.random() * 0.03,
      });
    }
  }

  function transitionTo(nextState, callback, delay) {
    state.transition = { startedAt: performance.now() };
    mouseX = -1;
    mouseY = -1;
    state.mouseX = -1;
    state.mouseY = -1;
    const wait = delay == null ? 170 : delay;
    window.setTimeout(() => {
      state.gameState = nextState;
      state.stateStartTime = performance.now();
      if (nextState === "GAME_OVER") {
        state.transition = { startedAt: performance.now() };
      }
      callback && callback();
    }, wait);
  }

  function getCurrentPlayer() {
    return state.players[state.currentPlayerIndex];
  }

  function yearRank(yearKey) {
    return RTG.YEAR_INDEX_LABELS.findIndex((zone) => zone.key === yearKey);
  }

  function spawnFloatForPlayer(player, text, color) {
    const pos = RTG.tokens.getFloatAnchor(player, state.players, animState, Date.now());
    RTG.particles.spawnStatChangeFloat(text, pos.x, pos.y, color);
  }

  function buildTurnMessage(player) {
    const messages = [];
    const stressPenalty = RTG.rules.stressPenalty(player.stress);
    if (stressPenalty > 0) messages.push(`Stress ${player.stress}: -${stressPenalty} movement`);
    if (player.pendingMovePenaltyText) messages.push(player.pendingMovePenaltyText);
    if (player.pendingMoveBonus > 0) messages.push(`+${player.pendingMoveBonus} movement next turn`);
    if (player.noShortcutNextTurn) messages.push("Shortcut leap is blocked next turn");
    return messages.join("  ");
  }

  function setTurnSummary(title, body) {
    state.turn.summaryTitle = title;
    state.turn.summaryBody = body;
  }

  function applyPlayerEffects(player, effects) {
    const delta = effects || {};
    if (delta.spendKnowledge && player.knowledge < delta.spendKnowledge) return null;
    if (delta.spendToken && player.opportunityTokens < delta.spendToken) return null;

    const before = {
      stress: player.stress,
      knowledge: player.knowledge,
      social: player.social,
      opportunityTokens: player.opportunityTokens,
    };
    const tokenRewardWasFull =
      (delta.opportunityTokens || 0) > 0 &&
      before.opportunityTokens >= RTG.CONFIG.maxTokens &&
      !delta.drawCardFrom;

    player.knowledge += (delta.knowledge || 0) - (delta.spendKnowledge || 0);
    player.social += delta.social || 0;
    player.stress += delta.stress || 0;
    player.opportunityTokens += (delta.opportunityTokens || 0) - (delta.spendToken || 0);
    if (delta.pendingMoveBonus) player.pendingMoveBonus += delta.pendingMoveBonus;
    if (delta.nextTurnMovePenalty) {
      player.nextTurnMovePenalty += delta.nextTurnMovePenalty;
      player.pendingMovePenaltyText = `-${player.nextTurnMovePenalty} movement next turn`;
    }
    if (delta.noShortcutNextTurn) player.noShortcutNextTurn = true;

    RTG.rules.clampPlayer(player);

    const after = {
      stress: player.stress,
      knowledge: player.knowledge,
      social: player.social,
      opportunityTokens: player.opportunityTokens,
    };

    const statConfigs = [
      { key: "stress", label: "Stress", plural: "Stress", color: RTG.COLORS.stress, altColor: RTG.COLORS.social },
      { key: "knowledge", label: "Knowledge", plural: "Knowledge", color: RTG.COLORS.knowledge },
      { key: "social", label: "Social", plural: "Social", color: RTG.COLORS.social },
      { key: "opportunityTokens", label: "Token", plural: "Tokens", color: RTG.COLORS.tokens },
    ];

    statConfigs.forEach((config) => {
      const diff = after[config.key] - before[config.key];
      if (!diff) return;
      const noun = Math.abs(diff) === 1 ? config.label : config.plural;
      const label = `${diff > 0 ? "+" : ""}${diff} ${noun}`;
      spawnFloatForPlayer(player, label, diff > 0 ? config.color : config.altColor || config.color);
    });

    if (tokenRewardWasFull) {
      spawnFloatForPlayer(player, "Token Full: Draw Card", RTG.COLORS.tokens);
    }
    if (delta.pendingMoveBonus) {
      spawnFloatForPlayer(player, `+${delta.pendingMoveBonus} Move Next`, RTG.COLORS.success);
    }
    if (delta.nextTurnMovePenalty) {
      spawnFloatForPlayer(player, `-${delta.nextTurnMovePenalty} Move Next`, RTG.COLORS.warn);
    }
    if (delta.noShortcutNextTurn) {
      spawnFloatForPlayer(player, "Shortcut Locked", RTG.COLORS.warn);
    }

    return {
      extraMove: delta.extraMove || 0,
      drawCardFrom: delta.drawCardFrom || (tokenRewardWasFull ? "mixed" : null),
    };
  }

  function drawCardFromDeck(type) {
    const key = type === "support" ? "supportDeck" : "deck";
    if (!state[key].length) {
      state[key] = RTG.cards.createDeck(type === "support" ? "support" : undefined);
    }
    return state[key].pop();
  }

  function grantPendingKnowledgeReward() {
    const player = getCurrentPlayer();
    if (!state.turn.knowledgeRewardPending) return;
    applyPlayerEffects(player, { knowledge: state.turn.knowledgeRewardPending });
    state.turn.knowledgeRewardPending = 0;
  }

  function enterActionPhase(title, body) {
    grantPendingKnowledgeReward();
    if (title || body) setTurnSummary(title, body);
    state.turnMessage = buildTurnMessage(getCurrentPlayer());
    transitionTo("TURN_ACTIONS");
  }

  function queueCardDraw(type, sourceLabel) {
    state.turn.cardDraw = {
      card: drawCardFromDeck(type),
      startedAt: performance.now(),
      fromAction: state.gameState === "TURN_ACTIONS",
      sourceLabel: sourceLabel || "",
    };
    transitionTo("CARD_DRAW");
    RTG.audio.playCardDraw();
  }

  function beginTurn() {
    if (!state.timerStarted) {
      state.timerStarted = true;
      RTG.audio.playAmbient();
    }
    const player = getCurrentPlayer();
    player.usedSocialRelief = false;
    player.playedCardThisTurn = false;
    player.spentTokenThisTurn = false;
    state.turn = {
      energy: null,
      movement: 0,
      stressSnapshot: player.stress,
      moveStartPosition: player.position,
      space: null,
      spaceEffect: null,
      cardDraw: null,
      selectedCardIndex: null,
      discardChoiceIndex: null,
      finals: null,
      yearTransition: null,
      usedSlipstream: false,
      knowledgeRewardPending: 0,
      summaryTitle: "Plan your semester",
      summaryBody: "Pick your energy, roll, and make your move.",
      supportPurchaseUsed: false,
      finalizing: false,
    };
    state.turnCount = (state.turnCount || 0) + 1;
    state.turnMessage = buildTurnMessage(player);
    transitionTo("TURN_START");
  }

  function startSetupCount() {
    transitionTo("SETUP_COUNT");
  }

  function toggleTimer() {
    state.timerEnabled = !state.timerEnabled;
    state.timerRemainingMs = RTG.CONFIG.presentationTimerSeconds * 1000;
  }

  function pickPlayerCount(count) {
    state.playerCount = count;
    state.nameEntryIndex = 0;
    state.inputBuffer = "";
    transitionTo("SETUP_NAMES");
  }

  function confirmName() {
    const username = state.inputBuffer.trim() || `Player ${state.nameEntryIndex + 1}`;
    if (!state.players.length) state.players = [];
    state.players[state.nameEntryIndex] = RTG.createPlayer(state.nameEntryIndex, username, RTG.PLAYER_COLORS[state.nameEntryIndex]);
    state.inputBuffer = "";
    if (state.nameEntryIndex >= state.playerCount - 1) {
      state.players = state.players.slice(0, state.playerCount);
      state.deck = RTG.cards.createDeck();
      state.supportDeck = RTG.cards.createDeck("support");
      state.currentPlayerIndex = 0;
      state.turnCount = 0;
      state.tutorialOpen = false;
      state.tutorialPage = 0;
      transitionTo("PASS_TO_START");
    } else {
      state.nameEntryIndex += 1;
      state.stateStartTime = performance.now();
    }
  }

  function chooseEnergyScreen() {
    transitionTo("ENERGY_PICK");
  }

  function cancelEnergyPick() {
    transitionTo("TURN_START");
  }

  function useSocialRelief() {
    const player = getCurrentPlayer();
    if (player.social <= 0 || player.usedSocialRelief || player.stress <= 0) return;
    applyPlayerEffects(player, { social: -1, stress: -2 });
    player.usedSocialRelief = true;
    state.turnMessage = "Spent 1 Social for a reset: -2 Stress.";
  }

  function skipTurn() {
    const player = getCurrentPlayer();
    applyPlayerEffects(player, { stress: -3, knowledge: 1 });
    player.skippedLastTurn = true;
    setTurnSummary("Recovery turn", "You slowed down to recover: -3 Stress and +1 Knowledge.");
    state.turnMessage = "Recovery turn taken. You traded tempo for a reset.";
    finalizeTurn();
  }

  function selectEnergy(energy) {
    const player = getCurrentPlayer();
    const stressBefore = state.turn.stressSnapshot == null ? player.stress : state.turn.stressSnapshot;
    state.turn.energy = energy;
    const oneDie = stressBefore >= 5;
    const die1 = 1 + Math.floor(Math.random() * 6);
    const die2 = oneDie ? 0 : 1 + Math.floor(Math.random() * 6);
    const sum = oneDie ? die1 : die1 + die2;

    let movement = RTG.rules.calcMovement(energy, die1, die2, stressBefore);
    if (player.nextTurnMovePenalty > 0) {
      movement -= player.nextTurnMovePenalty;
      player.nextTurnMovePenalty = 0;
      player.pendingMovePenaltyText = "";
    }
    if (player.pendingMoveBonus > 0) {
      movement += player.pendingMoveBonus;
      player.pendingMoveBonus = 0;
    }
    if (player.hasSlipstream) {
      movement += 1;
      state.turn.usedSlipstream = true;
      player.hasSlipstream = false;
    }
    movement = Math.max(0, movement);
    const stressGain = RTG.rules.calcStressGain(energy, player.knowledge, sum);
    player.stress = RTG.clamp(stressBefore + stressGain, 0, 5);
    state.turn.knowledgeRewardPending = RTG.rules.getEnergyKnowledgeBonus(energy);
    state.turn.roll = {
      startedAt: performance.now(),
      oneDie,
      final1: die1,
      final2: die2,
      sum,
      energy,
      stress: stressBefore,
      stressAfter: player.stress,
      baseBeforePenalty: RTG.rules.calcMovement(energy, die1, die2, 0),
      multiplierText: energy === 1 ? "steady" : energy === 2 ? "balanced" : energy === 3 ? "push" : energy === 4 ? "sprint" : "all-in",
      movement,
      advanced: false,
      readyToMove: false,
    };
    state.turn.movement = movement;
    RTG.audio.playDiceRoll();
    const stressDelta = player.stress - stressBefore;
    if (stressDelta !== 0) {
      spawnFloatForPlayer(
        player,
        `${stressDelta > 0 ? "+" : ""}${stressDelta} Stress`,
        stressDelta > 0 ? RTG.COLORS.stress : RTG.COLORS.social
      );
    }
    state.turnMessage = `Energy ${energy} locked in. Your move starts automatically after the dice settle.`;
    transitionTo("DICE_ROLL", null, 80);
  }

  function confirmRollAndMove() {
    if (!state.turn.roll || !state.turn.roll.readyToMove || state.turn.roll.advanced) return;
    state.turn.roll.advanced = true;
    proceedAfterRoll();
  }

  function beginTokenMove(distance, onComplete, direction) {
    const player = getCurrentPlayer();
    const dir = direction || 1;
    if (distance <= 0) {
      window.setTimeout(() => onComplete && onComplete(), 120);
      return;
    }
    const path = [];
    for (let step = 1; step <= distance; step += 1) {
      let nextIndex = player.position + step * dir;
      nextIndex = Math.max(1, Math.min(RTG.CONFIG.boardLength, nextIndex));
      path.push(nextIndex);
    }
    animState.tokenMove = {
      active: true,
      playerId: player.id,
      path,
      stepIndex: 0,
      fromIndex: player.position,
      toIndex: path[0],
      progress: 0,
      onComplete,
    };
  }

  function proceedAfterRoll() {
    const player = getCurrentPlayer();
    state.turn.moveStartPosition = player.position;
    transitionTo("TOKEN_MOVE", () => {
      beginTokenMove(state.turn.movement, afterMovement);
    }, 140);
    if (player.stress > 0) {
      spawnFloatForPlayer(player, `Stress ${player.stress}`, RTG.COLORS.stress);
    }
  }

  function afterMovement() {
    const player = getCurrentPlayer();
    if (player.position <= 0) {
      enterActionPhase("Reset", "You got pushed back to the start of the path, so take your post-move actions and regroup.");
      return;
    }
    if (player.position >= RTG.CONFIG.boardLength) {
      player.position = RTG.CONFIG.boardLength;
      enterGameOver(player.id, false);
      return;
    }
    const fromYear = RTG.rules.yearForPosition(Math.max(1, state.turn.moveStartPosition || player.position));
    const toYear = RTG.rules.yearForPosition(Math.max(1, player.position));
    if (player.position > (state.turn.moveStartPosition || 0) && yearRank(toYear) > yearRank(fromYear)) {
      state.turn.yearTransition = {
        from: fromYear,
        to: toYear,
        startedAt: performance.now(),
        continue: resolveLandingAtCurrentPosition,
      };
      transitionTo("YEAR_TRANSITION", null, 80);
      return;
    }
    resolveLandingAtCurrentPosition();
  }

  function resolveLandingAtCurrentPosition() {
    const player = getCurrentPlayer();
    const space = RTG.board.getSpace(player.position);
    if (!space) {
      enterActionPhase("Quiet landing", "Nothing special happened on that space, so use any post-move actions you want before ending your turn.");
      return;
    }
    if (space.type === "corner") {
      state.turn.finals = {
        space,
        rolled: false,
        rollStartedAt: 0,
        rawRoll: 0,
        outcome: null,
      };
      transitionTo("FINALS_ROLL");
      return;
    }
    if (space.type === "finish") {
      enterGameOver(player.id, false);
      return;
    }
    state.turn.space = space;
    state.turn.spaceEffect = RTG.rules.resolveSpace(space, player);
    transitionTo("SPACE_RESOLVE");
  }

  function chooseSpaceOption(index) {
    const player = getCurrentPlayer();
    const choice = state.turn.spaceEffect && state.turn.spaceEffect.choices[index];
    if (!choice || choice.disabled) return;

    const outcome = applyPlayerEffects(player, choice.effects);
    if (!outcome) return;

    if (choice.effects.spendToken) player.spentTokenThisTurn = true;
    const tokenFullCard = outcome.drawCardFrom && !choice.effects.drawCardFrom && choice.effects.opportunityTokens;
    setTurnSummary(
      state.turn.space.label,
      tokenFullCard ? `${choice.label}: token storage was full, so you drew a card instead.` : `${choice.label}: ${choice.text}`
    );

    if (outcome.drawCardFrom) {
      queueCardDraw(outcome.drawCardFrom, choice.label);
      return;
    }

    if (outcome.extraMove > 0) {
      state.turn.moveStartPosition = player.position;
      transitionTo("TOKEN_MOVE", () => {
        beginTokenMove(outcome.extraMove, () => {
          const current = getCurrentPlayer();
          if (current.position >= RTG.CONFIG.boardLength) {
            current.position = RTG.CONFIG.boardLength;
            enterGameOver(current.id, false);
            return;
          }
          afterMovement();
        });
      }, 120);
      return;
    }

    enterActionPhase(state.turn.space.label, `${choice.label}: ${choice.text}`);
  }

  function setDiscardChoice(index) {
    state.turn.discardChoiceIndex = index;
  }

  function finishCardDraw() {
    const player = getCurrentPlayer();
    const newCard = state.turn.cardDraw.card;
    const sourceLabel = state.turn.cardDraw.sourceLabel;
    if (player.cards.length < RTG.CONFIG.maxCards) {
      player.cards.push(newCard);
    } else {
      const choice = state.turn.discardChoiceIndex;
      if (choice == null) return;
      if (choice < player.cards.length) {
        state.discardPile.push(player.cards[choice]);
        player.cards[choice] = newCard;
      } else {
        state.discardPile.push(newCard);
      }
    }
    RTG.rules.clampPlayer(player);
    state.turn.cardDraw = null;
    state.turn.discardChoiceIndex = null;
    enterActionPhase(state.turn.summaryTitle || "Card added", sourceLabel || "You added a new card to your hand.");
  }

  function openCardPlay() {
    state.turn.selectedCardIndex = null;
    transitionTo("CARD_PLAY");
  }

  function cancelCardPlay() {
    state.turn.selectedCardIndex = null;
    transitionTo("TURN_ACTIONS");
  }

  function selectCardToPlay(index) {
    state.turn.selectedCardIndex = index;
  }

  function playSelectedCard(targetId, choiceLabel) {
    const player = getCurrentPlayer();
    const card = player.cards[state.turn.selectedCardIndex];
    if (!card) return;
    if (card.category === "attack" && player.social < card.cost) return;

    const target = state.players.find((entry) => entry.id === targetId);
    if (!target) return;
    if (card.category === "attack") {
      applyPlayerEffects(player, { social: -card.cost });
    }

    let result = RTG.cards.applyCardEffect(card, player, target);
    if (card.effect === "self_knowledge_or_token") {
      if (choiceLabel === "+1 Knowledge") {
        applyPlayerEffects(player, { knowledge: 1 });
        result.floats = [{ target: player, text: "+1 Knowledge", color: RTG.COLORS.knowledge }];
      } else {
        applyPlayerEffects(player, { opportunityTokens: 1 });
        result.floats = [{ target: player, text: "+1 Token", color: RTG.COLORS.tokens }];
      }
    }

    player.cards.splice(state.turn.selectedCardIndex, 1);
    player.playedCardThisTurn = true;
    state.turn.selectedCardIndex = null;
    RTG.rules.clampPlayer(player);
    RTG.rules.clampPlayer(target);
    result.floats &&
      result.floats.forEach((entry) => {
        spawnFloatForPlayer(entry.target, entry.text, entry.color);
      });
    const pos = RTG.board.getTokenBasePosition(target.position);
    RTG.particles.spawnSparkBurst(pos.x, pos.y - 20, result.sparkColor);
    RTG.audio.playCardPlay();
    setTurnSummary(card.title, card.text);
    state.turnMessage = card.category === "attack" ? `Played ${card.title} on ${target.username}.` : `Played ${card.title}.`;
    transitionTo("TURN_ACTIONS");
  }

  function rollFinals() {
    const finals = state.turn.finals;
    const stressForFinals = state.turn.stressSnapshot == null ? getCurrentPlayer().stress : state.turn.stressSnapshot;
    finals.rolled = true;
    finals.rollStartedAt = performance.now();
    finals.rawRoll = 1 + Math.floor(Math.random() * 6);
    finals.outcome = RTG.rules.resolveFinalsRoll(finals.rawRoll, getCurrentPlayer().knowledge, stressForFinals);
    RTG.audio.playFinalsRoll();
    if (finals.outcome.result === "EXCEL" || finals.outcome.result === "OUTSTANDING") {
      const pos = RTG.board.getTokenBasePosition(getCurrentPlayer().position);
      RTG.particles.spawnConfetti(pos.x, pos.y - 60, state.players.map((p) => p.color), 40);
      window.setTimeout(() => RTG.audio.playSuccess(), 260);
    } else if (finals.outcome.result === "FAIL") {
      window.setTimeout(() => RTG.audio.playFail(), 260);
    }
  }

  function finishFinals(choice) {
    const finals = state.turn.finals;
    const player = getCurrentPlayer();
    if (finals.outcome.result === "FAIL") {
      applyPlayerEffects(player, finals.outcome.effect);
      transitionTo("TOKEN_MOVE", () => {
        const maxBack = Math.min(2, player.position - 1);
        beginTokenMove(maxBack, () => {
          setTurnSummary("Finals result", "You failed finals, moved back 2 spaces, and need to recover.");
          resolveLandingAtCurrentPosition();
        }, -1);
      }, 120);
      return;
    }
    if (finals.outcome.result === "PASS") {
      applyPlayerEffects(player, finals.outcome.effect);
      enterActionPhase("Finals result", "You scraped by. You can still take post-move actions before ending your turn.");
      return;
    }
    if (choice === "+2 spaces") {
      state.turn.moveStartPosition = player.position;
      transitionTo("TOKEN_MOVE", () => {
        beginTokenMove(2, () => {
          const current = getCurrentPlayer();
          if (current.position >= RTG.CONFIG.boardLength) {
            current.position = RTG.CONFIG.boardLength;
            enterGameOver(current.id, false);
            return;
          }
          setTurnSummary("Finals result", "You converted a strong finals roll into extra momentum.");
          afterMovement();
        });
      }, 120);
      return;
    }
    if (choice === "+3 spaces") {
      state.turn.moveStartPosition = player.position;
      transitionTo("TOKEN_MOVE", () => {
        beginTokenMove(3, () => {
          const current = getCurrentPlayer();
          if (current.position >= RTG.CONFIG.boardLength) {
            current.position = RTG.CONFIG.boardLength;
            enterGameOver(current.id, false);
            return;
          }
          setTurnSummary("Finals result", "Outstanding finals gave you a huge leap forward.");
          afterMovement();
        });
      }, 120);
      return;
    }
    if (choice === "+1 knowledge") applyPlayerEffects(player, { knowledge: 1 });
    if (choice === "+2 knowledge") applyPlayerEffects(player, { knowledge: 2 });
    if (choice === "+1 support card") {
      queueCardDraw("support", "Finals reward");
      return;
    }
    enterActionPhase("Finals result", "You turned your finals result into a lasting advantage.");
  }

  function finalizeTurn() {
    if (state.turn.finalizing) return;
    state.turn.finalizing = true;
    const player = getCurrentPlayer();
    grantPendingKnowledgeReward();
    RTG.rules.clampPlayer(player);
    player.noShortcutNextTurn = false;
    RTG.rules.updateSlipstream(state.players);
    if (player.position >= RTG.CONFIG.boardLength) {
      player.position = RTG.CONFIG.boardLength;
      enterGameOver(player.id, false);
      return;
    }
    state.nextPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
    advancePlayer(false);
  }

  function buySupportCard() {
    const player = getCurrentPlayer();
    if (state.turn.supportPurchaseUsed || player.knowledge < 2) return;
    applyPlayerEffects(player, { spendKnowledge: 2 });
    state.turn.supportPurchaseUsed = true;
    setTurnSummary("Support purchase", "You spent 2 Knowledge to recruit a support card for a later turn.");
    queueCardDraw("support", "Bought with 2 Knowledge");
  }

  function spendTokenForMomentum() {
    const player = getCurrentPlayer();
    if (player.opportunityTokens <= 0 || player.spentTokenThisTurn) return;
    applyPlayerEffects(player, { spendToken: 1, pendingMoveBonus: 2 });
    player.spentTokenThisTurn = true;
    setTurnSummary("Momentum boost", "You spent a token for +2 movement next turn.");
    state.turnMessage = "Token spent for a +2 movement boost next turn.";
  }

  function toggleTutorial() {
    state.tutorialOpen = !state.tutorialOpen;
    if (state.tutorialOpen) state.tutorialSeen = true;
  }

  function nextTutorialPage() {
    state.tutorialOpen = true;
    state.tutorialSeen = true;
    const totalPages = RTG.ui && RTG.ui.tutorialPageCount ? RTG.ui.tutorialPageCount() : 1;
    state.tutorialPage = Math.min(totalPages - 1, state.tutorialPage + 1);
  }

  function previousTutorialPage() {
    state.tutorialOpen = true;
    state.tutorialPage = Math.max(0, state.tutorialPage - 1);
  }

  function advancePlayer(autoStart) {
    const targetIndex = state.nextPlayerIndex == null ? (state.currentPlayerIndex + 1) % state.players.length : state.nextPlayerIndex;
    if (autoStart) {
      state.currentPlayerIndex = targetIndex;
      state.nextPlayerIndex = null;
      beginTurn();
      return;
    }
    transitionTo("PASS_TO_START", () => {
      state.currentPlayerIndex = targetIndex;
      state.nextPlayerIndex = null;
    });
  }

  function determineRankings() {
    return state.players
      .slice()
      .sort((a, b) => {
        if (b.position !== a.position) return b.position - a.position;
        if (b.knowledge !== a.knowledge) return b.knowledge - a.knowledge;
        if (a.stress !== b.stress) return a.stress - b.stress;
        return b.social - a.social;
      });
  }

  function enterGameOver(winnerId, timeUp) {
    state.rankings = determineRankings();
    state.winnerId = winnerId != null ? winnerId : state.rankings[0] && state.rankings[0].id;
    state.timeUp = !!timeUp;
    RTG.audio.stopAmbient();
    RTG.audio.playGraduation();
    transitionTo("GAME_OVER", () => {
      const colors = state.players.map((player) => player.color);
      for (let i = 0; i < 5; i += 1) {
        RTG.particles.spawnConfetti(canvas.width / 2, 60, colors, 40);
      }
    }, 160);
  }

  function updateAmbient(dt) {
    state.titleStars.forEach((star) => {
      star.x += star.speed * dt;
      if (star.x > canvas.width) star.x = 0;
    });
    state.caps.forEach((cap) => {
      cap.x += cap.vx * dt;
      cap.y += cap.vy * dt;
      if (cap.x > canvas.width + 20) cap.x = -20;
      if (cap.y > canvas.height + 20) cap.y = -20;
    });
  }

  function updateTimer(dt) {
    const tickingStates = new Set(["ENERGY_PICK", "DICE_ROLL", "SPACE_RESOLVE", "CARD_DRAW", "CARD_PLAY", "FINALS_ROLL", "TURN_ACTIONS"]);
    if (!state.timerEnabled || !state.timerStarted || !tickingStates.has(state.gameState) || state.tutorialOpen) return;
    state.timerRemainingMs -= dt;
    if (state.timerRemainingMs <= 0) {
      state.timerRemainingMs = 0;
      if (state.gameState !== "GAME_OVER") {
        enterGameOver(null, true);
      }
    }
  }

  function updateDiceProgress() {
    if (state.gameState !== "DICE_ROLL" || !state.turn.roll || state.turn.roll.advanced) return;
    const roll = state.turn.roll;
    const totalDuration = RTG.CONFIG.diceRollDuration + RTG.CONFIG.diceSettleDuration + RTG.CONFIG.diceResultDuration;
    const elapsed = performance.now() - roll.startedAt;
    if (elapsed >= totalDuration) {
      roll.readyToMove = true;
    }
    if (elapsed >= totalDuration + 340) {
      roll.advanced = true;
      proceedAfterRoll();
    }
  }

  function updateYearTransitionProgress() {
    if (state.gameState !== "YEAR_TRANSITION" || !state.turn.yearTransition) return;
    if (performance.now() - state.turn.yearTransition.startedAt < 1400) return;
    const nextAction = state.turn.yearTransition.continue;
    state.turn.yearTransition = null;
    nextAction && nextAction();
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#030716");
    gradient.addColorStop(0.52, "#07112C");
    gradient.addColorStop(1, "#0C1028");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.strokeStyle = "rgba(51,168,255,0.08)";
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 42) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 42) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    ctx.restore();

    const glows = [
      { x: RTG.CONFIG.sidebarWidth + 120, y: 120, color: "rgba(45,125,255,0.16)" },
      { x: canvas.width - 180, y: 130, color: "rgba(34,209,126,0.12)" },
      { x: canvas.width - 180, y: canvas.height - 150, color: "rgba(255,65,93,0.12)" },
      { x: RTG.CONFIG.sidebarWidth + 80, y: canvas.height - 150, color: "rgba(255,211,61,0.12)" },
    ];
    glows.forEach((glow) => {
      const gradient = ctx.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, 300);
      gradient.addColorStop(0, glow.color);
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(glow.x - 300, glow.y - 300, 600, 600);
    });
  }

  function gameLoop(timestamp) {
    const dt = lastTimestamp ? timestamp - lastTimestamp : 16;
    lastTimestamp = timestamp;
    const highlightStates = ["TURN_START", "ENERGY_PICK", "DICE_ROLL", "TOKEN_MOVE", "SPACE_RESOLVE", "CARD_DRAW", "CARD_PLAY", "FINALS_ROLL", "TURN_ACTIONS"];
    const highlightedPlayerId =
      highlightStates.includes(state.gameState) && state.players[state.currentPlayerIndex]
        ? state.players[state.currentPlayerIndex].id
        : null;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();
    updateAmbient(dt);
    updateTimer(dt);
    updateDiceProgress();
    updateYearTransitionProgress();
    RTG.board.layoutBoard(canvas.width, canvas.height, state.gameState === "TITLE" ? "title" : "game");
    RTG.board.draw(ctx);
    RTG.tokens.draw(ctx, state.players, animState, highlightedPlayerId);
    RTG.particles.draw(ctx);
    RTG.ui.draw(ctx, state, mouseX, mouseY, state.clickTargets);
    RTG.particles.update(dt);
    animState.update(dt);

    requestAnimationFrame(gameLoop);
  }

  function handleClick(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const target = state.clickTargets
      .slice()
      .reverse()
      .find((entry) => x >= entry.x && x <= entry.x + entry.w && y >= entry.y && y <= entry.y + entry.h);
    if (target) {
      state.pressedTargetId = target.id;
      state.buttonPressAt = Date.now();
      target.action();
    }
  }

  function handleMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
    state.mouseX = mouseX;
    state.mouseY = mouseY;
  }

  function handleKeyDown(event) {
    if (state.gameState === "SETUP_NAMES") {
      if (event.key === "Backspace") {
        event.preventDefault();
        state.inputBuffer = state.inputBuffer.slice(0, -1);
      } else if (event.key === "Enter") {
        event.preventDefault();
        confirmName();
      } else if (event.key.length === 1 && state.inputBuffer.length < 12) {
        state.inputBuffer += event.key;
      }
      return;
    }
    if (event.key === "Escape") return;
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      const primary = state.clickTargets.find((entry) => entry.primary);
      if (primary) primary.action();
    }
  }

  RTG.game = {
    startSetupCount,
    toggleTimer,
    pickPlayerCount,
    confirmName,
    beginTurn,
    chooseEnergyScreen,
    cancelEnergyPick,
    useSocialRelief,
    skipTurn,
    selectEnergy,
    chooseSpaceOption,
    finishCardDraw,
    setDiscardChoice,
    openCardPlay,
    cancelCardPlay,
    selectCardToPlay,
    playSelectedCard,
    confirmRollAndMove,
    buySupportCard,
    spendTokenForMomentum,
    rollFinals,
    finishFinals,
    advancePlayer,
    finalizeTurn,
    toggleTutorial,
    nextTutorialPage,
    previousTutorialPage,
  };

  init();
})();
