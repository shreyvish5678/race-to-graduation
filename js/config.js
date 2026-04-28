(function () {
  const RTG = (window.RTG = window.RTG || {});

  const COLORS = {
    bg: "#05091A",
    panel: "#101B35",
    panelDark: "#071025",
    panelBorder: "#314A78",
    ink: "#02040C",
    text: "#FFF5D6",
    textMuted: "#94A9C8",
    freshman: "#33A8FF",
    sophomore: "#22D17E",
    junior: "#FF4E5B",
    senior: "#B06CFF",
    stress: "#FF415D",
    stressHigh: "#FF223D",
    knowledge: "#33A8FF",
    social: "#22D17E",
    tokens: "#FFD33D",
    primary: "#2D7DFF",
    success: "#12B868",
    danger: "#E03444",
    warn: "#FFB323",
  };

  const SPACE_COLORS = {
    study: { bg: "#102A59", border: "#33A8FF", icon: "#8BD7FF" },
    social: { bg: "#0F3327", border: "#22D17E", icon: "#81FFBE" },
    opportunity: { bg: "#3A260D", border: "#FFD33D", icon: "#FFE783" },
    setback: { bg: "#3A101B", border: "#FF415D", icon: "#FF8EA0" },
    milestone: { bg: "#261449", border: "#B06CFF", icon: "#D7B1FF" },
    shortcut: { bg: "#0E3440", border: "#29E9FF", icon: "#A3F7FF" },
    corner: { bg: "#35270D", border: "#FFD33D", icon: "#FFE783" },
    finish: { bg: "#15270F", border: "#FFD33D", icon: "#FFF0A6" },
    start: { bg: "#10151E", border: "#6A7EA6", icon: "#AFC4E3" },
  };

  const PLAYER_COLORS = [
    { name: "Crimson", hex: "#F03A4D", light: "#FF7A86" },
    { name: "Sapphire", hex: "#2D7DFF", light: "#7AB3FF" },
    { name: "Emerald", hex: "#22D17E", light: "#7BFFBA" },
    { name: "Gold", hex: "#FFD33D", light: "#FFE783" },
  ];

  const PLAYER_TEMPLATE = {
    id: 0,
    username: "",
    color: "",
    position: 0,
    stress: 1,
    knowledge: 1,
    social: 1,
    opportunityTokens: 1,
    cards: [],
    hasSlipstream: false,
    skippedLastTurn: false,
  };

  const SPACE_TEMPLATE = {
    index: 0,
    type: "",
    label: "",
    year: "",
    semester: 0,
    description: "",
    shortcutTarget: null,
    choices: [],
    x: 0,
    y: 0,
  };

  function choice(id, label, text, effects) {
    return { id, label, text, effects };
  }

  const BOARD = [
    { index: 0, type: "start", label: "START", year: "freshman", semester: 1, description: "The race begins with a full schedule and big plans.", choices: [], x: 0, y: 0 },
    {
      index: 1,
      type: "social",
      label: "First Day",
      year: "freshman",
      semester: 1,
      description: "Everyone is nervous. Decide whether to reach out or stay focused.",
      choices: [
        choice("meet_people", "Meet people", "+2 Social, +1 Stress", { social: 2, stress: 1 }),
        choice("find_routine", "Find your routine", "+1 Knowledge, -1 Stress", { knowledge: 1, stress: -1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 2,
      type: "study",
      label: "Locker Hunt",
      year: "freshman",
      semester: 1,
      description: "A simple errand can turn into prep time or a chance to connect.",
      choices: [
        choice("organize", "Organize your setup", "+2 Knowledge", { knowledge: 2 }),
        choice("walk_with_someone", "Walk with someone", "+1 Social, +1 Token", { social: 1, opportunityTokens: 1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 3,
      type: "opportunity",
      label: "Club Fair",
      year: "freshman",
      semester: 1,
      description: "This is your first chance to build options for later turns.",
      choices: [
        choice("join_club", "Join a club", "+1 Token, draw 1 card", { opportunityTokens: 1, drawCardFrom: "mixed" }),
        choice("talk_to_lead", "Talk to a student lead", "+1 Knowledge, +1 Social", { knowledge: 1, social: 1 }),
      ],
      x: 0,
      y: 0,
    },
    { index: 4, type: "corner", label: "FALL FINALS", year: "freshman", semester: 1, description: "Roll one finals die. Knowledge helps. Stress hurts.", choices: [], x: 0, y: 0 },
    {
      index: 5,
      type: "study",
      label: "Tutor Lab",
      year: "freshman",
      semester: 2,
      description: "You can grind quietly or ask for the kind of help that sticks.",
      choices: [
        choice("deep_study", "Deep study", "+2 Knowledge, +1 Stress", { knowledge: 2, stress: 1 }),
        choice("guided_help", "Guided help", "+1 Knowledge, -1 Stress", { knowledge: 1, stress: -1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 6,
      type: "social",
      label: "Lunch Table",
      year: "freshman",
      semester: 2,
      description: "Lunch finally matters. Pick the mood you want for the afternoon.",
      choices: [
        choice("sit_with_friends", "Sit with friends", "-2 Stress, +1 Social", { stress: -2, social: 1 }),
        choice("go_study", "Go study", "+2 Knowledge, +1 Stress", { knowledge: 2, stress: 1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 7,
      type: "setback",
      label: "Homework Pile",
      year: "freshman",
      semester: 2,
      description: "Too many deadlines. You can brute-force it or ask for a reset.",
      choices: [
        choice("push_through", "Push through", "+2 Knowledge, +2 Stress", { knowledge: 2, stress: 2 }),
        choice("ask_for_help", "Ask for help", "-1 Stress, +1 Social", { stress: -1, social: 1 }),
      ],
      x: 0,
      y: 0,
    },
    { index: 8, type: "corner", label: "SPRING FINALS", year: "freshman", semester: 2, description: "Freshman year wraps with finals pressure.", choices: [], x: 0, y: 0 },
    {
      index: 9,
      type: "opportunity",
      label: "Join a Team",
      year: "sophomore",
      semester: 1,
      description: "You can build status or scout a bigger payoff.",
      choices: [
        choice("take_role", "Take a role", "+1 Token, +1 Social", { opportunityTokens: 1, social: 1 }),
        choice("study_with_team", "Study with the team", "Draw 1 card, +1 Knowledge", { drawCardFrom: "mixed", knowledge: 1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 10,
      type: "study",
      label: "AP Prep",
      year: "sophomore",
      semester: 1,
      description: "The work gets real. Invest for today or for the next turn.",
      choices: [
        choice("cram_session", "Cram session", "+3 Knowledge, +1 Stress", { knowledge: 3, stress: 1 }),
        choice("steady_practice", "Steady practice", "+1 Knowledge, +1 next turn movement", { knowledge: 1, pendingMoveBonus: 1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 11,
      type: "milestone",
      label: "Growth Moment",
      year: "sophomore",
      semester: 1,
      description: "You finally know what kind of student you want to be.",
      choices: [
        choice("knowledge", "+1 Knowledge", "Build confidence for finals", { knowledge: 1 }),
        choice("social", "+1 Social", "Lean into your support system", { social: 1 }),
        choice("stress", "-1 Stress", "Take a breath and reset", { stress: -1 }),
      ],
      x: 0,
      y: 0,
    },
    { index: 12, type: "corner", label: "FALL FINALS", year: "sophomore", semester: 1, description: "More expectations, same six-sided terror.", choices: [], x: 0, y: 0 },
    {
      index: 13,
      type: "social",
      label: "Friend Group",
      year: "sophomore",
      semester: 2,
      description: "Your people can keep you balanced or pull you into new plans.",
      choices: [
        choice("open_up", "Open up", "-2 Stress, +2 Social", { stress: -2, social: 2 }),
        choice("build_a_plan", "Build a plan", "+1 Knowledge, +1 Token", { knowledge: 1, opportunityTokens: 1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 14,
      type: "shortcut",
      label: "Study Buddy",
      year: "sophomore",
      semester: 2,
      description: "A good partner can save time if you have the resources to commit.",
      shortcutTarget: 17,
      choices: [
        choice("rush_ahead", "Spend 1 token and leap", "Spend 1 Token, move 3 spaces", { spendToken: 1, extraMove: 3 }),
        choice("review_together", "Review together", "+1 Knowledge, -1 Stress", { knowledge: 1, stress: -1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 15,
      type: "setback",
      label: "Schedule Clash",
      year: "sophomore",
      semester: 2,
      description: "Everything lands on the same week. Something has to give.",
      choices: [
        choice("drop_sleep", "Drop sleep", "+2 Knowledge, +2 Stress", { knowledge: 2, stress: 2 }),
        choice("protect_time", "Protect your time", "-1 Stress, -1 next turn movement", { stress: -1, nextTurnMovePenalty: 1 }),
      ],
      x: 0,
      y: 0,
    },
    { index: 16, type: "corner", label: "SPRING FINALS", year: "sophomore", semester: 2, description: "Sophomore year ends with harder classes and higher stakes.", choices: [], x: 0, y: 0 },
    {
      index: 17,
      type: "study",
      label: "AP Grind",
      year: "junior",
      semester: 1,
      description: "Junior year rewards preparation, but it costs energy.",
      choices: [
        choice("library_lockin", "Library lock-in", "+3 Knowledge, +1 Stress", { knowledge: 3, stress: 1 }),
        choice("targeted_review", "Targeted review", "+2 Knowledge, +1 Token", { knowledge: 2, opportunityTokens: 1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 18,
      type: "opportunity",
      label: "Internship App",
      year: "junior",
      semester: 1,
      description: "This can become leverage later if you invest the right way now.",
      choices: [
        choice("submit_early", "Submit early", "Draw 1 card, +1 Knowledge", { drawCardFrom: "mixed", knowledge: 1 }),
        choice("network", "Network first", "+2 Social, +1 Token", { social: 2, opportunityTokens: 1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 19,
      type: "setback",
      label: "Burnout Week",
      year: "junior",
      semester: 1,
      description: "Stress has real momentum now. The fix depends on what you sacrifice.",
      choices: [
        choice("keep_grinding", "Keep grinding", "+2 Knowledge, +2 Stress", { knowledge: 2, stress: 2 }),
        choice("recover", "Recover", "-2 Stress, -1 Knowledge", { stress: -2, knowledge: -1 }),
      ],
      x: 0,
      y: 0,
    },
    { index: 20, type: "corner", label: "FALL FINALS", year: "junior", semester: 1, description: "Junior fall can swing the entire race.", choices: [], x: 0, y: 0 },
    {
      index: 21,
      type: "study",
      label: "College Prep",
      year: "junior",
      semester: 2,
      description: "Every hour matters. So does where you spend it.",
      choices: [
        choice("essay_workshop", "Essay workshop", "+2 Knowledge, -1 Stress", { knowledge: 2, stress: -1 }),
        choice("test_prep", "Test prep sprint", "+3 Knowledge, +1 next turn movement", { knowledge: 3, pendingMoveBonus: 1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 22,
      type: "social",
      label: "Prom Season",
      year: "junior",
      semester: 2,
      description: "A big memory can heal stress, or become another thing to manage.",
      choices: [
        choice("be_present", "Be present", "-2 Stress, +2 Social", { stress: -2, social: 2 }),
        choice("plan_everything", "Plan everything", "+1 Token, +1 Stress", { opportunityTokens: 1, stress: 1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 23,
      type: "opportunity",
      label: "Leadership Role",
      year: "junior",
      semester: 2,
      description: "Leadership lets you push ahead now or bank tools for later.",
      choices: [
        choice("take_charge", "Take charge", "+2 Social, +1 Token", { social: 2, opportunityTokens: 1 }),
        choice("ask_for_reference", "Ask for a reference", "Draw 1 card, +1 Knowledge", { drawCardFrom: "mixed", knowledge: 1 }),
      ],
      x: 0,
      y: 0,
    },
    { index: 24, type: "corner", label: "SPRING FINALS", year: "junior", semester: 2, description: "This is the checkpoint before senior year pressure.", choices: [], x: 0, y: 0 },
    {
      index: 25,
      type: "milestone",
      label: "Senior Sunrise",
      year: "senior",
      semester: 1,
      description: "You finally see the finish line. Decide what matters most.",
      choices: [
        choice("knowledge", "+1 Knowledge", "Sharpen your graduation plan", { knowledge: 1 }),
        choice("social", "+1 Social", "Celebrate with your people", { social: 1 }),
        choice("stress", "-1 Stress", "Protect your energy for the last stretch", { stress: -1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 26,
      type: "shortcut",
      label: "Early Decision",
      year: "senior",
      semester: 1,
      description: "A polished application can launch you forward if you commit to it.",
      shortcutTarget: 29,
      choices: [
        choice("cash_it_in", "Spend 1 token and leap", "Spend 1 Token, move 3 spaces", { spendToken: 1, extraMove: 3 }),
        choice("revise_one_more_time", "Revise one more time", "+2 Knowledge", { knowledge: 2 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 27,
      type: "setback",
      label: "Senior Slide",
      year: "senior",
      semester: 1,
      description: "It feels tempting to coast. That decision will echo fast.",
      choices: [
        choice("coast", "Coast", "-1 Knowledge, -1 Stress", { knowledge: -1, stress: -1 }),
        choice("snap_back", "Snap back", "+2 Knowledge, +1 Stress", { knowledge: 2, stress: 1 }),
      ],
      x: 0,
      y: 0,
    },
    { index: 28, type: "corner", label: "FALL FINALS", year: "senior", semester: 1, description: "Last fall finals. Every modifier counts.", choices: [], x: 0, y: 0 },
    {
      index: 29,
      type: "study",
      label: "Final Projects",
      year: "senior",
      semester: 2,
      description: "This is where good preparation becomes momentum.",
      choices: [
        choice("finish_strong", "Finish strong", "+3 Knowledge, +1 Stress", { knowledge: 3, stress: 1 }),
        choice("polish_the_work", "Polish the work", "+2 Knowledge, draw 1 card", { knowledge: 2, drawCardFrom: "support" }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 30,
      type: "social",
      label: "Senior Week",
      year: "senior",
      semester: 2,
      description: "One last week with your people. Celebrate or prep the landing.",
      choices: [
        choice("celebrate", "Celebrate", "-2 Stress, +2 Social", { stress: -2, social: 2 }),
        choice("prep_for_finish", "Prep for the finish", "+1 Token, +1 next turn movement", { opportunityTokens: 1, pendingMoveBonus: 1 }),
      ],
      x: 0,
      y: 0,
    },
    {
      index: 31,
      type: "opportunity",
      label: "Scholarship Win",
      year: "senior",
      semester: 2,
      description: "You can convert this into security or a final burst of tempo.",
      choices: [
        choice("bank_it", "Bank it", "+2 Knowledge, +1 Token", { knowledge: 2, opportunityTokens: 1 }),
        choice("turn_it_into_help", "Turn it into help", "Draw 1 support card, -1 Stress", { drawCardFrom: "support", stress: -1 }),
      ],
      x: 0,
      y: 0,
    },
    { index: 32, type: "corner", label: "SPRING FINALS", year: "senior", semester: 2, description: "The last finals roll before graduation.", choices: [], x: 0, y: 0 },
    { index: 33, type: "finish", label: "GRADUATION", year: "senior", semester: 2, description: "Reach this space and end the race.", choices: [], x: 0, y: 0 },
  ];

  const CONFIG = {
    sidebarWidth: 144,
    boardMargin: 14,
    regularSpaceSize: 58,
    cornerSpaceSize: 78,
    finishWidth: 92,
    finishHeight: 78,
    modalWidth: 520,
    modalHeight: 360,
    energyCardWidth: 160,
    energyCardHeight: 220,
    cardWidth: 160,
    cardHeight: 220,
    panelCardWidth: 120,
    panelCardHeight: 70,
    buttonHeight: 52,
    tokenWidth: 32,
    tokenHeight: 44,
    titleLetterDelay: 60,
    tokenHopDuration: 180,
    tokenSquashDuration: 200,
    modalSlideDuration: 300,
    buttonAnimIn: 80,
    buttonAnimOut: 120,
    cardFlipDuration: 400,
    diceRollDuration: 800,
    diceSettleDuration: 300,
    diceResultDuration: 500,
    finalsRollDuration: 600,
    statFloatDuration: 700,
    transitionDuration: 400,
    presentationTimerSeconds: 600,
    maxCards: 3,
    maxTokens: 3,
    boardLength: 33,
    fontFamily: "'Courier New', Courier, monospace",
    displayFontFamily: "'Courier New', Courier, monospace",
  };

  const YEAR_LABELS = {
    freshman: "Freshman Year",
    sophomore: "Sophomore Year",
    junior: "Junior Year",
    senior: "Senior Year",
  };

  const YEAR_INDEX_LABELS = [
    { min: 1, max: 8, key: "freshman" },
    { min: 9, max: 16, key: "sophomore" },
    { min: 17, max: 24, key: "junior" },
    { min: 25, max: 33, key: "senior" },
  ];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOut(t) {
    return t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function createPlayer(id, username, colorInfo) {
    return {
      ...PLAYER_TEMPLATE,
      id,
      username,
      color: colorInfo.hex,
      colorName: colorInfo.name,
      colorLight: colorInfo.light,
      cards: [],
      nextTurnMovePenalty: 0,
      noShortcutNextTurn: false,
      pendingMoveBonus: 0,
      pendingMovePenaltyText: "",
      usedSocialRelief: false,
      playedCardThisTurn: false,
      spentTokenThisTurn: false,
    };
  }

  RTG.COLORS = COLORS;
  RTG.SPACE_COLORS = SPACE_COLORS;
  RTG.PLAYER_COLORS = PLAYER_COLORS;
  RTG.PLAYER_TEMPLATE = PLAYER_TEMPLATE;
  RTG.SPACE_TEMPLATE = SPACE_TEMPLATE;
  RTG.BOARD = BOARD;
  RTG.CONFIG = CONFIG;
  RTG.YEAR_LABELS = YEAR_LABELS;
  RTG.YEAR_INDEX_LABELS = YEAR_INDEX_LABELS;
  RTG.clamp = clamp;
  RTG.easeOut = easeOut;
  RTG.easeInOut = easeInOut;
  RTG.lerp = lerp;
  RTG.createPlayer = createPlayer;
})();
