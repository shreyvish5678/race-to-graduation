(function () {
  const RTG = window.RTG;

  function stressPenalty(stress) {
    if (stress >= 5) return 3;
    if (stress >= 4) return 2;
    if (stress >= 3) return 1;
    return 0;
  }

  function calcMovement(energy, die1, die2, stress) {
    const S = stress >= 5 ? die1 : die1 + die2;
    let base = 0;
    switch (energy) {
      case 1:
        base = 2 + Math.floor(S / 8);
        break;
      case 2:
        base = 2 + Math.floor(S / 5);
        break;
      case 3:
        base = 3 + Math.floor(S / 5);
        break;
      case 4:
        base = 5 + Math.floor(S / 4);
        break;
      case 5:
        base = 6 + Math.floor(S / 4);
        break;
      default:
        base = 0;
    }
    return Math.max(0, base - stressPenalty(stress));
  }

  function getEnergyKnowledgeBonus(energy) {
    return energy === 1 || energy === 2 ? 1 : 0;
  }

  function calcStressGain(energy, knowledge, diceSum) {
    let delta = 0;
    if (energy === 1) delta -= 1;
    if (energy === 4) delta += 1;
    if (energy === 5) delta += 2;
    if (energy > safeMaxEnergy(knowledge)) delta += 1;
    if (diceSum <= 4) delta += 1;
    return delta;
  }

  function safeMaxEnergy(knowledge) {
    if (knowledge <= 1) return 2;
    if (knowledge <= 3) return 3;
    if (knowledge <= 5) return 4;
    return 5;
  }

  function knowledgeBonus(knowledge) {
    return knowledge >= 8 ? 3 : knowledge >= 5 ? 2 : knowledge >= 3 ? 1 : 0;
  }

  function finalsStressPenalty(stress) {
    return stress >= 5 ? 3 : stress >= 4 ? 2 : stress >= 3 ? 1 : 0;
  }

  function resolveFinalsRoll(rawRoll, knowledge, stress) {
    const knowBonus = knowledgeBonus(knowledge);
    const stressMinus = finalsStressPenalty(stress);
    const modified = rawRoll + knowBonus - stressMinus;
    if (modified <= 2) {
      return {
        result: "FAIL",
        effect: { position: -2, stress: 2, knowledge: -1 },
        modified,
        knowledgeBonus: knowBonus,
        stressPenalty: stressMinus,
      };
    }
    if (modified <= 4) {
      return {
        result: "PASS",
        effect: { stress: 1 },
        modified,
        knowledgeBonus: knowBonus,
        stressPenalty: stressMinus,
      };
    }
    if (modified <= 6) {
      return {
        result: "EXCEL",
        effect: { choice: ["+2 spaces", "+1 knowledge"] },
        modified,
        knowledgeBonus: knowBonus,
        stressPenalty: stressMinus,
      };
    }
    return {
      result: "OUTSTANDING",
      effect: { choice: ["+2 spaces", "+2 knowledge"] },
      modified,
      knowledgeBonus: knowBonus,
      stressPenalty: stressMinus,
    };
  }

  function resolveSpace(spaceType, player) {
    const space = typeof spaceType === "string" ? RTG.BOARD.find((entry) => entry.type === spaceType) : spaceType;
    if (!space) return { choices: [] };
    const choices = (space.choices || []).map((entry) => {
      let disabled = false;
      let reason = "";
      if (entry.effects.spendToken && player.opportunityTokens < entry.effects.spendToken) {
        disabled = true;
        reason = `Need ${entry.effects.spendToken} token`;
      }
      if (entry.effects.spendKnowledge && player.knowledge < entry.effects.spendKnowledge) {
        disabled = true;
        reason = `Need ${entry.effects.spendKnowledge} knowledge`;
      }
      if (space.type === "shortcut" && entry.effects.extraMove && player.noShortcutNextTurn) {
        disabled = true;
        reason = "Blocked by a card";
      }
      return {
        ...entry,
        disabled,
        reason,
      };
    });
    return {
      space,
      choices,
      triggerFinals: space.type === "corner",
      win: space.type === "finish",
    };
  }

  function updateSlipstream(players) {
    const maxPos = Math.max.apply(
      null,
      players.map((player) => player.position)
    );
    players.forEach((player) => {
      player.hasSlipstream = player.position < maxPos;
    });
  }

  function clampPlayer(player) {
    player.stress = RTG.clamp(player.stress, 0, 5);
    player.social = Math.max(0, player.social);
    player.knowledge = Math.max(0, player.knowledge);
    player.opportunityTokens = RTG.clamp(player.opportunityTokens, 0, RTG.CONFIG.maxTokens);
    player.position = Math.max(0, Math.min(RTG.CONFIG.boardLength, player.position));
    return player;
  }

  function yearForPosition(position) {
    const match = RTG.YEAR_INDEX_LABELS.find((zone) => position >= zone.min && position <= zone.max);
    return match ? match.key : "freshman";
  }

  RTG.rules = {
    calcMovement,
    stressPenalty,
    getEnergyKnowledgeBonus,
    calcStressGain,
    safeMaxEnergy,
    knowledgeBonus,
    finalsStressPenalty,
    resolveFinalsRoll,
    resolveSpace,
    updateSlipstream,
    clampPlayer,
    yearForPosition,
  };
})();
