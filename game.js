(() => {
  const canvas = document.getElementById('game-canvas');
  const context = canvas.getContext('2d');
  const restartButton = document.getElementById('restart-button');
  const menuButton = document.getElementById('menu-button');
  const soundToggleButton = document.getElementById('sound-toggle-button');
  const soundButtonLabel = document.getElementById('sound-button-label');
  const menuOverlay = document.getElementById('main-menu-overlay');
  const levelSelect = document.getElementById('level-select');
  const menuStartButton = document.getElementById('menu-start-button');
  const menuResumeButton = document.getElementById('menu-resume-button');
  const continueButton = document.getElementById('continue-button');
  const victoryOverlay = document.getElementById('victory-overlay');
  const victoryLevelList = document.getElementById('victory-level-list');
  const finalScore = document.getElementById('final-score');
  const victoryRestartButton = document.getElementById('victory-restart-button');
  const levelLabel = document.getElementById('level-label');
  const environmentLabel = document.getElementById('environment-label');

  const TILE = 40;
  const COLUMNS = 24;
  const ROWS = 15;
  const LEVELS = {
    1: {
      title: 'The Candle Path',
      description: 'A quiet maze to learn the light.',
      start: { x: 2 * TILE, y: 11.5 * TILE },
      exit: { x: 22.5 * TILE, y: 1.5 * TILE },
      flames: [{ column: 5, row: 11 }, { column: 15, row: 10 }],
      maxFuel: 150,
      startingFuel: 120,
      flameFuelBonus: 24
    },
    2: {
      title: 'The Deep Hollow',
      description: 'Follow the scattered flames through shifting gates and patrolling wisps.',
      start: { x: 2 * TILE, y: 11.5 * TILE },
      exit: { x: 22.5 * TILE, y: 1.5 * TILE },
      flames: [
        { column: 5, row: 3 },
        { column: 9, row: 5 },
        { column: 13, row: 9 },
        { column: 19, row: 11 }
      ],
      maxFuel: 60,
      startingFuel: 38,
      flameFuelBonus: 16
    },
    3: {
      title: 'The Veil Archives',
      description: 'Plan fuel-smart routes between flame checkpoints and two 13-second sigil gates.',
      start: { x: 2 * TILE, y: 11.5 * TILE },
      exit: { x: 22.5 * TILE, y: 1.5 * TILE },
      flames: [
        { column: 5, row: 11 },
        { column: 9, row: 9 },
        { column: 13, row: 7 },
        { column: 17, row: 11 },
        { column: 19, row: 3 }
      ],
      maxFuel: 24,
      startingFuel: 16,
      flameFuelBonus: 5
    },
    4: {
      title: 'The Cinder Crucible',
      description: 'Beat a strict countdown while managing a fading candle, shifting shutters, and furnace wisps.',
      start: { x: 2 * TILE, y: 11.5 * TILE },
      exit: { x: 22.5 * TILE, y: 1.5 * TILE },
      flames: [
        { column: 5, row: 3 },
        { column: 9, row: 5 },
        { column: 13, row: 7 },
        { column: 19, row: 3 },
        { column: 7, row: 9 },
        { column: 17, row: 11 }
      ],
      maxFuel: 18,
      startingFuel: 11,
      flameFuelBonus: 2
    }
  };
  const LEVEL_SELECT_DETAILS = {
    1: 'STARTER MAZE · 2 FLAMES · LEARN THE LIGHT',
    2: 'SHIFTING GATES · PATROL WISPS · 03:00 TIMER',
    3: 'CHECKPOINT FLAMES · SIGIL TRIALS · VEIL MAZE',
    4: 'FIVE SHUTTERS · SIX FLAMES · 01:30 DEADLINE'
  };
  const SOUND_PATTERNS = {
    click: [[440, 0.05, 'triangle', 0]],
    start: [[392, 0.09, 'sine', 0], [523, 0.13, 'sine', 0.07]],
    collect: [[659, 0.08, 'triangle', 0], [880, 0.12, 'sine', 0.06]],
    complete: [[523, 0.12, 'sine', 0], [659, 0.12, 'sine', 0.1], [784, 0.2, 'sine', 0.2]],
    fail: [[330, 0.12, 'triangle', 0], [220, 0.2, 'sine', 0.08]]
  };
  const SHIFTING_WALL_CONFIGS = [
    { column: 7, row: 6, axis: 'x', phase: 0 },
    { column: 15, row: 6, axis: 'x', phase: 5.7 },
    { column: 17, row: 10, axis: 'x', phase: 2.8 },
    { column: 21, row: 3, axis: 'y', phase: 4.1 }
  ];
  const PATROL_CONFIGS = [
    { path: [[9, 3], [10, 3], [11, 3], [12, 3], [13, 3]], speed: 48, phase: 0 },
    { path: [[19, 1], [19, 2], [19, 3], [19, 4], [19, 5]], speed: 36, phase: TILE * 2 }
  ];
  const LEVEL_THREE_SHIFTING_WALL_CONFIGS = [
    { column: 10, row: 3, axis: 'x', phase: 0.4 },
    { column: 18, row: 5, axis: 'x', phase: 6.1 }
  ];
  const LEVEL_FOUR_SHIFTING_WALL_CONFIGS = [
    { column: 7, row: 3, axis: 'x', phase: 0 },
    { column: 13, row: 5, axis: 'x', phase: 2.4 },
    { column: 17, row: 9, axis: 'x', phase: 5.7 },
    { column: 9, row: 7, axis: 'y', phase: 1.1 },
    { column: 21, row: 5, axis: 'y', phase: 4.6 }
  ];
  const LEVEL_THREE_PATROL_CONFIGS = [
    { path: [[7, 1], [8, 1], [9, 1], [10, 1]], speed: 54, phase: 0, radius: 10 },
    { path: [[3, 5], [3, 6], [3, 7], [3, 8]], speed: 70, phase: 35, radius: 9 },
    {
      path: [[6, 9], [7, 9], [7, 10], [7, 11], [8, 11], [9, 11], [9, 12], [9, 13]],
      speed: 46,
      phase: 30,
      radius: 10
    },
    {
      path: [[13, 2], [13, 3], [14, 3], [15, 3], [15, 2], [15, 1], [14, 1], [13, 1], [13, 2]],
      speed: 34,
      phase: 0,
      radius: 11,
      loop: true
    }
  ];
  const LEVEL_FOUR_PATROL_CONFIGS = [
    {
      path: [[1, 3], [2, 3], [3, 3], [3, 4], [3, 5], [2, 5], [1, 5], [1, 4], [1, 3]],
      speed: 54,
      phase: 0,
      radius: 9,
      loop: true
    },
    {
      path: [[17, 1], [18, 1], [19, 1], [19, 2], [19, 3], [19, 4], [19, 5]],
      speed: 42,
      phase: 60,
      radius: 10
    },
    {
      path: [[5, 9], [5, 10], [5, 11], [5, 12], [5, 13]],
      speed: 64,
      phase: 35,
      radius: 9
    },
    {
      path: [[13, 11], [14, 11], [15, 11], [15, 12], [15, 13], [14, 13], [13, 13], [13, 12], [13, 11]],
      speed: 38,
      phase: 0,
      radius: 10,
      loop: true
    }
  ];
  const LEVEL_THREE_TIMED_SECTIONS = [
    { name: 'SIGIL I', trigger: { column: 12, row: 3 }, destination: { column: 9, row: 3 }, duration: 13 },
    { name: 'SIGIL II', trigger: { column: 19, row: 5 }, destination: { column: 17, row: 5 }, duration: 13 }
  ];
  const PATROL_RADIUS = 9;
  const SHIFTING_WALL_HOLD_OPEN = 1.7;
  const SHIFTING_WALL_SLIDE = 1.1;
  const SHIFTING_WALL_HOLD_CLOSED = 1.8;
  const SHIFTING_WALL_CYCLE = SHIFTING_WALL_HOLD_OPEN * 2 +
    SHIFTING_WALL_SLIDE * 4 + SHIFTING_WALL_HOLD_CLOSED * 2;
  const LEVEL_TWO_TIME_LIMIT = 180;
  const LEVEL_FOUR_TIME_LIMIT = 90;
  const LEVEL_COMPLETION_POINTS = 1000;
  const FLAME_POINTS = 150;
  const FUEL_POINT_MULTIPLIER = 10;
  const TIMER_POINT_MULTIPLIER = 5;
  const LOW_FUEL_WARNING_SECONDS = 18;
  const CRITICAL_FUEL_SECONDS = 8;
  const LEVEL_THREE_LOW_FUEL_WARNING_SECONDS = 12;
  const LEVEL_THREE_CRITICAL_FUEL_SECONDS = 5;
  const LEVEL_FOUR_LOW_FUEL_WARNING_SECONDS = 7;
  const LEVEL_FOUR_CRITICAL_FUEL_SECONDS = 2;
  const LEVEL_FOUR_MIN_LIGHT_RADIUS = 22;
  const LEVEL_FOUR_MAX_LIGHT_RADIUS = 120;
  const LEVEL_THREE_CHECKPOINT_FUEL = 14;
  const SPRITE_FRAME_WIDTH = 40;
  const SPRITE_FRAME_HEIGHT = 48;
  const SPRITE_FRAME_COUNT = 10;
  const SPRITE_WIDTH = 28;
  const SPRITE_HEIGHT = 34;
  // Match the visible sprite silhouette without including transparent frame padding.
  const HITBOX_HALF_WIDTH = 10;
  const HITBOX_HALF_HEIGHT = 11;
  const HITBOX_OFFSET_Y = -1.5;
  const MOVEMENT_KEYS = new Set([
    'arrowup', 'arrowdown', 'arrowleft', 'arrowright',
    'w', 'a', 's', 'd'
  ]);
  const MAX_MOVE_STEP = 4;
  const characterSpriteSheet = document.createElement('canvas');
  characterSpriteSheet.width = SPRITE_FRAME_WIDTH * SPRITE_FRAME_COUNT;
  characterSpriteSheet.height = SPRITE_FRAME_HEIGHT;
  const maze = Array.from({ length: ROWS }, () => Array(COLUMNS).fill(1));
  const flames = [];
  const hiddenRouteCells = new Set();
  const shiftingWalls = [];
  const movingHazards = [];
  const exit = { x: 0, y: 0 };
  const checkpoint = { x: 0, y: 0, flameIndex: 0 };
  const player = {
    x: 2 * TILE,
    y: 11.5 * TILE,
    speed: 165,
    runSpeed: 245,
    moving: false,
    running: false,
    facingLeft: false
  };
  const keysDown = new Set();
  const audioSupported = typeof window.AudioContext === 'function';
  let audioContext = null;
  let soundEnabled = audioSupported;
  const motes = Array.from({ length: 60 }, (_, index) => ({
    x: ((index * 167 + 41) % 937) + 10,
    y: ((index * 293 + 83) % 577) + 10,
    phase: index * 1.73,
    size: index % 5 === 0 ? 1.5 : 0.8
  }));
  let state = 'intro';
  let currentLevel = 1;
  let selectedLevel = 1;
  let menuReturnState = 'menu';
  let menuOverlayShown = false;
  let levelThreeUnlocked = false;
  let levelFourUnlocked = false;
  const completedLevels = Array(5).fill(false);
  const levelScores = Array(5).fill(0);
  let victoryOverlayShown = false;
  let lastFrame = 0;
  let elapsed = 0;
  let collectedCount = 0;
  let flameCount = 0;
  const timedSectionCompleted = [];
  let activeTimedSectionIndex = -1;
  let timedSectionRemaining = 0;
  let maxCandleFuel = 0;
  let startingCandleFuel = 0;
  let flameFuelBonus = 0;
  let candleFuel = 0;
  let levelTimeRemaining = 0;
  let message = '';
  let messageUntil = 0;

  function makeLevelOneMaze() {
    const carve = (column, row) => {
      maze[row][column] = 0;
    };

    maze.forEach((row) => row.fill(1));
    for (let row = 10; row <= 12; row += 1) {
      for (let column = 1; column <= 3; column += 1) carve(column, row);
    }
    for (let column = 4; column <= 7; column += 1) carve(column, 11);
    for (let row = 6; row <= 10; row += 1) carve(7, row);
    for (let column = 7; column <= 12; column += 1) carve(column, 6);
    for (let row = 6; row <= 10; row += 1) carve(12, row);
    for (let column = 12; column <= 17; column += 1) carve(column, 10);
    for (let row = 3; row <= 9; row += 1) carve(17, row);
    for (let column = 17; column <= 22; column += 1) carve(column, 3);
    for (let row = 1; row <= 3; row += 1) carve(22, row);
    carve(23, 1);

    for (let row = 4; row <= 5; row += 1) carve(10, row);
    carve(9, 5);
    for (let row = 11; row <= 12; row += 1) carve(15, row);
  }

  function makeGeneratedMaze(seed, visibleLoopCount, hiddenRouteCount) {
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const carve = (column, row) => {
      maze[row][column] = 0;
    };
    const visited = new Set(['0,5']);
    const stack = [{ column: 0, row: 5 }];

    maze.forEach((row) => row.fill(1));
    carve(1, 11);
    while (stack.length) {
      const current = stack[stack.length - 1];
      const neighbors = [
        { column: current.column + 1, row: current.row },
        { column: current.column - 1, row: current.row },
        { column: current.column, row: current.row + 1 },
        { column: current.column, row: current.row - 1 }
      ].filter((next) =>
        next.column >= 0 && next.column < 11 &&
        next.row >= 0 && next.row < 7 &&
        !visited.has(`${next.column},${next.row}`)
      );

      if (!neighbors.length) {
        stack.pop();
        continue;
      }

      const next = neighbors[Math.floor(random() * neighbors.length)];
      const currentX = 1 + current.column * 2;
      const currentY = 1 + current.row * 2;
      const nextX = 1 + next.column * 2;
      const nextY = 1 + next.row * 2;
      carve((currentX + nextX) / 2, (currentY + nextY) / 2);
      carve(nextX, nextY);
      visited.add(`${next.column},${next.row}`);
      stack.push(next);
    }

    for (let row = 10; row <= 12; row += 1) {
      for (let column = 1; column <= 3; column += 1) carve(column, row);
    }
    carve(22, 1);
    carve(23, 1);

    const loopWalls = [];
    for (let row = 1; row < ROWS - 1; row += 1) {
      for (let column = 1; column < COLUMNS - 1; column += 1) {
        if (maze[row][column] !== 1) continue;
        const horizontalLoop = row % 2 === 1 && column % 2 === 0 &&
          maze[row][column - 1] === 0 && maze[row][column + 1] === 0;
        const verticalLoop = row % 2 === 0 && column % 2 === 1 &&
          maze[row - 1][column] === 0 && maze[row + 1][column] === 0;
        if (horizontalLoop || verticalLoop) loopWalls.push({ column, row });
      }
    }

    for (let index = loopWalls.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [loopWalls[index], loopWalls[swapIndex]] = [loopWalls[swapIndex], loopWalls[index]];
    }
    loopWalls.slice(0, visibleLoopCount).forEach(({ column, row }) => carve(column, row));
    loopWalls.slice(visibleLoopCount, visibleLoopCount + hiddenRouteCount).forEach(({ column, row }) => {
      carve(column, row);
      hiddenRouteCells.add(`${column},${row}`);
    });
  }

  function makeLevelTwoMaze() {
    makeGeneratedMaze(39281, 10, 0);
  }

  function makeLevelThreeMaze() {
    makeGeneratedMaze(94, 0, 3);
  }

  function makeLevelFourMaze() {
    makeGeneratedMaze(814729, 8, 7);
  }

  function getShiftingWallOffset(clock) {
    let phase = ((clock % SHIFTING_WALL_CYCLE) + SHIFTING_WALL_CYCLE) % SHIFTING_WALL_CYCLE;
    if (phase < SHIFTING_WALL_HOLD_OPEN) return -TILE;
    phase -= SHIFTING_WALL_HOLD_OPEN;

    if (phase < SHIFTING_WALL_SLIDE) return -TILE + (phase / SHIFTING_WALL_SLIDE) * TILE;
    phase -= SHIFTING_WALL_SLIDE;

    if (phase < SHIFTING_WALL_HOLD_CLOSED) return 0;
    phase -= SHIFTING_WALL_HOLD_CLOSED;

    if (phase < SHIFTING_WALL_SLIDE) return (phase / SHIFTING_WALL_SLIDE) * TILE;
    phase -= SHIFTING_WALL_SLIDE;

    if (phase < SHIFTING_WALL_HOLD_OPEN) return TILE;
    phase -= SHIFTING_WALL_HOLD_OPEN;

    if (phase < SHIFTING_WALL_SLIDE) return TILE - (phase / SHIFTING_WALL_SLIDE) * TILE;
    phase -= SHIFTING_WALL_SLIDE;

    if (phase < SHIFTING_WALL_HOLD_CLOSED) return 0;
    phase -= SHIFTING_WALL_HOLD_CLOSED;
    return -(phase / SHIFTING_WALL_SLIDE) * TILE;
  }

  function getPatrolPosition(hazard, distance) {
    const cycleDistance = ((distance % hazard.cycleLength) + hazard.cycleLength) % hazard.cycleLength;
    const pathDistance = cycleDistance <= hazard.pathLength
      ? cycleDistance
      : hazard.cycleLength - cycleDistance;
    let remaining = pathDistance;

    for (let index = 0; index < hazard.path.length - 1; index += 1) {
      const start = hazard.path[index];
      const end = hazard.path[index + 1];
      const segmentLength = Math.hypot(end.x - start.x, end.y - start.y);
      if (remaining <= segmentLength || index === hazard.path.length - 2) {
        const progress = Math.min(1, remaining / segmentLength);
        return {
          x: start.x + (end.x - start.x) * progress,
          y: start.y + (end.y - start.y) * progress
        };
      }
      remaining -= segmentLength;
    }

    return hazard.path[hazard.path.length - 1];
  }

  function createMovingHazard(config) {
    const path = config.path.map(([column, row]) => {
      if (isWall(column, row)) {
        throw new Error(`Moving hazard route crosses a maze wall at ${column}, ${row}.`);
      }
      return { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE };
    });
    const loops = config.loop === true;
    if (loops && (path[0].x !== path[path.length - 1].x || path[0].y !== path[path.length - 1].y)) {
      throw new Error('Looping hazard routes must return to their starting cell.');
    }

    for (let index = 1; index < path.length; index += 1) {
      const distance = Math.hypot(path[index].x - path[index - 1].x, path[index].y - path[index - 1].y);
      if (distance !== TILE) {
        throw new Error('Moving hazard waypoints must be adjacent maze cells.');
      }
    }

    const pathLength = path.slice(1).reduce((length, point, index) =>
      length + Math.hypot(point.x - path[index].x, point.y - path[index].y), 0);
    const hazard = {
      path,
      pathLength,
      cycleLength: loops ? pathLength : pathLength * 2,
      distance: config.phase,
      speed: config.speed,
      radius: config.radius || PATROL_RADIUS,
      x: 0,
      y: 0
    };
    const position = getPatrolPosition(hazard, hazard.distance);
    hazard.x = position.x;
    hazard.y = position.y;
    return hazard;
  }

  function loadLevel(levelNumber) {
    const level = LEVELS[levelNumber];
    currentLevel = levelNumber;
    flameCount = level.flames.length;
    maxCandleFuel = level.maxFuel;
    startingCandleFuel = level.startingFuel;
    flameFuelBonus = level.flameFuelBonus;
    hiddenRouteCells.clear();
    if (levelNumber === 1) makeLevelOneMaze();
    else if (levelNumber === 2) makeLevelTwoMaze();
    else if (levelNumber === 3) makeLevelThreeMaze();
    else if (levelNumber === 4) makeLevelFourMaze();
    else throw new Error(`Unknown Candle Run level: ${levelNumber}.`);

    flames.length = 0;
    level.flames.forEach((flame) => {
      flames.push({
        x: (flame.column + 0.5) * TILE,
        y: (flame.row + 0.5) * TILE,
        collected: false
      });
    });
    shiftingWalls.length = 0;
    movingHazards.length = 0;
    if (levelNumber === 2 || levelNumber === 3 || levelNumber === 4) {
      const wallConfigs = levelNumber === 2
        ? SHIFTING_WALL_CONFIGS
        : levelNumber === 3 ? LEVEL_THREE_SHIFTING_WALL_CONFIGS : LEVEL_FOUR_SHIFTING_WALL_CONFIGS;
      const patrolConfigs = levelNumber === 2
        ? PATROL_CONFIGS
        : levelNumber === 3 ? LEVEL_THREE_PATROL_CONFIGS : LEVEL_FOUR_PATROL_CONFIGS;
      if (levelNumber === 3 || levelNumber === 4) {
        wallConfigs.forEach((config) => {
          const track = config.axis === 'x'
            ? [[config.column - 1, config.row], [config.column, config.row], [config.column + 1, config.row]]
            : [[config.column, config.row - 1], [config.column, config.row], [config.column, config.row + 1]];
          if (track.some(([column, row]) => isWall(column, row))) {
            throw new Error(`Level ${levelNumber} moving wall route crosses a maze wall at ${config.column}, ${config.row}.`);
          }
        });
        if (levelNumber === 3) {
          LEVEL_THREE_TIMED_SECTIONS.forEach((section) => {
            [section.trigger, section.destination].forEach((cell) => {
              if (isWall(cell.column, cell.row)) {
                throw new Error(`Level 3 timed section route crosses a maze wall at ${cell.column}, ${cell.row}.`);
              }
            });
          });
        }
      }
      wallConfigs.forEach((config) => {
        const centerX = (config.column + 0.5) * TILE;
        const centerY = (config.row + 0.5) * TILE;
        const offset = getShiftingWallOffset(config.phase);
        shiftingWalls.push({
          centerX,
          centerY,
          axis: config.axis,
          clock: config.phase,
          x: centerX + (config.axis === 'x' ? offset : 0),
          y: centerY + (config.axis === 'y' ? offset : 0),
          width: TILE,
          height: TILE
        });
      });
      movingHazards.push(...patrolConfigs.map(createMovingHazard));
    }
    exit.x = level.exit.x;
    exit.y = level.exit.y;
    player.x = level.start.x;
    player.y = level.start.y;
    checkpoint.x = player.x;
    checkpoint.y = player.y;
    checkpoint.flameIndex = 0;
    timedSectionCompleted.length = 0;
    if (levelNumber === 3) {
      LEVEL_THREE_TIMED_SECTIONS.forEach(() => timedSectionCompleted.push(false));
    }
    activeTimedSectionIndex = -1;
    timedSectionRemaining = 0;
    player.moving = false;
    player.running = false;
    player.facingLeft = false;
    collectedCount = 0;
    candleFuel = startingCandleFuel;
    levelTimeRemaining = levelNumber === 2
      ? LEVEL_TWO_TIME_LIMIT
      : levelNumber === 4 ? LEVEL_FOUR_TIME_LIMIT : 0;
    elapsed = 0;
    message = '';
    messageUntil = 0;
    keysDown.clear();
    state = 'intro';
    levelLabel.textContent = levelNumber === 1
      ? 'LEVEL 01 · TUTORIAL'
      : levelNumber === 2 ? 'LEVEL 02 · THE DEEP HOLLOW'
        : levelNumber === 3 ? 'LEVEL 03 · THE VEIL ARCHIVES'
          : 'LEVEL 04 · THE CINDER CRUCIBLE';
    environmentLabel.textContent = `LIVE FEED · ${level.title.toUpperCase()}`;
    draw();
  }

  function resetGame() {
    loadLevel(currentLevel);
  }

  function formatScore(score) {
    return new Intl.NumberFormat('en-US').format(score);
  }

  function updateSoundControl() {
    soundToggleButton.disabled = !audioSupported;
    soundToggleButton.setAttribute('aria-pressed', String(soundEnabled));
    soundToggleButton.setAttribute(
      'aria-label',
      audioSupported
        ? soundEnabled ? 'Turn sound off' : 'Turn sound on'
        : 'Sound effects are not supported'
    );
    soundButtonLabel.textContent = audioSupported
      ? soundEnabled ? 'SOUND ON' : 'SOUND OFF'
      : 'NO SOUND';
  }

  function playSound(name) {
    if (!soundEnabled) return;
    if (!audioContext) audioContext = new window.AudioContext();
    if (audioContext.state === 'suspended') {
      audioContext.resume().catch(() => {
        soundEnabled = false;
        updateSoundControl();
      });
    }

    const pattern = SOUND_PATTERNS[name];
    if (!pattern) return;

    pattern.forEach(([frequency, duration, waveform, delay]) => {
      const startAt = audioContext.currentTime + delay;
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      oscillator.type = waveform;
      oscillator.frequency.setValueAtTime(frequency, startAt);
      volume.gain.setValueAtTime(0.0001, startAt);
      volume.gain.exponentialRampToValueAtTime(0.035, startAt + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + duration);
    });
  }

  function isLevelUnlocked(levelNumber) {
    if (levelNumber === 1) return true;
    if (levelNumber === 2) return completedLevels[1];
    if (levelNumber === 3) return levelThreeUnlocked;
    if (levelNumber === 4) return levelFourUnlocked;
    return false;
  }

  function updateSelectedLevel() {
    menuStartButton.textContent = `START LEVEL 0${selectedLevel}`;
    levelSelect.querySelectorAll('.level-option').forEach((option) => {
      const isSelected = Number(option.dataset.level) === selectedLevel;
      option.classList.toggle('is-selected', isSelected);
      option.setAttribute('aria-pressed', String(isSelected));
    });
  }

  function renderLevelSelector() {
    levelSelect.textContent = '';
    for (let levelNumber = 1; levelNumber <= 4; levelNumber += 1) {
      const unlocked = isLevelUnlocked(levelNumber);
      const option = document.createElement('button');
      const name = document.createElement('span');
      const status = document.createElement('span');
      const description = document.createElement('small');
      option.type = 'button';
      option.className = 'level-option';
      option.dataset.level = String(levelNumber);
      option.disabled = !unlocked;
      option.setAttribute('aria-pressed', String(levelNumber === selectedLevel));
      option.setAttribute(
        'aria-label',
        `Level ${levelNumber}, ${LEVELS[levelNumber].title}, ${
          completedLevels[levelNumber] ? 'complete' : unlocked ? 'available' : 'locked'
        }`
      );
      if (levelNumber === selectedLevel) option.classList.add('is-selected');
      name.className = 'level-option-name';
      name.textContent = `LEVEL 0${levelNumber} · ${LEVELS[levelNumber].title.toUpperCase()}`;
      status.className = 'level-option-status';
      status.textContent = completedLevels[levelNumber]
        ? 'COMPLETE'
        : unlocked ? 'AVAILABLE' : 'LOCKED';
      description.className = 'level-option-description';
      description.textContent = LEVEL_SELECT_DETAILS[levelNumber];
      option.append(name, status, description);
      option.addEventListener('click', () => {
        selectedLevel = levelNumber;
        updateSelectedLevel();
        playSound('click');
      });
      levelSelect.appendChild(option);
    }
    updateSelectedLevel();
  }

  function renderMainMenu() {
    if (isLevelUnlocked(currentLevel)) selectedLevel = currentLevel;
    else selectedLevel = 1;
    renderLevelSelector();
    menuResumeButton.hidden = menuReturnState === 'menu';
    menuResumeButton.textContent = menuReturnState === 'playing'
      ? 'RESUME GAME'
      : 'BACK TO GAME';
  }

  function syncMainMenuOverlay() {
    const shouldShow = state === 'menu';
    restartButton.hidden = shouldShow && menuReturnState === 'menu';
    if (shouldShow === menuOverlayShown) return;
    menuOverlayShown = shouldShow;

    if (shouldShow) {
      menuOverlay.hidden = false;
      menuButton.setAttribute(
        'aria-label',
        menuReturnState === 'menu' ? 'Main menu is open' : 'Close menu and return to the game'
      );
      window.requestAnimationFrame(() => {
        if (state !== 'menu') return;
        menuOverlay.classList.add('is-visible');
        menuStartButton.focus({ preventScroll: true });
      });
      return;
    }

    menuOverlay.classList.remove('is-visible');
    menuStartButton.blur();
    window.setTimeout(() => {
      if (state !== 'menu') menuOverlay.hidden = true;
    }, 390);
    menuButton.setAttribute('aria-label', 'Open main menu');
  }

  function startSelectedLevel() {
    if (state !== 'menu' || !isLevelUnlocked(selectedLevel)) return;
    playSound('start');
    loadLevel(selectedLevel);
  }

  function resumeFromMenu() {
    if (state !== 'menu' || menuReturnState === 'menu') return;
    state = menuReturnState;
    lastFrame = 0;
    keysDown.clear();
    player.moving = false;
    player.running = false;
    playSound('click');
  }

  function openMainMenu() {
    if (state === 'menu') return;
    menuReturnState = state;
    if (state === 'playing') {
      keysDown.clear();
      player.moving = false;
      player.running = false;
    }
    state = 'menu';
    renderMainMenu();
    playSound('click');
  }

  function recordLevelCompletion() {
    if (completedLevels[currentLevel]) return;

    const fuelPoints = Math.floor(candleFuel * FUEL_POINT_MULTIPLIER);
    const timerPoints = currentLevel === 2 || currentLevel === 4
      ? Math.floor(levelTimeRemaining) * TIMER_POINT_MULTIPLIER
      : 0;
    levelScores[currentLevel] = LEVEL_COMPLETION_POINTS +
      collectedCount * FLAME_POINTS + fuelPoints + timerPoints;
    completedLevels[currentLevel] = true;
    playSound('complete');
  }

  function renderVictoryScreen() {
    victoryLevelList.textContent = '';
    let scoreTotal = 0;

    for (let levelNumber = 1; levelNumber <= 4; levelNumber += 1) {
      scoreTotal += levelScores[levelNumber];
      const item = document.createElement('li');
      const name = document.createElement('span');
      const status = document.createElement('strong');
      const points = document.createElement('small');
      name.className = 'victory-level-name';
      name.textContent = `LEVEL 0${levelNumber} · ${LEVELS[levelNumber].title.toUpperCase()}`;
      status.className = 'victory-level-status';
      status.textContent = completedLevels[levelNumber] ? 'COMPLETE' : 'INCOMPLETE';
      points.className = 'victory-level-points';
      points.textContent = `${formatScore(levelScores[levelNumber])} PTS`;
      item.append(name, status, points);
      victoryLevelList.appendChild(item);
    }

    finalScore.textContent = formatScore(scoreTotal);
  }

  function restartCampaign() {
    levelThreeUnlocked = false;
    levelFourUnlocked = false;
    completedLevels.fill(false);
    levelScores.fill(0);
    loadLevel(1);
  }

  function syncVictoryOverlay() {
    const shouldShow = state === 'victory';
    if (shouldShow === victoryOverlayShown) return;
    victoryOverlayShown = shouldShow;

    if (shouldShow) {
      victoryOverlay.hidden = false;
      window.requestAnimationFrame(() => {
        if (state !== 'victory') return;
        victoryOverlay.classList.add('is-visible');
        victoryRestartButton.focus({ preventScroll: true });
      });
      return;
    }

    victoryOverlay.classList.remove('is-visible');
    victoryRestartButton.blur();
    window.setTimeout(() => {
      if (state !== 'victory') victoryOverlay.hidden = true;
    }, 460);
  }

  function startGame() {
    if (state === 'intro') {
      state = 'playing';
      lastFrame = 0;
      playSound('start');
    }
  }

  function respawnAtCheckpoint(reason) {
    player.x = checkpoint.x;
    player.y = checkpoint.y;
    player.moving = false;
    player.running = false;
    player.facingLeft = false;
    activeTimedSectionIndex = -1;
    timedSectionRemaining = 0;
    candleFuel = checkpoint.flameIndex > 0
      ? LEVEL_THREE_CHECKPOINT_FUEL
      : startingCandleFuel;
    state = 'playing';
    keysDown.clear();
    message = reason || (checkpoint.flameIndex > 0
      ? `CHECKPOINT · FLAME ${checkpoint.flameIndex}/${flameCount}`
      : 'ARCHIVE ENTRANCE · CANDLE RESTORED');
    messageUntil = elapsed + 2.5;
  }

  function isWall(column, row) {
    if (row < 0 || row >= ROWS || column < 0 || column >= COLUMNS) return true;
    return maze[row][column] === 1;
  }

  function getPlayerBounds(x, y) {
    return {
      left: x - HITBOX_HALF_WIDTH,
      right: x + HITBOX_HALF_WIDTH,
      top: y + HITBOX_OFFSET_Y - HITBOX_HALF_HEIGHT,
      bottom: y + HITBOX_OFFSET_Y + HITBOX_HALF_HEIGHT
    };
  }

  function getShiftingWallBounds(wall, position) {
    const centerX = position ? position.x : wall.x;
    const centerY = position ? position.y : wall.y;
    return {
      left: centerX - wall.width / 2,
      right: centerX + wall.width / 2,
      top: centerY - wall.height / 2,
      bottom: centerY + wall.height / 2
    };
  }

  function rectanglesOverlap(first, second) {
    return first.left < second.right &&
      first.right > second.left &&
      first.top < second.bottom &&
      first.bottom > second.top;
  }

  function circleOverlapsRectangle(x, y, radius, rectangle) {
    const closestX = Math.max(rectangle.left, Math.min(x, rectangle.right));
    const closestY = Math.max(rectangle.top, Math.min(y, rectangle.bottom));
    const offsetX = x - closestX;
    const offsetY = y - closestY;
    return offsetX * offsetX + offsetY * offsetY < radius * radius;
  }

  function getHazardBounds(hazard, position) {
    const x = position ? position.x : hazard.x;
    const y = position ? position.y : hazard.y;
    return {
      left: x - hazard.radius,
      right: x + hazard.radius,
      top: y - hazard.radius,
      bottom: y + hazard.radius
    };
  }

  function canOccupy(x, y) {
    if (
      x - SPRITE_WIDTH / 2 < 0 ||
      y - SPRITE_HEIGHT / 2 < 0 ||
      x + SPRITE_WIDTH / 2 > canvas.width ||
      y + SPRITE_HEIGHT / 2 > canvas.height
    ) return false;

    const playerBounds = getPlayerBounds(x, y);
    const { left, right, top, bottom } = playerBounds;
    const minColumn = Math.floor(left / TILE);
    const maxColumn = Math.floor(right / TILE);
    const minRow = Math.floor(top / TILE);
    const maxRow = Math.floor(bottom / TILE);
    for (let row = minRow; row <= maxRow; row += 1) {
      for (let column = minColumn; column <= maxColumn; column += 1) {
        if (
          isWall(column, row) &&
          right > column * TILE &&
          left < (column + 1) * TILE &&
          bottom > row * TILE &&
          top < (row + 1) * TILE
        ) return false;
      }
    }
    if (shiftingWalls.some((wall) =>
      rectanglesOverlap(playerBounds, getShiftingWallBounds(wall))
    )) return false;
    if (movingHazards.some((hazard) =>
      circleOverlapsRectangle(hazard.x, hazard.y, hazard.radius, playerBounds)
    )) return false;
    return true;
  }

  function moveAlongAxis(distance, axis) {
    const steps = Math.max(1, Math.ceil(Math.abs(distance) / MAX_MOVE_STEP));
    const step = distance / steps;

    for (let index = 0; index < steps; index += 1) {
      const nextX = player.x + (axis === 'x' ? step : 0);
      const nextY = player.y + (axis === 'y' ? step : 0);
      if (canOccupy(nextX, nextY)) {
        player.x = nextX;
        player.y = nextY;
        continue;
      }

      let minimum = 0;
      let maximum = 1;
      for (let iteration = 0; iteration < 8; iteration += 1) {
        const midpoint = (minimum + maximum) / 2;
        const testX = player.x + (axis === 'x' ? step * midpoint : 0);
        const testY = player.y + (axis === 'y' ? step * midpoint : 0);
        if (canOccupy(testX, testY)) minimum = midpoint;
        else maximum = midpoint;
      }
      if (axis === 'x') player.x += step * minimum;
      else player.y += step * minimum;
      break;
    }
  }

  function movePlayer(delta) {
    let horizontal = Number(keysDown.has('arrowright') || keysDown.has('d')) -
      Number(keysDown.has('arrowleft') || keysDown.has('a'));
    let vertical = Number(keysDown.has('arrowdown') || keysDown.has('s')) -
      Number(keysDown.has('arrowup') || keysDown.has('w'));
    player.moving = Boolean(horizontal || vertical);
    player.running = player.moving && keysDown.has('shift');
    if (horizontal) player.facingLeft = horizontal < 0;
    if (horizontal && vertical) {
      horizontal *= Math.SQRT1_2;
      vertical *= Math.SQRT1_2;
    }

    const speed = player.running ? player.runSpeed : player.speed;
    moveAlongAxis(horizontal * speed * delta, 'x');
    moveAlongAxis(vertical * speed * delta, 'y');
  }

  function updateShiftingWalls(delta) {
    shiftingWalls.forEach((wall) => {
      const nextClock = (wall.clock + delta) % SHIFTING_WALL_CYCLE;
      const offset = getShiftingWallOffset(nextClock);
      const nextPosition = {
        x: wall.centerX + (wall.axis === 'x' ? offset : 0),
        y: wall.centerY + (wall.axis === 'y' ? offset : 0)
      };
      const currentBounds = getShiftingWallBounds(wall);
      const nextBounds = getShiftingWallBounds(wall, nextPosition);
      const sweptBounds = {
        left: Math.min(currentBounds.left, nextBounds.left),
        right: Math.max(currentBounds.right, nextBounds.right),
        top: Math.min(currentBounds.top, nextBounds.top),
        bottom: Math.max(currentBounds.bottom, nextBounds.bottom)
      };

      if (rectanglesOverlap(sweptBounds, getPlayerBounds(player.x, player.y))) return;
      wall.clock = nextClock;
      wall.x = nextPosition.x;
      wall.y = nextPosition.y;
    });
  }

  function updateMovingHazards(delta) {
    movingHazards.forEach((hazard) => {
      const nextDistance = (hazard.distance + hazard.speed * delta) % hazard.cycleLength;
      const nextPosition = getPatrolPosition(hazard, nextDistance);
      const currentBounds = getHazardBounds(hazard);
      const nextBounds = getHazardBounds(hazard, nextPosition);
      const sweptBounds = {
        left: Math.min(currentBounds.left, nextBounds.left),
        right: Math.max(currentBounds.right, nextBounds.right),
        top: Math.min(currentBounds.top, nextBounds.top),
        bottom: Math.max(currentBounds.bottom, nextBounds.bottom)
      };

      if (rectanglesOverlap(sweptBounds, getPlayerBounds(player.x, player.y))) return;
      if (shiftingWalls.some((wall) =>
        rectanglesOverlap(sweptBounds, getShiftingWallBounds(wall))
      )) return;
      if (movingHazards.some((other) =>
        other !== hazard && rectanglesOverlap(sweptBounds, getHazardBounds(other))
      )) return;

      hazard.distance = nextDistance;
      hazard.x = nextPosition.x;
      hazard.y = nextPosition.y;
    });
  }

  function isAtMazeCell(cell) {
    const centerX = (cell.column + 0.5) * TILE;
    const centerY = (cell.row + 0.5) * TILE;
    return Math.hypot(player.x - centerX, player.y - centerY) < TILE * 0.42;
  }

  function updateTimedSections(delta) {
    if (activeTimedSectionIndex >= 0) {
      const section = LEVEL_THREE_TIMED_SECTIONS[activeTimedSectionIndex];
      if (isAtMazeCell(section.destination)) {
        timedSectionCompleted[activeTimedSectionIndex] = true;
        activeTimedSectionIndex = -1;
        timedSectionRemaining = 0;
        message = `${section.name} CLEARED`;
        messageUntil = elapsed + 1.8;
        return false;
      }

      timedSectionRemaining = Math.max(0, timedSectionRemaining - delta);
      if (timedSectionRemaining <= 0) {
        respawnAtCheckpoint(`${section.name} EXPIRED · CHECKPOINT`);
        return true;
      }
      return false;
    }

    const nextSectionIndex = LEVEL_THREE_TIMED_SECTIONS.findIndex((section, index) =>
      !timedSectionCompleted[index] && isAtMazeCell(section.trigger)
    );
    if (nextSectionIndex >= 0) {
      activeTimedSectionIndex = nextSectionIndex;
      timedSectionRemaining = LEVEL_THREE_TIMED_SECTIONS[nextSectionIndex].duration;
      message = `${LEVEL_THREE_TIMED_SECTIONS[nextSectionIndex].name} · CROSS THE GATE`;
      messageUntil = elapsed + 1.8;
    }
    return false;
  }

  function update(delta) {
    elapsed += delta;
    candleFuel = Math.max(0, candleFuel - delta);
    if (currentLevel === 2 || currentLevel === 4) {
      levelTimeRemaining = Math.max(0, levelTimeRemaining - delta);
    }
    updateShiftingWalls(delta);
    updateMovingHazards(delta);
    movePlayer(delta);

    if ((currentLevel === 2 || currentLevel === 4) && levelTimeRemaining <= 0) {
      state = 'timeup';
      player.moving = false;
      player.running = false;
      keysDown.clear();
      playSound('fail');
      return;
    }

    flames.forEach((flame) => {
      if (!flame.collected && Math.hypot(player.x - flame.x, player.y - flame.y) < 23) {
        flame.collected = true;
        collectedCount += 1;
        candleFuel = Math.min(maxCandleFuel, candleFuel + flameFuelBonus);
        playSound('collect');
        if (currentLevel === 3) {
          checkpoint.x = flame.x;
          checkpoint.y = flame.y;
          checkpoint.flameIndex = collectedCount;
          message = collectedCount === flameCount
            ? 'EXIT OPEN · CHECKPOINT SET'
            : `CHECKPOINT ${collectedCount}/${flameCount} · FUEL +${flameFuelBonus}`;
        } else if (currentLevel === 4) {
          message = collectedCount === flameCount
            ? `EXIT OPEN · FUEL ${formatTime(candleFuel)}`
            : `FLAME ${collectedCount}/${flameCount} · FUEL ${formatTime(candleFuel)}`;
        } else {
          message = collectedCount === flameCount ? 'EXIT OPEN · CANDLE REFILLED' : 'CANDLE REFILLED';
        }
        messageUntil = elapsed + 1.8;
      }
    });

    if (candleFuel <= 0) {
      if (currentLevel === 3) {
        respawnAtCheckpoint();
        return;
      }
      state = 'lost';
      player.moving = false;
      player.running = false;
      keysDown.clear();
      playSound('fail');
      return;
    }

    if (currentLevel === 3 && updateTimedSections(delta)) return;

    if (Math.hypot(player.x - exit.x, player.y - exit.y) < 24) {
      if (collectedCount === flameCount) {
        recordLevelCompletion();
        if (currentLevel === 4) {
          renderVictoryScreen();
          state = 'victory';
        } else {
          state = 'won';
          if (currentLevel === 3) levelFourUnlocked = true;
        }
      } else if (elapsed > messageUntil) {
        message = 'THE EXIT NEEDS MORE LIGHT';
        messageUntil = elapsed + 1.5;
      }
    }
  }

  function drawFloor(column, row) {
    const x = column * TILE;
    const y = row * TILE;
    const levelTwo = currentLevel === 2;
    const levelThree = currentLevel === 3;
    const levelFour = currentLevel === 4;
    const section = (row >= 7 ? 2 : 0) + (column >= 12 ? 1 : 0);
    const levelFourFloor = section === 0
      ? ((column + row) % 2 === 0 ? '#241a18' : '#2a1d19')
      : section === 1
        ? ((column + row) % 2 === 0 ? '#291a15' : '#302017')
        : section === 2
          ? ((column + row) % 2 === 0 ? '#211718' : '#281a19')
          : ((column + row) % 2 === 0 ? '#291913' : '#302018');
    context.fillStyle = levelFour
      ? levelFourFloor
      : levelThree
        ? ((column + row) % 2 === 0 ? '#1b1723' : '#211a2a')
        : levelTwo
          ? ((column + row) % 2 === 0 ? '#131d26' : '#17232c')
          : ((column + row) % 2 === 0 ? '#171a20' : '#15181e');
    context.fillRect(x, y, TILE, TILE);
    context.strokeStyle = levelFour
      ? 'rgba(232, 127, 79, 0.075)'
      : levelThree
        ? 'rgba(185, 143, 205, 0.055)'
        : levelTwo ? 'rgba(121, 177, 190, 0.045)' : 'rgba(177, 180, 187, 0.025)';
    context.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    if (levelFour && (column * 5 + row * 7) % 11 === 0) {
      context.strokeStyle = 'rgba(247, 126, 67, 0.19)';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(x + 9, y + 31);
      context.lineTo(x + 18, y + 24);
      context.lineTo(x + 24, y + 27);
      context.lineTo(x + 31, y + 15);
      context.stroke();
    } else if ((column * 7 + row * 13) % 9 === 0) {
      context.fillStyle = levelFour
        ? 'rgba(246, 122, 64, 0.16)'
        : levelThree
          ? 'rgba(191, 142, 219, 0.13)'
          : levelTwo ? 'rgba(120, 194, 193, 0.1)' : 'rgba(190, 186, 172, 0.055)';
      context.fillRect(x + 7 + (column % 4) * 5, y + 12 + (row % 3) * 5, 2, 2);
    }
  }

  function drawWall(column, row) {
    const x = column * TILE;
    const y = row * TILE;
    const gradient = context.createLinearGradient(x, y, x + TILE, y + TILE);
    const levelTwo = currentLevel === 2;
    const levelThree = currentLevel === 3;
    const levelFour = currentLevel === 4;
    gradient.addColorStop(0, levelFour ? '#604036' : levelThree ? '#49394f' : levelTwo ? '#31434b' : '#30343d');
    gradient.addColorStop(0.55, levelFour ? '#402a24' : levelThree ? '#342a3d' : levelTwo ? '#25343d' : '#252932');
    gradient.addColorStop(1, levelFour ? '#251815' : levelThree ? '#211c2b' : levelTwo ? '#1b2931' : '#1d2129');
    context.fillStyle = gradient;
    context.fillRect(x, y, TILE, TILE);
    context.strokeStyle = levelFour
      ? 'rgba(237, 144, 98, 0.24)'
      : levelThree
        ? 'rgba(188, 151, 210, 0.19)'
        : levelTwo ? 'rgba(111, 178, 181, 0.16)' : 'rgba(154, 161, 172, 0.09)';
    context.strokeRect(x + 2.5, y + 2.5, TILE - 5, TILE - 5);
    context.fillStyle = levelFour
      ? 'rgba(255, 190, 130, 0.13)'
      : levelThree
        ? 'rgba(204, 172, 222, 0.11)'
        : levelTwo ? 'rgba(154, 214, 205, 0.09)' : 'rgba(214, 218, 223, 0.055)';
    context.fillRect(x + 5, y + 5, TILE - 10, 2);
    context.fillStyle = 'rgba(0, 0, 0, 0.16)';
    context.fillRect(x + 5, y + TILE - 7, TILE - 10, 2);
    if ((column + row * 3) % (levelFour ? 3 : 4) === 0) {
      context.fillStyle = levelFour
        ? 'rgba(244, 125, 68, 0.28)'
        : levelThree
          ? 'rgba(208, 164, 230, 0.25)'
          : levelTwo ? 'rgba(139, 202, 197, 0.2)' : 'rgba(202, 205, 211, 0.15)';
      context.fillRect(x + 9 + (row % 3) * 5, y + 14 + (column % 2) * 7, 2, 2);
      if (levelFour) {
        context.fillStyle = 'rgba(255, 178, 112, 0.16)';
        context.fillRect(x + 12 + (row % 3) * 5, y + 17 + (column % 2) * 7, 2, 2);
      }
    }
  }

  function drawHiddenRoute(column, row) {
    const x = column * TILE;
    const y = row * TILE;
    context.strokeStyle = currentLevel === 4
      ? 'rgba(255, 151, 94, 0.72)'
      : 'rgba(205, 161, 227, 0.55)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(x + 20, y + 11);
    context.lineTo(x + 27, y + 20);
    context.lineTo(x + 20, y + 29);
    context.lineTo(x + 13, y + 20);
    context.closePath();
    context.stroke();
  }

  function drawShiftingWalls(time) {
    shiftingWalls.forEach((wall) => {
      const left = wall.centerX - TILE / 2;
      const top = wall.centerY - TILE / 2;
      const pulse = 0.55 + Math.sin(time * 3 + wall.centerY) * 0.15;
      const levelThree = currentLevel === 3;
      const levelFour = currentLevel === 4;

      context.save();
      context.strokeStyle = levelFour
        ? `rgba(255, 142, 83, ${pulse * 0.7})`
        : levelThree
          ? `rgba(192, 139, 227, ${pulse * 0.62})`
          : `rgba(111, 208, 198, ${pulse * 0.55})`;
      context.lineWidth = 2;
      context.beginPath();
      if (wall.axis === 'x') {
        context.moveTo(left + 3, top + 5);
        context.lineTo(left + TILE - 3, top + 5);
        context.moveTo(left + 3, top + TILE - 5);
        context.lineTo(left + TILE - 3, top + TILE - 5);
      } else {
        context.moveTo(left + 5, top + 3);
        context.lineTo(left + 5, top + TILE - 3);
        context.moveTo(left + TILE - 5, top + 3);
        context.lineTo(left + TILE - 5, top + TILE - 3);
      }
      context.stroke();

      const x = wall.x - wall.width / 2;
      const y = wall.y - wall.height / 2;
      const gradient = context.createLinearGradient(x, y, x + wall.width, y + wall.height);
      gradient.addColorStop(0, levelFour ? '#a45a39' : levelThree ? '#745284' : '#506a6c');
      gradient.addColorStop(0.52, levelFour ? '#703e2b' : levelThree ? '#503d61' : '#354b50');
      gradient.addColorStop(1, levelFour ? '#3d241c' : levelThree ? '#30263d' : '#24373e');
      context.shadowColor = levelFour
        ? 'rgba(255, 106, 57, 0.58)'
        : levelThree ? 'rgba(188, 132, 224, 0.5)' : 'rgba(102, 210, 199, 0.42)';
      context.shadowBlur = 9;
      context.fillStyle = gradient;
      context.fillRect(x, y, wall.width, wall.height);
      context.shadowBlur = 0;
      context.strokeStyle = levelFour
        ? 'rgba(255, 202, 143, 0.9)'
        : levelThree ? 'rgba(222, 186, 246, 0.82)' : 'rgba(154, 231, 216, 0.78)';
      context.lineWidth = 1.5;
      context.strokeRect(x + 2.5, y + 2.5, wall.width - 5, wall.height - 5);
      context.fillStyle = levelFour
        ? 'rgba(255, 178, 112, 0.52)'
        : levelThree ? 'rgba(220, 184, 243, 0.48)' : 'rgba(177, 231, 215, 0.45)';
      context.fillRect(x + 6, y + 6, wall.width - 12, 2);
      context.fillStyle = levelFour
        ? 'rgba(31, 12, 9, 0.55)'
        : levelThree ? 'rgba(18, 11, 25, 0.52)' : 'rgba(6, 18, 22, 0.5)';
      context.fillRect(x + 6, y + wall.height - 8, wall.width - 12, 2);
      context.strokeStyle = levelFour
        ? 'rgba(255, 162, 92, 0.58)'
        : levelThree ? 'rgba(207, 165, 232, 0.5)' : 'rgba(166, 225, 210, 0.45)';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(x + wall.width / 2, y + 10);
      context.lineTo(x + wall.width / 2 - 5, y + wall.height / 2);
      context.lineTo(x + wall.width / 2 + 4, y + wall.height - 10);
      context.stroke();
      context.restore();
    });
  }

  function drawMovingHazards(time) {
    movingHazards.forEach((hazard, index) => {
      const pulse = 0.82 + Math.sin(time * 6 + index * 2.4) * 0.12;
      const levelThree = currentLevel === 3;
      const levelFour = currentLevel === 4;
      const glow = context.createRadialGradient(
        hazard.x, hazard.y, 1, hazard.x, hazard.y, hazard.radius * 3.2
      );
      glow.addColorStop(
        0,
        levelFour
          ? `rgba(255, 113, 48, ${0.55 * pulse})`
          : levelThree
            ? `rgba(184, 118, 235, ${0.46 * pulse})`
            : `rgba(255, 117, 91, ${0.42 * pulse})`
      );
      glow.addColorStop(
        1,
        levelFour ? 'rgba(135, 47, 24, 0)' : levelThree ? 'rgba(133, 82, 181, 0)' : 'rgba(255, 86, 74, 0)'
      );
      context.fillStyle = glow;
      context.beginPath();
      context.arc(hazard.x, hazard.y, hazard.radius * 3.2, 0, Math.PI * 2);
      context.fill();

      context.save();
      context.translate(hazard.x, hazard.y);
      context.rotate(time * (index % 2 === 0 ? 1.8 : -1.5));
      context.shadowColor = levelFour
        ? 'rgba(255, 110, 63, 0.92)'
        : levelThree ? 'rgba(203, 148, 248, 0.82)' : 'rgba(255, 108, 86, 0.75)';
      context.shadowBlur = 10;
      context.strokeStyle = levelFour
        ? `rgba(255, 205, 147, ${pulse})`
        : levelThree ? `rgba(235, 211, 255, ${pulse})` : `rgba(255, 187, 142, ${pulse})`;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(0, 0, hazard.radius * 0.85, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = levelFour ? '#f0783e' : levelThree ? '#b77cdd' : '#ee795d';
      context.beginPath();
      context.moveTo(0, -hazard.radius);
      context.lineTo(hazard.radius * 0.78, 0);
      context.lineTo(0, hazard.radius);
      context.lineTo(-hazard.radius * 0.78, 0);
      context.closePath();
      context.fill();
      context.shadowBlur = 0;
      context.fillStyle = levelFour ? '#fff0c1' : levelThree ? '#f5e6ff' : '#ffe0a2';
      context.beginPath();
      context.arc(0, 0, 2.5, 0, Math.PI * 2);
      context.fill();
      context.restore();
    });
  }

  function drawTimedSectionMarkers(time) {
    LEVEL_THREE_TIMED_SECTIONS.forEach((section, index) => {
      const targetX = (section.destination.column + 0.5) * TILE;
      const targetY = (section.destination.row + 0.5) * TILE;
      context.save();

      if (timedSectionCompleted[index]) {
        context.fillStyle = 'rgba(147, 205, 166, 0.72)';
        context.beginPath();
        context.arc(targetX, targetY, 4, 0, Math.PI * 2);
        context.fill();
        context.restore();
        return;
      }

      const triggerX = (section.trigger.column + 0.5) * TILE;
      const triggerY = (section.trigger.row + 0.5) * TILE;
      const pulse = 0.7 + Math.sin(time * 4 + index) * 0.18;
      const active = activeTimedSectionIndex === index;
      context.strokeStyle = active
        ? `rgba(246, 190, 117, ${pulse})`
        : `rgba(196, 159, 221, ${pulse * 0.8})`;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(triggerX, triggerY, 8 + pulse * 2, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = active
        ? 'rgba(246, 190, 117, 0.2)'
        : 'rgba(196, 159, 221, 0.16)';
      context.fill();

      context.strokeStyle = `rgba(221, 188, 239, ${pulse})`;
      context.beginPath();
      context.moveTo(targetX, targetY - 7);
      context.lineTo(targetX + 7, targetY);
      context.lineTo(targetX, targetY + 7);
      context.lineTo(targetX - 7, targetY);
      context.closePath();
      context.stroke();
      context.restore();
    });
  }

  function drawFlame(x, y, time, scale) {
    const flicker = 0.9 + Math.sin(time * 9 + x) * 0.08 + Math.sin(time * 16 + y) * 0.04;
    context.save();
    context.translate(x, y);
    context.scale(scale * flicker, scale * flicker);
    const glow = context.createRadialGradient(0, -3, 1, 0, -3, 23);
    glow.addColorStop(0, 'rgba(255, 195, 112, 0.5)');
    glow.addColorStop(1, 'rgba(255, 160, 76, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(0, -3, 23, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#df9b53';
    context.beginPath();
    context.moveTo(-6, 8);
    context.quadraticCurveTo(-9, -1, 0, -12);
    context.quadraticCurveTo(8, -3, 6, 8);
    context.quadraticCurveTo(0, 13, -6, 8);
    context.fill();
    context.fillStyle = '#ffe0a2';
    context.beginPath();
    context.moveTo(-2, 7);
    context.quadraticCurveTo(-4, 1, 1, -6);
    context.quadraticCurveTo(5, 1, 3, 7);
    context.fill();
    context.restore();
  }

  function drawCharacterFrame(frame, time) {
    const spriteContext = characterSpriteSheet.getContext('2d');
    const originX = frame * SPRITE_FRAME_WIDTH;
    const isIdle = frame < 2;
    const isRunning = frame >= 6;
    const cycle = isIdle ? 0 : (frame - (isRunning ? 6 : 2));
    const stride = isIdle ? 0 : Math.sin((cycle / 4) * Math.PI * 2);
    const bounce = isIdle
      ? Math.sin(time * 2.8 + frame * Math.PI) * 0.6
      : Math.sin((cycle / 4) * Math.PI * 4) * (isRunning ? 1.8 : 1);
    const legSwing = stride * (isRunning ? 4 : 2.5);
    const legLift = Math.abs(stride) * (isRunning ? 2 : 1);
    const lean = isRunning ? 1 : 0;

    spriteContext.save();
    spriteContext.translate(originX, 0);
    spriteContext.clearRect(0, 0, SPRITE_FRAME_WIDTH, SPRITE_FRAME_HEIGHT);
    spriteContext.translate(20 + lean, bounce);
    spriteContext.imageSmoothingEnabled = false;

    spriteContext.fillStyle = 'rgba(0, 0, 0, 0.42)';
    spriteContext.beginPath();
    spriteContext.ellipse(0, 43, 12, 3.5, 0, 0, Math.PI * 2);
    spriteContext.fill();

    spriteContext.fillStyle = '#202730';
    spriteContext.beginPath();
    spriteContext.roundRect(-7 - legSwing, 29 + legLift, 6, 12 - legLift, 2);
    spriteContext.roundRect(1 + legSwing, 29 + (2 - legLift), 6, 10 + legLift, 2);
    spriteContext.fill();
    spriteContext.fillStyle = '#c9824b';
    spriteContext.beginPath();
    spriteContext.ellipse(-5 - legSwing, 40, 4.5, 2.5, -0.12, 0, Math.PI * 2);
    spriteContext.ellipse(4 + legSwing, 40, 4.5, 2.5, 0.12, 0, Math.PI * 2);
    spriteContext.fill();

    spriteContext.fillStyle = '#273b3b';
    spriteContext.strokeStyle = '#172328';
    spriteContext.lineWidth = 2;
    spriteContext.beginPath();
    spriteContext.moveTo(-11, 23);
    spriteContext.quadraticCurveTo(-10, 18, -5, 18);
    spriteContext.lineTo(6, 18);
    spriteContext.quadraticCurveTo(11, 20, 10, 27);
    spriteContext.lineTo(8, 34);
    spriteContext.quadraticCurveTo(0, 38, -9, 34);
    spriteContext.closePath();
    spriteContext.fill();
    spriteContext.stroke();

    spriteContext.fillStyle = '#5c8778';
    spriteContext.beginPath();
    spriteContext.moveTo(-8, 20);
    spriteContext.lineTo(0, 23);
    spriteContext.lineTo(8, 20);
    spriteContext.lineTo(6, 29);
    spriteContext.lineTo(0, 32);
    spriteContext.lineTo(-7, 28);
    spriteContext.closePath();
    spriteContext.fill();

    spriteContext.strokeStyle = '#273b3b';
    spriteContext.lineWidth = 4;
    spriteContext.lineCap = 'round';
    spriteContext.beginPath();
    spriteContext.moveTo(-8, 22);
    spriteContext.lineTo(-11 + stride * (isRunning ? 2 : 1), 29);
    spriteContext.stroke();
    spriteContext.strokeStyle = '#d29255';
    spriteContext.lineWidth = 1.5;
    spriteContext.beginPath();
    spriteContext.moveTo(-11 + stride * (isRunning ? 2 : 1), 29);
    spriteContext.lineTo(-11 + stride * (isRunning ? 2 : 1), 33);
    spriteContext.stroke();

    spriteContext.fillStyle = '#c9824b';
    spriteContext.strokeStyle = '#172328';
    spriteContext.lineWidth = 2;
    spriteContext.beginPath();
    spriteContext.moveTo(-10, 13);
    spriteContext.lineTo(-9, 8);
    spriteContext.quadraticCurveTo(-7, 1, 0, 1);
    spriteContext.quadraticCurveTo(9, 2, 10, 10);
    spriteContext.lineTo(9, 16);
    spriteContext.quadraticCurveTo(6, 21, 0, 21);
    spriteContext.quadraticCurveTo(-8, 20, -10, 13);
    spriteContext.closePath();
    spriteContext.fill();
    spriteContext.stroke();

    spriteContext.fillStyle = '#f1d6ae';
    spriteContext.beginPath();
    spriteContext.ellipse(0, 12, 5.5, 6, 0, 0, Math.PI * 2);
    spriteContext.fill();
    spriteContext.fillStyle = '#3a3030';
    spriteContext.beginPath();
    spriteContext.arc(2, 11, 1, 0, Math.PI * 2);
    spriteContext.fill();
    spriteContext.fillStyle = '#efbd75';
    spriteContext.fillRect(-6, 16, 12, 2);

    const lanternBounce = isIdle ? Math.sin(time * 2.8 + frame * Math.PI) * 0.5 : stride * 1.5;
    spriteContext.strokeStyle = '#d7a65f';
    spriteContext.lineWidth = 1.5;
    spriteContext.beginPath();
    spriteContext.moveTo(8, 22);
    spriteContext.lineTo(11, 29 + lanternBounce);
    spriteContext.stroke();
    spriteContext.fillStyle = 'rgba(238, 166, 83, 0.2)';
    spriteContext.beginPath();
    spriteContext.arc(12, 33 + lanternBounce, 7, 0, Math.PI * 2);
    spriteContext.fill();
    spriteContext.fillStyle = '#e4a052';
    spriteContext.fillRect(9, 30 + lanternBounce, 6, 7);
    spriteContext.fillStyle = '#ffdf9c';
    spriteContext.beginPath();
    spriteContext.moveTo(10, 34 + lanternBounce);
    spriteContext.quadraticCurveTo(9, 30 + lanternBounce, 12, 28 + lanternBounce);
    spriteContext.quadraticCurveTo(15, 32 + lanternBounce, 13, 34 + lanternBounce);
    spriteContext.fill();
    spriteContext.restore();
  }

  function createCharacterSpriteSheet() {
    for (let frame = 0; frame < SPRITE_FRAME_COUNT; frame += 1) {
      drawCharacterFrame(frame, frame * 0.35);
    }
  }

  function drawPlayer(time, lightRadius, lightIntensity) {
    let frame;
    if (!player.moving) {
      frame = Math.floor(time * 2.2) % 2;
    } else if (player.running) {
      frame = 6 + Math.floor(time * 12) % 4;
    } else {
      frame = 2 + Math.floor(time * 8) % 4;
    }

    if (lightIntensity > 0) {
      const glowRadius = lightRadius * 0.58;
      const glow = context.createRadialGradient(player.x, player.y, 3, player.x, player.y, glowRadius);
      glow.addColorStop(0, `rgba(243, 175, 99, ${0.08 + lightIntensity * 0.14})`);
      glow.addColorStop(1, 'rgba(243, 175, 99, 0)');
      context.fillStyle = glow;
      context.beginPath();
      context.arc(player.x, player.y, glowRadius, 0, Math.PI * 2);
      context.fill();
    }

    context.save();
    context.translate(player.x, player.y);
    if (player.facingLeft) context.scale(-1, 1);
    context.drawImage(
      characterSpriteSheet,
      frame * SPRITE_FRAME_WIDTH,
      0,
      SPRITE_FRAME_WIDTH,
      SPRITE_FRAME_HEIGHT,
      -SPRITE_WIDTH / 2,
      -SPRITE_HEIGHT / 2,
      SPRITE_WIDTH,
      SPRITE_HEIGHT
    );
    context.restore();
  }

  function drawExit(time) {
    const open = collectedCount === flameCount;
    const pulse = 0.72 + Math.sin(time * 3) * 0.15;
    context.save();
    context.translate(exit.x, exit.y);
    const glow = context.createRadialGradient(0, 0, 3, 0, 0, 48);
    glow.addColorStop(0, open ? `rgba(127, 207, 165, ${0.4 * pulse})` : `rgba(243, 181, 100, ${0.34 * pulse})`);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(0, 0, 48, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = open ? '#91cba1' : '#e1a15b';
    context.lineWidth = 2;
    context.strokeRect(-11, -18, 22, 36);
    context.fillStyle = open ? '#8ac89b' : '#ffcf83';
    context.beginPath();
    context.arc(5, 1, 1.7, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawHud() {
    const levelTwo = currentLevel === 2;
    const levelThree = currentLevel === 3;
    const levelFour = currentLevel === 4;
    const advancedLevel = currentLevel >= 2;
    const hudHeight = levelTwo ? 96 : (levelThree || levelFour) ? 108 : 62;
    context.fillStyle = 'rgba(7, 9, 13, 0.78)';
    context.fillRect(22, 48, 274, hudHeight);
    context.strokeStyle = 'rgba(219, 211, 195, 0.12)';
    context.strokeRect(22.5, 48.5, 273, hudHeight - 1);
    context.font = '10px "DM Mono", monospace';
    context.textAlign = 'left';
    const fuelRatio = candleFuel / maxCandleFuel;
    const lowFuelThreshold = levelThree
      ? LEVEL_THREE_LOW_FUEL_WARNING_SECONDS
      : levelFour ? LEVEL_FOUR_LOW_FUEL_WARNING_SECONDS : LOW_FUEL_WARNING_SECONDS;
    const criticalFuelThreshold = levelThree
      ? LEVEL_THREE_CRITICAL_FUEL_SECONDS
      : levelFour ? LEVEL_FOUR_CRITICAL_FUEL_SECONDS : CRITICAL_FUEL_SECONDS;
    const lowFuel = advancedLevel && candleFuel <= lowFuelThreshold;
    const fuelTime = formatTime(candleFuel);
    const warningPulse = 0.72 + (Math.sin(elapsed * 8) + 1) * 0.14;
    const fuelWarningColor = candleFuel <= criticalFuelThreshold
      ? `rgba(238, 120, 103, ${warningPulse})`
      : `rgba(240, 140, 98, ${warningPulse})`;
    context.fillStyle = lowFuel ? fuelWarningColor : '#a4a8ae';
    context.fillText(lowFuel ? 'LOW CANDLE FUEL' : 'CANDLE FUEL', 34, 64);
    context.textAlign = 'right';
    context.fillStyle = advancedLevel && candleFuel <= criticalFuelThreshold
      ? '#ee7867'
      : lowFuel ? '#f08c62' : fuelRatio <= 0.2 ? '#ee7867' : '#e1a15b';
    context.font = '11px "DM Mono", monospace';
    context.fillText(fuelTime, 284, 64);

    const barX = 34;
    const barY = 72;
    const barWidth = 250;
    context.fillStyle = 'rgba(217, 221, 226, 0.12)';
    context.fillRect(barX, barY, barWidth, 7);
    if (fuelRatio > 0) {
      const fuelGradient = context.createLinearGradient(barX, barY, barX + barWidth, barY);
      fuelGradient.addColorStop(0, lowFuel || fuelRatio <= 0.2 ? '#d95f51' : '#d58a48');
      fuelGradient.addColorStop(1, lowFuel || fuelRatio <= 0.2 ? '#f08c62' : '#f5cb79');
      context.fillStyle = fuelGradient;
      context.fillRect(barX, barY, barWidth * fuelRatio, 7);
    }

    context.textAlign = 'left';
    context.fillStyle = '#a4a8ae';
    context.font = '9px "DM Mono", monospace';
    context.fillText(`FLAMES ${collectedCount}/${flameCount}`, 34, 98);
    for (let index = 0; index < flameCount; index += 1) {
      const x = 178 + index * 19;
      context.beginPath();
      context.arc(x, 95, 4, 0, Math.PI * 2);
      context.fillStyle = index < collectedCount ? '#e9a85d' : 'rgba(211, 215, 221, 0.16)';
      context.fill();
      if (index < collectedCount) {
        context.beginPath();
        context.arc(x, 95, 7, 0, Math.PI * 2);
        context.fillStyle = 'rgba(233, 168, 93, 0.12)';
        context.fill();
      }
    }

    if (levelTwo) {
      context.textAlign = 'left';
      context.font = '9px "DM Mono", monospace';
      context.fillStyle = '#a4a8ae';
      context.fillText('MAZE TIMER', 34, 128);
      context.textAlign = 'right';
      context.font = '12px "DM Mono", monospace';
      const timerIsLow = levelTimeRemaining <= 20;
      context.fillStyle = timerIsLow && Math.floor(elapsed * 4) % 2 === 0
        ? '#f08c62'
        : timerIsLow ? '#ee7867' : '#f0d39a';
      context.fillText(formatTime(levelTimeRemaining), 284, 128);
    }

    if (levelFour) {
      const timerIsLow = levelTimeRemaining <= 20;
      const timerIsCritical = levelTimeRemaining <= 10;
      context.fillStyle = 'rgba(7, 9, 13, 0.82)';
      context.fillRect(792, 48, 146, 44);
      context.strokeStyle = timerIsLow
        ? 'rgba(238, 120, 103, 0.38)'
        : 'rgba(219, 211, 195, 0.12)';
      context.strokeRect(792.5, 48.5, 145, 43);
      context.textAlign = 'left';
      context.font = '9px "DM Mono", monospace';
      context.fillStyle = timerIsLow ? '#f08c62' : '#a4a8ae';
      context.fillText('CRUCIBLE DEADLINE', 804, 64);
      context.textAlign = 'right';
      context.font = '13px "DM Mono", monospace';
      context.fillStyle = timerIsCritical && Math.floor(elapsed * 5) % 2 === 0
        ? '#f08c62'
        : timerIsCritical ? '#ee7867' : timerIsLow ? '#f0b37b' : '#f0d39a';
      context.fillText(formatTime(levelTimeRemaining), 926, 82);
    }

    if (levelThree || levelFour) {
      const lightStatus = candleFuel <= criticalFuelThreshold
        ? 'LIGHT: CRITICAL'
        : lowFuel ? 'LIGHT: SHRINKING' : 'LIGHT: STEADY';
      context.textAlign = 'left';
      context.font = '9px "DM Mono", monospace';
      context.fillStyle = candleFuel <= criticalFuelThreshold
        ? '#ee7867'
        : lowFuel ? '#f08c62' : levelFour ? '#e5a078' : '#bcabd0';
      context.fillText(lightStatus, 34, 120);
      context.textAlign = 'right';
      context.fillStyle = levelFour ? '#e5a078' : '#c1afcf';
      if (levelThree) {
        context.fillText(
          checkpoint.flameIndex > 0
            ? `RESPAWN · FLAME ${checkpoint.flameIndex}/${flameCount}`
            : 'RESPAWN · START',
          284,
          120
        );

        const completedSections = timedSectionCompleted.filter(Boolean).length;
        const activeSection = activeTimedSectionIndex >= 0
          ? LEVEL_THREE_TIMED_SECTIONS[activeTimedSectionIndex]
          : null;
        const sectionUrgent = activeSection && timedSectionRemaining <= 4;
        context.textAlign = 'left';
        context.fillStyle = sectionUrgent && Math.floor(elapsed * 6) % 2 === 0
          ? '#ee7867'
          : sectionUrgent ? '#f08c62' : '#c1afcf';
        context.fillText(
          activeSection ? `${activeSection.name} · CROSS GATE` : `SIGIL TRIALS ${completedSections}/${LEVEL_THREE_TIMED_SECTIONS.length}`,
          34,
          140
        );
        context.textAlign = 'right';
        context.fillStyle = sectionUrgent ? '#ee7867' : '#f0d39a';
        context.fillText(
          activeSection ? formatTime(timedSectionRemaining) : 'STEP ON AMETHYST MARK',
          284,
          140
        );
      } else {
        context.fillText('SHUTTERS SHIFT', 284, 120);
        context.textAlign = 'left';
        context.fillStyle = '#e5a078';
        context.fillText('FOUNDRY SECTORS · 4', 34, 140);
        context.textAlign = 'right';
        context.fillText('SIX FLAMES TO UNSEAL EXIT', 284, 140);
      }
    }

    if (lowFuel && state === 'playing') {
      context.textAlign = 'center';
      context.font = '10px "DM Mono", monospace';
      context.fillStyle = candleFuel <= criticalFuelThreshold ? '#ee7867' : '#f0b37b';
      context.fillText(
        candleFuel <= criticalFuelThreshold ? 'CANDLE FADING · FIND A FLAME' : 'LOW CANDLE · FIND A FLAME',
        canvas.width / 2,
        42
      );
    }

    context.textAlign = 'right';
    context.font = '9px "DM Mono", monospace';
    context.fillStyle = collectedCount === flameCount ? '#9ed3aa' : 'rgba(206, 208, 212, 0.55)';
    context.fillText(collectedCount === flameCount ? 'EXIT UNSEALED' : 'EXIT SEALED', 938, canvas.height - 16);
    if (currentLevel === 2) {
      context.textAlign = 'left';
      context.fillStyle = 'rgba(130, 202, 195, 0.82)';
      context.fillText('PATROL WISPS + SHIFTING WALLS · WATCH FOR GAPS', 22, canvas.height - 16);
    } else if (levelThree) {
      context.textAlign = 'left';
      context.fillStyle = 'rgba(194, 154, 216, 0.82)';
      context.fillText('SLIDING SIGILS + VEILED SHADES · TIME YOUR PASSAGE', 22, canvas.height - 16);
    } else if (levelFour) {
      context.textAlign = 'left';
      context.fillStyle = 'rgba(237, 135, 85, 0.84)';
      context.fillText('STAGGERED SHUTTERS · LOOPING + SWEEPING FURNACE WISPS', 22, canvas.height - 16);
    }
    if (message && elapsed < messageUntil) {
      context.textAlign = 'center';
      context.font = '10px "DM Mono", monospace';
      context.fillStyle = '#f3d09e';
      context.fillText(message, canvas.width / 2, levelThree || levelFour ? 170 : lowFuel ? 61 : 42);
    }
    context.textAlign = 'left';
  }

  function formatTime(seconds) {
    const wholeSeconds = Math.ceil(seconds);
    return `${String(Math.floor(wholeSeconds / 60)).padStart(2, '0')}:${String(wholeSeconds % 60).padStart(2, '0')}`;
  }

  function drawMotes(time) {
    motes.forEach((mote) => {
      const alpha = 0.11 + (Math.sin(time * 1.4 + mote.phase) + 1) * 0.09;
      context.fillStyle = currentLevel === 4
        ? `rgba(255, 131, 77, ${alpha})`
        : `rgba(212, 189, 153, ${alpha})`;
      context.beginPath();
      context.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
      context.fill();
    });
  }

  function drawLevelThreeDarkness(radius, fuelRatio, flicker) {
    if (fuelRatio <= 0) {
      context.fillStyle = 'rgba(5, 4, 10, 0.99)';
      context.fillRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const centerLight = 0.98 * (0.68 + fuelRatio * 0.3) * flicker;
    const darkness = context.createRadialGradient(
      player.x, player.y, radius * 0.06,
      player.x, player.y, radius
    );
    darkness.addColorStop(0, `rgba(5, 4, 10, ${1 - centerLight})`);
    darkness.addColorStop(0.12, `rgba(5, 4, 10, ${0.08 + (1 - centerLight) * 0.65})`);
    darkness.addColorStop(0.4, 'rgba(5, 4, 10, 0.52)');
    darkness.addColorStop(0.72, 'rgba(5, 4, 10, 0.88)');
    darkness.addColorStop(1, 'rgba(5, 4, 10, 0.99)');
    context.fillStyle = darkness;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  function drawOverlay(title, subtitle, prompt) {
    context.fillStyle = 'rgba(6, 8, 12, 0.58)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.textAlign = 'center';
    context.fillStyle = '#e9a85d';
    context.font = '10px "DM Mono", monospace';
    const levelHeading = currentLevel === 1
      ? 'LEVEL 1 · TUTORIAL'
      : currentLevel === 2 ? 'LEVEL 2 · THE DEEP HOLLOW'
        : currentLevel === 3 ? 'LEVEL 3 · THE VEIL ARCHIVES'
          : 'LEVEL 4 · THE CINDER CRUCIBLE';
    const overlayHeading = state === 'intro'
      ? levelHeading
      : state === 'level3Unlocked'
        ? 'LEVEL 03 · UNLOCKED'
        : currentLevel === 3 && levelFourUnlocked
          ? 'LEVEL 04 · UNLOCKED'
          : currentLevel === 4 ? 'LEVEL 04 · FINAL DESCENT' : `LEVEL ${currentLevel} · CANDLE RUN`;
    context.fillText(overlayHeading, canvas.width / 2, 239);
    context.fillStyle = '#f0efea';
    context.font = '600 38px Manrope, sans-serif';
    context.fillText(title, canvas.width / 2, 291);
    context.fillStyle = '#a4a7ad';
    context.font = '14px "DM Sans", sans-serif';
    context.fillText(subtitle, canvas.width / 2, 324);
    context.fillStyle = '#e5ad6c';
    context.font = '11px "DM Mono", monospace';
    context.fillText(prompt, canvas.width / 2, 376);
    if (state === 'intro') {
      context.fillStyle = 'rgba(210, 213, 217, 0.63)';
      context.font = '10px "DM Mono", monospace';
      const instructions = currentLevel === 1
        ? [
            'MOVE: WASD / ARROW KEYS  ·  RUN: HOLD SHIFT',
            'CARRY YOUR CANDLE — ITS LIGHT FOLLOWS YOU',
            'FUEL DRAINS OVER TIME — COLLECT TWO FLAMES TO REFILL',
            'FIND BOTH FLAMES, THEN FOLLOW THE LIGHT TO THE EXIT'
          ]
        : currentLevel === 2 ? [
            'MOVE: WASD / ARROW KEYS  ·  RUN: HOLD SHIFT',
            'CARRY YOUR CANDLE — ITS LIGHT FLICKERS AS FUEL RUNS LOW',
            'FUEL DRAINS OVER TIME — COLLECT FOUR FLAMES TO REFILL',
            'LOW-FUEL WARNING AT 00:18 — FIND THE NEXT FLAME',
            'MAZE TIMER: REACH THE EXIT BEFORE 03:00',
            'STONE WALL SECTIONS SHIFT BOTH WAYS — WAIT FOR SAFE GAPS',
            'PATROL WISPS FOLLOW FIXED ROUTES — AVOID THEIR GLOW',
            'FOLLOW THE FLAMES THROUGH LOOPS AND DEAD ENDS TO THE EXIT'
          ] : currentLevel === 3 ? [
            'MOVE: WASD / ARROW KEYS  ·  RUN: HOLD SHIFT',
            'FIVE FLAMES REFUEL YOU AND SET CHECKPOINTS',
            'SOME WALLS HIDE PASSAGES — LET YOUR LIGHT REVEAL THEM',
            'FOLLOW THE AMETHYST MARKS THROUGH SECRET SHORTCUTS',
            'ROAMING SHADES LOOP, SWEEP AND TURN THROUGH THE CORRIDORS',
            'GATES SHIFT; AMETHYST SIGILS START 13-SECOND TRIALS',
            'LIGHT FADES AND REACH SHRINKS AS CANDLE FUEL RUNS LOW',
            'COLLECT EVERY FLAME TO UNSEAL THE EXIT'
          ] : [
            'MOVE: WASD / ARROW KEYS  ·  RUN: HOLD SHIFT',
            `START ${formatTime(LEVELS[4].startingFuel)} · FLAMES ADD UP TO ${formatTime(LEVELS[4].flameFuelBonus)} EACH`,
            `STRICT COUNTDOWN ${formatTime(LEVEL_FOUR_TIME_LIMIT)} · FIND SIX FLAMES, THEN EXIT`,
            'FOUR FORGE SECTORS CONNECT THROUGH A TIGHT, TWISTING MAZE',
            'EMBER CRACKS MARK HIDDEN ASHWAYS — MOVE CLOSE TO REVEAL THEM',
            'FIVE SHUTTERS SLIDE — THEIR TEMPORARY PASSAGES CHANGE ON A CYCLE',
            'WISPS LOOP, SWEEP AND TURN THROUGH NARROW CROSSINGS',
            'LOW FUEL AT 00:07 · CRITICAL AT 00:02 — LIGHT SHRINKS + FLICKERS'
          ];
      instructions.forEach((instruction, index) => {
        context.fillText(instruction, canvas.width / 2, 411 + index * 24);
      });
    }
    context.textAlign = 'left';
  }

  function draw() {
    syncMainMenuOverlay();
    syncVictoryOverlay();
    continueButton.hidden = !(
      state === 'won' && currentLevel === 2 && !levelThreeUnlocked
    );
    const time = elapsed;
    const fuelRatio = candleFuel / maxCandleFuel;
    const advancedLevel = currentLevel >= 2;
    const levelThreeOrFour = currentLevel === 3 || currentLevel === 4;
    const shouldFlicker = advancedLevel && (
      currentLevel === 3
        ? candleFuel <= LEVEL_THREE_LOW_FUEL_WARNING_SECONDS
        : currentLevel === 4
          ? candleFuel <= LEVEL_FOUR_LOW_FUEL_WARNING_SECONDS
          : fuelRatio <= 0.35
    );
    const lightFlicker = shouldFlicker
      ? currentLevel === 4
        ? 0.62 + 0.38 * (
            (Math.sin(elapsed * 17) + Math.sin(elapsed * 29) * 0.35 + 1.35) / 2.7
          )
        : 0.78 + 0.22 * ((Math.sin(elapsed * 18) + 1) / 2)
      : 1;
    const lightIntensity = fuelRatio * lightFlicker;
    const lightRadius = currentLevel === 4
      ? fuelRatio > 0
        ? (LEVEL_FOUR_MIN_LIGHT_RADIUS +
          fuelRatio * (LEVEL_FOUR_MAX_LIGHT_RADIUS - LEVEL_FOUR_MIN_LIGHT_RADIUS)) * lightFlicker
        : 1
      : currentLevel === 3
      ? (fuelRatio > 0 ? (92 + fuelRatio * 163) * lightFlicker : 1)
      : Math.max(1, lightIntensity * 255);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#0d1016';
    context.fillRect(0, 0, canvas.width, canvas.height);

    for (let row = 0; row < ROWS; row += 1) {
      for (let column = 0; column < COLUMNS; column += 1) {
        const hiddenRouteKey = `${column},${row}`;
        const isHiddenRoute = hiddenRouteCells.has(hiddenRouteKey);
        const hiddenRouteRevealed = isHiddenRoute &&
          Math.hypot(
            player.x - (column + 0.5) * TILE,
            player.y - (row + 0.5) * TILE
          ) < (levelThreeOrFour ? lightRadius * 0.9 : 176);
        if (maze[row][column] === 1 || (isHiddenRoute && !hiddenRouteRevealed)) {
          drawWall(column, row);
        } else {
          drawFloor(column, row);
          if (hiddenRouteRevealed) drawHiddenRoute(column, row);
        }
      }
    }

    drawMotes(time);

    if (levelThreeOrFour) {
      drawShiftingWalls(time);
      drawMovingHazards(time);
      drawExit(time);
      flames.forEach((flame) => {
        if (!flame.collected) drawFlame(flame.x, flame.y, time, 1);
      });
      if (currentLevel === 3) drawTimedSectionMarkers(time);
      drawLevelThreeDarkness(lightRadius, fuelRatio, lightFlicker);
    } else {
      const advancedLightFade = advancedLevel ? 1 - lightIntensity : 0;
      const darkness = context.createRadialGradient(
        player.x,
        player.y,
        lightRadius * 0.18,
        player.x,
        player.y,
        lightRadius
      );
      darkness.addColorStop(0, `rgba(5, 7, 11, ${advancedLightFade * 0.44})`);
      darkness.addColorStop(0.62, `rgba(5, 7, 11, ${0.18 + advancedLightFade * 0.32})`);
      darkness.addColorStop(1, 'rgba(5, 7, 11, 0.86)');
      context.fillStyle = darkness;
      context.fillRect(0, 0, canvas.width, canvas.height);

      drawShiftingWalls(time);
      drawMovingHazards(time);
      drawExit(time);
      flames.forEach((flame) => {
        if (!flame.collected) drawFlame(flame.x, flame.y, time, 1);
      });
    }

    drawPlayer(time, lightRadius, lightIntensity);
    drawHud();

    if (state === 'intro') {
      const level = LEVELS[currentLevel];
      drawOverlay(level.title, level.description, 'PRESS ENTER OR CLICK TO BEGIN');
    } else if (state === 'won') {
      if (currentLevel === 1) {
        drawOverlay('Level 1 Complete!', 'You found both flames and reached the exit.', 'PRESS ENTER OR CLICK FOR LEVEL 2');
      } else if (currentLevel === 2 && levelThreeUnlocked) {
        drawOverlay('Level 2 Complete!', 'The Veil Archives are open.', 'PRESS ENTER OR CLICK TO ENTER LEVEL 3');
      } else if (currentLevel === 2) {
        drawOverlay('Level 2 Complete!', 'All four flames found. The Deep Hollow is behind you.', 'CONTINUE TO UNLOCK LEVEL 03');
      } else if (currentLevel === 3) {
        drawOverlay('Level 3 Complete!', 'The Veil Archives are clear. Level 4 is unlocked.', 'PRESS ENTER OR CLICK TO ENTER LEVEL 4');
      } else {
        drawOverlay('Candle Run Complete!', 'You mastered the Cinder Crucible and carried the last light home.', 'PRESS ENTER OR CLICK TO REPLAY THE FINAL LEVEL');
      }
    } else if (state === 'level3Unlocked') {
      drawOverlay('Level 3 Unlocked!', 'The Veil Archives are ready to explore.', 'PRESS ENTER OR CLICK TO BEGIN LEVEL 3');
    } else if (state === 'lost') {
      drawOverlay('The candle went out.', 'The maze has swallowed the light.', 'PRESS ENTER OR CLICK TO RETRY THIS LEVEL');
    } else if (state === 'timeup') {
      if (currentLevel === 4) {
        drawOverlay(
          'The Crucible sealed.',
          `The ${formatTime(LEVEL_FOUR_TIME_LIMIT)} countdown ended before you escaped.`,
          'PRESS ENTER OR CLICK TO RETRY THE FINAL LEVEL'
        );
      } else {
        drawOverlay('Time is up.', 'The Deep Hollow sealed before you reached the exit.', 'PRESS ENTER OR CLICK TO TRY LEVEL 2 AGAIN');
      }
    }
  }

  function continueFromOverlay() {
    if (state === 'victory') {
      restartCampaign();
      return;
    }
    if (state === 'won') {
      if (currentLevel === 1) {
        loadLevel(2);
      } else if (currentLevel === 2 && !levelThreeUnlocked) {
        unlockLevelThree();
      } else if (currentLevel === 3 && levelFourUnlocked) {
        loadLevel(4);
      } else if (currentLevel === 2) {
        loadLevel(3);
      } else if (currentLevel === 3 || currentLevel === 4) {
        loadLevel(currentLevel);
      }
      return;
    }
    if (state === 'lost') {
      loadLevel(currentLevel);
      startGame();
      return;
    }
    if (state === 'timeup') {
      loadLevel(currentLevel === 4 ? 4 : 2);
      startGame();
      return;
    }
    if (state === 'level3Unlocked') {
      loadLevel(3);
      return;
    }
    startGame();
  }

  function unlockLevelThree() {
    if (state !== 'won' || currentLevel !== 2 || levelThreeUnlocked) return;
    levelThreeUnlocked = true;
    state = 'level3Unlocked';
    levelLabel.textContent = 'LEVEL 03 · UNLOCKED';
    playSound('click');
    draw();
  }

  function loop(timestamp) {
    const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, 0.05) : 0;
    lastFrame = timestamp;
    if (state === 'playing') update(delta);
    else elapsed += delta;
    draw();
    requestAnimationFrame(loop);
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (event.key === 'Escape') {
      event.preventDefault();
      if (state === 'menu') resumeFromMenu();
      else openMainMenu();
      return;
    }
    if (MOVEMENT_KEYS.has(key)) event.preventDefault();
    if (event.key === 'Enter' && state === 'menu') {
      if (event.target === document.body) {
        event.preventDefault();
        startSelectedLevel();
      }
      return;
    }
    if (event.key === 'Enter' && state !== 'playing') {
      event.preventDefault();
      continueFromOverlay();
      return;
    }
    if (MOVEMENT_KEYS.has(key) || key === 'shift') keysDown.add(key);
    if (state === 'intro' && MOVEMENT_KEYS.has(key)) startGame();
  });

  window.addEventListener('keyup', (event) => keysDown.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keysDown.clear());
  canvas.addEventListener('click', continueFromOverlay);
  menuButton.addEventListener('click', () => {
    if (state === 'menu') resumeFromMenu();
    else openMainMenu();
  });
  soundToggleButton.addEventListener('click', () => {
    if (!audioSupported) return;
    soundEnabled = !soundEnabled;
    updateSoundControl();
    if (soundEnabled) playSound('click');
  });
  menuStartButton.addEventListener('click', startSelectedLevel);
  menuResumeButton.addEventListener('click', resumeFromMenu);
  continueButton.addEventListener('click', (event) => {
    event.stopPropagation();
    unlockLevelThree();
  });
  victoryRestartButton.addEventListener('click', restartCampaign);
  restartButton.addEventListener('click', () => {
    playSound('click');
    resetGame();
  });

  createCharacterSpriteSheet();
  loadLevel(1);
  state = 'menu';
  renderMainMenu();
  updateSoundControl();
  draw();
  requestAnimationFrame(loop);
})();