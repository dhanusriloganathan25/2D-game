(() => {
  const canvas = document.getElementById('game-canvas');
  const context = canvas.getContext('2d');
  const restartButton = document.getElementById('restart-button');

  const TILE = 40;
  const COLUMNS = 24;
  const ROWS = 15;
  const FLAME_COUNT = 5;
  const MAX_CANDLE_FUEL = 90;
  const STARTING_CANDLE_FUEL = 60;
  const FLAME_FUEL_BONUS = 16;
  const SPRITE_FRAME_WIDTH = 40;
  const SPRITE_FRAME_HEIGHT = 48;
  const SPRITE_FRAME_COUNT = 10;
  const SPRITE_WIDTH = 32;
  const SPRITE_HEIGHT = 40;
  // Match the visible sprite silhouette without including transparent frame padding.
  const HITBOX_HALF_WIDTH = 13;
  const HITBOX_HALF_HEIGHT = 17;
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
  const flames = [
    { column: 5, row: 1 },
    { column: 11, row: 3 },
    { column: 19, row: 5 },
    { column: 9, row: 9 },
    { column: 17, row: 11 }
  ].map((flame) => ({
    x: (flame.column + 0.5) * TILE,
    y: (flame.row + 0.5) * TILE,
    collected: false
  }));
  const exit = { x: 22.5 * TILE, y: 1.5 * TILE };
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
  const motes = Array.from({ length: 60 }, (_, index) => ({
    x: ((index * 167 + 41) % 937) + 10,
    y: ((index * 293 + 83) % 577) + 10,
    phase: index * 1.73,
    size: index % 5 === 0 ? 1.5 : 0.8
  }));
  let state = 'intro';
  let lastFrame = 0;
  let elapsed = 0;
  let collectedCount = 0;
  let candleFuel = STARTING_CANDLE_FUEL;
  let message = '';
  let messageUntil = 0;

  function makeMaze() {
    let seed = 80417;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const carve = (column, row) => {
      maze[row][column] = 0;
    };
    const visited = new Set();
    const start = { column: 0, row: 5 };
    const stack = [start];
    visited.add('0,5');
    carve(1 + start.column * 2, 1 + start.row * 2);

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
      for (let column = 1; column <= 3; column += 1) {
        carve(column, row);
      }
    }
    carve(22, 1);
    carve(23, 1);
  }

  function resetGame() {
    player.x = 2 * TILE;
    player.y = 11.5 * TILE;
    player.moving = false;
    player.running = false;
    player.facingLeft = false;
    collectedCount = 0;
    candleFuel = STARTING_CANDLE_FUEL;
    elapsed = 0;
    message = '';
    flames.forEach((flame) => { flame.collected = false; });
    keysDown.clear();
    state = 'intro';
    draw();
  }

  function startGame() {
    if (state === 'intro') {
      state = 'playing';
      lastFrame = 0;
    }
  }

  function isWall(column, row) {
    if (row < 0 || row >= ROWS || column < 0 || column >= COLUMNS) return true;
    return maze[row][column] === 1;
  }

  function canOccupy(x, y) {
    if (
      x - SPRITE_WIDTH / 2 < 0 ||
      y - SPRITE_HEIGHT / 2 < 0 ||
      x + SPRITE_WIDTH / 2 > canvas.width ||
      y + SPRITE_HEIGHT / 2 > canvas.height
    ) return false;

    const left = x - HITBOX_HALF_WIDTH;
    const right = x + HITBOX_HALF_WIDTH;
    const top = y + HITBOX_OFFSET_Y - HITBOX_HALF_HEIGHT;
    const bottom = y + HITBOX_OFFSET_Y + HITBOX_HALF_HEIGHT;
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

  function update(delta) {
    elapsed += delta;
    candleFuel = Math.max(0, candleFuel - delta);
    movePlayer(delta);

    flames.forEach((flame) => {
      if (!flame.collected && Math.hypot(player.x - flame.x, player.y - flame.y) < 23) {
        flame.collected = true;
        collectedCount += 1;
        candleFuel = Math.min(MAX_CANDLE_FUEL, candleFuel + FLAME_FUEL_BONUS);
        message = collectedCount === FLAME_COUNT ? 'EXIT OPEN · CANDLE REFILLED' : 'CANDLE REFILLED';
        messageUntil = elapsed + 1.8;
      }
    });

    if (candleFuel <= 0) {
      state = 'lost';
      player.moving = false;
      player.running = false;
      keysDown.clear();
      return;
    }

    if (Math.hypot(player.x - exit.x, player.y - exit.y) < 24) {
      if (collectedCount === FLAME_COUNT) {
        state = 'won';
      } else if (elapsed > messageUntil) {
        message = 'THE EXIT NEEDS MORE LIGHT';
        messageUntil = elapsed + 1.5;
      }
    }
  }

  function drawFloor(column, row) {
    const x = column * TILE;
    const y = row * TILE;
    context.fillStyle = (column + row) % 2 === 0 ? '#171a20' : '#15181e';
    context.fillRect(x, y, TILE, TILE);
    context.strokeStyle = 'rgba(177, 180, 187, 0.025)';
    context.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    if ((column * 7 + row * 13) % 9 === 0) {
      context.fillStyle = 'rgba(190, 186, 172, 0.055)';
      context.fillRect(x + 7 + (column % 4) * 5, y + 12 + (row % 3) * 5, 2, 2);
    }
  }

  function drawWall(column, row) {
    const x = column * TILE;
    const y = row * TILE;
    const gradient = context.createLinearGradient(x, y, x + TILE, y + TILE);
    gradient.addColorStop(0, '#30343d');
    gradient.addColorStop(0.55, '#252932');
    gradient.addColorStop(1, '#1d2129');
    context.fillStyle = gradient;
    context.fillRect(x, y, TILE, TILE);
    context.strokeStyle = 'rgba(154, 161, 172, 0.09)';
    context.strokeRect(x + 2.5, y + 2.5, TILE - 5, TILE - 5);
    context.fillStyle = 'rgba(214, 218, 223, 0.055)';
    context.fillRect(x + 5, y + 5, TILE - 10, 2);
    context.fillStyle = 'rgba(0, 0, 0, 0.16)';
    context.fillRect(x + 5, y + TILE - 7, TILE - 10, 2);
    if ((column + row * 3) % 4 === 0) {
      context.fillStyle = 'rgba(202, 205, 211, 0.15)';
      context.fillRect(x + 9 + (row % 3) * 5, y + 14 + (column % 2) * 7, 2, 2);
    }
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

  function drawPlayer(time, lightRadius, fuelRatio) {
    let frame;
    if (!player.moving) {
      frame = Math.floor(time * 2.2) % 2;
    } else if (player.running) {
      frame = 6 + Math.floor(time * 12) % 4;
    } else {
      frame = 2 + Math.floor(time * 8) % 4;
    }

    if (fuelRatio > 0) {
      const glowRadius = lightRadius * 0.58;
      const glow = context.createRadialGradient(player.x, player.y, 3, player.x, player.y, glowRadius);
      glow.addColorStop(0, `rgba(243, 175, 99, ${0.08 + fuelRatio * 0.14})`);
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
    const open = collectedCount === FLAME_COUNT;
    const pulse = 0.72 + Math.sin(time * 3) * 0.15;
    context.save();
    context.translate(exit.x, exit.y);
    const glow = context.createRadialGradient(0, 0, 3, 0, 0, 48);
    glow.addColorStop(0, open ? `rgba(127, 207, 165, ${0.33 * pulse})` : `rgba(211, 157, 89, ${0.18 * pulse})`);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(0, 0, 48, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = open ? '#91cba1' : '#8e704f';
    context.lineWidth = 2;
    context.strokeRect(-11, -18, 22, 36);
    context.fillStyle = open ? '#8ac89b' : '#c08b50';
    context.beginPath();
    context.arc(5, 1, 1.7, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawHud() {
    context.fillStyle = 'rgba(7, 9, 13, 0.78)';
    context.fillRect(22, 48, 274, 62);
    context.strokeStyle = 'rgba(219, 211, 195, 0.12)';
    context.strokeRect(22.5, 48.5, 273, 61);
    context.fillStyle = '#a4a8ae';
    context.font = '10px "DM Mono", monospace';
    context.textAlign = 'left';
    context.fillText('CANDLE FUEL', 34, 64);
    const fuelRatio = candleFuel / MAX_CANDLE_FUEL;
    const fuelSeconds = Math.ceil(candleFuel);
    const fuelTime = `${String(Math.floor(fuelSeconds / 60)).padStart(2, '0')}:${String(fuelSeconds % 60).padStart(2, '0')}`;
    context.textAlign = 'right';
    context.fillStyle = fuelRatio <= 0.2 ? '#ee7867' : '#e1a15b';
    context.font = '11px "DM Mono", monospace';
    context.fillText(fuelTime, 284, 64);

    const barX = 34;
    const barY = 72;
    const barWidth = 250;
    context.fillStyle = 'rgba(217, 221, 226, 0.12)';
    context.fillRect(barX, barY, barWidth, 7);
    if (fuelRatio > 0) {
      const fuelGradient = context.createLinearGradient(barX, barY, barX + barWidth, barY);
      fuelGradient.addColorStop(0, fuelRatio <= 0.2 ? '#d95f51' : '#d58a48');
      fuelGradient.addColorStop(1, fuelRatio <= 0.2 ? '#f08c62' : '#f5cb79');
      context.fillStyle = fuelGradient;
      context.fillRect(barX, barY, barWidth * fuelRatio, 7);
    }

    context.textAlign = 'left';
    context.fillStyle = '#a4a8ae';
    context.font = '9px "DM Mono", monospace';
    context.fillText(`FLAMES ${collectedCount}/${FLAME_COUNT}`, 34, 98);
    for (let index = 0; index < FLAME_COUNT; index += 1) {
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

    context.textAlign = 'right';
    context.font = '9px "DM Mono", monospace';
    context.fillStyle = collectedCount === FLAME_COUNT ? '#9ed3aa' : 'rgba(206, 208, 212, 0.55)';
    context.fillText(collectedCount === FLAME_COUNT ? 'EXIT UNSEALED' : 'EXIT SEALED', 938, canvas.height - 16);
    if (message && elapsed < messageUntil) {
      context.textAlign = 'center';
      context.font = '10px "DM Mono", monospace';
      context.fillStyle = '#f3d09e';
      context.fillText(message, canvas.width / 2, 42);
    }
    context.textAlign = 'left';
  }

  function drawMotes(time) {
    motes.forEach((mote) => {
      const alpha = 0.11 + (Math.sin(time * 1.4 + mote.phase) + 1) * 0.09;
      context.fillStyle = `rgba(212, 189, 153, ${alpha})`;
      context.beginPath();
      context.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
      context.fill();
    });
  }

  function drawOverlay(title, subtitle, prompt) {
    context.fillStyle = 'rgba(6, 8, 12, 0.58)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.textAlign = 'center';
    context.fillStyle = '#e9a85d';
    context.font = '10px "DM Mono", monospace';
    context.fillText('C A N D L E   R U N', canvas.width / 2, 239);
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
      context.fillText('WASD / ARROWS TO MOVE', canvas.width / 2, 413);
      context.fillText('HOLD SHIFT TO RUN', canvas.width / 2, 431);
    }
    context.textAlign = 'left';
  }

  function draw() {
    const time = elapsed;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#0d1016';
    context.fillRect(0, 0, canvas.width, canvas.height);

    for (let row = 0; row < ROWS; row += 1) {
      for (let column = 0; column < COLUMNS; column += 1) {
        if (maze[row][column] === 1) drawWall(column, row);
        else drawFloor(column, row);
      }
    }

    drawMotes(time);

    const fuelRatio = candleFuel / MAX_CANDLE_FUEL;
    const lightRadius = Math.max(1, fuelRatio * 255);
    const darkness = context.createRadialGradient(
      player.x,
      player.y,
      lightRadius * 0.18,
      player.x,
      player.y,
      lightRadius
    );
    darkness.addColorStop(0, 'rgba(5, 7, 11, 0)');
    darkness.addColorStop(0.62, 'rgba(5, 7, 11, 0.18)');
    darkness.addColorStop(1, 'rgba(5, 7, 11, 0.86)');
    context.fillStyle = darkness;
    context.fillRect(0, 0, canvas.width, canvas.height);

    drawExit(time);
    flames.forEach((flame) => {
      if (!flame.collected) drawFlame(flame.x, flame.y, time, 1);
    });
    drawPlayer(time, lightRadius, fuelRatio);
    drawHud();

    if (state === 'intro') {
      drawOverlay('The Hollow', 'Five lost flames. One way out.', 'PRESS ENTER OR CLICK TO BEGIN');
    } else if (state === 'won') {
      drawOverlay('You made it.', 'The little light brought you home.', 'PRESS ENTER OR CLICK TO RUN AGAIN');
    } else if (state === 'lost') {
      drawOverlay('The candle went out.', 'The maze has swallowed the light.', 'PRESS ENTER OR CLICK TO TRY AGAIN');
    }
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
    if (MOVEMENT_KEYS.has(key)) event.preventDefault();
    if (event.key === 'Enter' && state !== 'playing') {
      event.preventDefault();
      if (state === 'won' || state === 'lost') resetGame();
      startGame();
      return;
    }
    if (MOVEMENT_KEYS.has(key) || key === 'shift') keysDown.add(key);
    if (state === 'intro' && MOVEMENT_KEYS.has(key)) startGame();
  });

  window.addEventListener('keyup', (event) => keysDown.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keysDown.clear());
  canvas.addEventListener('click', () => {
    if (state === 'won' || state === 'lost') resetGame();
    startGame();
  });
  restartButton.addEventListener('click', resetGame);

  makeMaze();
  createCharacterSpriteSheet();
  draw();
  requestAnimationFrame(loop);
})();