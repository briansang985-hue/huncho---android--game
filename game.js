"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const hud = document.getElementById("hud");
const startScreen = document.getElementById("start-screen");
const gameOverScreen = document.getElementById("game-over");
const ui = {
  coins: document.getElementById("coins"),
  score: document.getElementById("score"),
  best: document.getElementById("best"),
  finalScore: document.getElementById("final-score"),
  finalCoins: document.getElementById("final-coins")
};

let width = 0;
let height = 0;
let scale = 1;
let groundY = 0;
let lastTime = 0;
let distance = 0;
let coins = 0;
let speed = 330;
let running = false;
let paused = false;
let obstacles = [];
let coinItems = [];
let particles = [];
let spawnObstacleTimer = 1.1;
let spawnCoinTimer = 0.7;

const storedBest = Number(localStorage.getItem("hunchoJungleBest") || 0);
ui.best.textContent = String(storedBest).padStart(5, "0");

const runner = {
  x: 0,
  y: 0,
  vy: 0,
  width: 46,
  height: 72,
  grounded: true,
  jumps: 0,
  sliding: false,
  slideTimer: 0
};

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  scale = Math.max(0.75, Math.min(1.25, height / 720));
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  groundY = height * 0.76;
  runner.x = Math.max(44, width * 0.18);
  if (runner.grounded) runner.y = groundY - runner.height * scale;
}

function resetGame() {
  distance = 0;
  coins = 0;
  speed = 330;
  obstacles = [];
  coinItems = [];
  particles = [];
  spawnObstacleTimer = 1.2;
  spawnCoinTimer = 0.8;
  runner.y = groundY - runner.height * scale;
  runner.vy = 0;
  runner.jumps = 0;
  runner.grounded = true;
  runner.sliding = false;
  runner.slideTimer = 0;
  ui.coins.textContent = "0";
  ui.score.textContent = "00000";
}

function startGame() {
  resetGame();
  running = true;
  paused = false;
  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  hud.classList.add("visible");
  document.getElementById("pause").textContent = "II";
  lastTime = performance.now();
}

function jump() {
  if (!running || paused) return;
  if (runner.jumps < 2) {
    runner.sliding = false;
    runner.slideTimer = 0;
    runner.vy = runner.jumps === 0 ? -780 * scale : -700 * scale;
    runner.grounded = false;
    runner.jumps += 1;
  }
}

function slide() {
  if (!running || paused || !runner.grounded) return;
  runner.sliding = true;
  runner.slideTimer = 0.58;
}

function togglePause() {
  if (!running) return;
  paused = !paused;
  document.getElementById("pause").textContent = paused ? ">" : "II";
  lastTime = performance.now();
}

function endGame() {
  if (!running) return;
  running = false;
  hud.classList.remove("visible");
  const score = Math.floor(distance);
  const best = Math.max(score, Number(localStorage.getItem("hunchoJungleBest") || 0));
  localStorage.setItem("hunchoJungleBest", String(best));
  ui.best.textContent = String(best).padStart(5, "0");
  ui.finalScore.textContent = String(score).padStart(5, "0");
  ui.finalCoins.textContent = String(coins);
  gameOverScreen.classList.remove("hidden");
}

function spawnObstacle() {
  const gate = Math.random() < 0.48;
  if (gate) {
    obstacles.push({ type: "gate", x: width + 40, y: groundY - 98 * scale, w: 78 * scale, h: 38 * scale });
  } else {
    obstacles.push({ type: "log", x: width + 40, y: groundY - 50 * scale, w: 70 * scale, h: 50 * scale });
  }
}

function spawnCoinLine() {
  const count = 3 + Math.floor(Math.random() * 4);
  const arc = Math.random() > 0.5;
  const baseY = groundY - (140 + Math.random() * 150) * scale;
  for (let i = 0; i < count; i++) {
    coinItems.push({
      x: width + 60 + i * 42 * scale,
      y: baseY - (arc ? Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 38 * scale : 0),
      r: 12 * scale,
      spin: i * 0.8,
      collected: false
    });
  }
}

function update(dt) {
  if (!running || paused) return;
  const seconds = Math.min(dt, 0.032);
  distance += speed * seconds * 0.075;
  speed = Math.min(760, 330 + distance * 0.9);
  ui.score.textContent = String(Math.floor(distance)).padStart(5, "0");
  ui.coins.textContent = String(coins);

  runner.vy += 2100 * scale * seconds;
  runner.y += runner.vy * seconds;
  const normalHeight = 72 * scale;
  const floor = groundY - (runner.sliding ? 42 * scale : normalHeight);
  if (runner.y >= floor) {
    runner.y = floor;
    runner.vy = 0;
    runner.grounded = true;
    runner.jumps = 0;
  }
  if (runner.sliding) {
    runner.slideTimer -= seconds;
    if (runner.slideTimer <= 0) runner.sliding = false;
  }

  spawnObstacleTimer -= seconds;
  if (spawnObstacleTimer <= 0) {
    spawnObstacle();
    spawnObstacleTimer = Math.max(0.82, 1.55 - distance / 650) + Math.random() * 0.55;
  }
  spawnCoinTimer -= seconds;
  if (spawnCoinTimer <= 0) {
    spawnCoinLine();
    spawnCoinTimer = 1.5 + Math.random() * 1.4;
  }

  obstacles.forEach(o => o.x -= speed * seconds);
  coinItems.forEach(c => c.x -= speed * seconds);

  const rw = runner.sliding ? 68 * scale : runner.width * scale;
  const rh = runner.sliding ? 42 * scale : runner.height * scale;
  const rx = runner.x;
  const ry = runner.y;

  obstacles.forEach(o => {
    if (rx + rw * 0.7 > o.x && rx < o.x + o.w * 0.78 &&
        ry + rh > o.y + 5 * scale && ry < o.y + o.h) {
      endGame();
    }
  });

  coinItems.forEach(c => {
    if (!c.collected) {
      const cx = rx + rw * 0.5;
      const cy = ry + rh * 0.5;
      if (Math.hypot(cx - c.x, cy - c.y) < c.r + 24 * scale) {
        c.collected = true;
        coins += 1;
        for (let i = 0; i < 7; i++) {
          particles.push({
            x: c.x, y: c.y,
            vx: (Math.random() - 0.5) * 220,
            vy: (Math.random() - 0.7) * 220,
            life: 0.5,
            color: "#ffd76a"
          });
        }
      }
    }
  });

  particles.forEach(p => {
    p.x += p.vx * seconds;
    p.y += p.vy * seconds;
    p.vy += 300 * seconds;
    p.life -= seconds;
  });

  obstacles = obstacles.filter(o => o.x + o.w > -30);
  coinItems = coinItems.filter(c => c.x > -30 && !c.collected);
  particles = particles.filter(p => p.life > 0);
}

function drawSky() {
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, "#6e8e69");
  sky.addColorStop(0.5, "#b0a866");
  sky.addColorStop(1, "#d0b36e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.globalAlpha = 0.3;
  ctx.fillStyle = "#ecedb2";
  ctx.beginPath();
  ctx.arc(width * 0.78, height * 0.18, 48 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawMountainLayer() {
  const offset = (distance * 4) % (width + 300);
  ctx.fillStyle = "#65794c";
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = -300 - offset * 0.25; x < width + 300; x += 180) {
    ctx.lineTo(x, groundY - 100 * scale);
    ctx.lineTo(x + 90, groundY - 210 * scale);
    ctx.lineTo(x + 180, groundY - 100 * scale);
  }
  ctx.lineTo(width, groundY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#3f633e";
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = -220 - offset * 0.5; x < width + 220; x += 130) {
    ctx.lineTo(x, groundY - 60 * scale);
    ctx.lineTo(x + 65, groundY - 150 * scale);
    ctx.lineTo(x + 130, groundY - 55 * scale);
  }
  ctx.lineTo(width, groundY);
  ctx.closePath();
  ctx.fill();
}

function drawTemple() {
  const spacing = 280 * scale;
  const shift = (distance * 9) % spacing;
  for (let x = width - shift; x > -300; x -= spacing) {
    ctx.fillStyle = "#7d7149";
    ctx.fillRect(x, groundY - 190 * scale, 150 * scale, 190 * scale);
    ctx.fillStyle = "#4a4b35";
    ctx.beginPath();
    ctx.moveTo(x - 15 * scale, groundY - 190 * scale);
    ctx.lineTo(x + 75 * scale, groundY - 245 * scale);
    ctx.lineTo(x + 165 * scale, groundY - 190 * scale);
    ctx.fill();
    ctx.fillStyle = "#1d3225";
    ctx.fillRect(x + 52 * scale, groundY - 115 * scale, 46 * scale, 115 * scale);
  }
}

function drawGround() {
  ctx.fillStyle = "#4d482d";
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = "#7d7041";
  ctx.fillRect(0, groundY, width, 18 * scale);
  ctx.fillStyle = "#2e3824";
  ctx.fillRect(0, groundY + 18 * scale, width, 7 * scale);

  const tile = 76 * scale;
  const shift = (distance * 14) % tile;
  ctx.fillStyle = "rgba(25, 38, 21, 0.35)";
  for (let x = -tile - shift; x < width + tile; x += tile) {
    ctx.beginPath();
    ctx.moveTo(x, height);
    ctx.lineTo(x + 38 * scale, groundY);
    ctx.lineTo(x + 76 * scale, groundY);
    ctx.lineTo(x + 160 * scale, height);
    ctx.fill();
  }
}

function drawRunner() {
  ctx.save();
  ctx.translate(runner.x, runner.y);
  if (runner.sliding) {
    ctx.translate(0, 30 * scale);
    ctx.scale(1, 0.62);
  }
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(24 * scale, 78 * scale, 30 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#17261b";
  ctx.fillRect(12 * scale, 51 * scale, 13 * scale, 24 * scale);
  ctx.fillRect(33 * scale, 51 * scale, 13 * scale, 24 * scale);
  ctx.fillStyle = "#8f5b32";
  ctx.fillRect(14 * scale, 18 * scale, 32 * scale, 38 * scale);
  ctx.fillStyle = "#bd7f4d";
  ctx.beginPath();
  ctx.arc(31 * scale, 14 * scale, 14 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0d1711";
  ctx.beginPath();
  ctx.arc(31 * scale, 9 * scale, 15 * scale, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(24 * scale, 24 * scale, 21 * scale, 5 * scale);
  ctx.fillStyle = "#d7a258";
  ctx.fillRect(9 * scale, 30 * scale, 11 * scale, 26 * scale);
  ctx.fillRect(41 * scale, 30 * scale, 11 * scale, 26 * scale);
  ctx.restore();
}

function drawObstacles() {
  obstacles.forEach(o => {
    if (o.type === "log") {
      ctx.fillStyle = "#55351f";
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = "#80603b";
      ctx.fillRect(o.x + 8 * scale, o.y + 5 * scale, o.w - 16 * scale, 8 * scale);
    } else {
      ctx.fillStyle = "#696143";
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = "#9d9462";
      ctx.fillRect(o.x - 8 * scale, o.y - 8 * scale, o.w + 16 * scale, 14 * scale);
      ctx.fillStyle = "#4e4a32";
      ctx.fillRect(o.x + 12 * scale, o.y + 20 * scale, 12 * scale, o.h - 20 * scale);
      ctx.fillRect(o.x + 54 * scale, o.y + 20 * scale, 12 * scale, o.h - 20 * scale);
    }
  });
}

function drawCoins() {
  coinItems.forEach(c => {
    c.spin += 0.12;
    const squeeze = 0.35 + Math.abs(Math.cos(c.spin)) * 0.65;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(squeeze, 1);
    ctx.fillStyle = "#f4c95a";
    ctx.beginPath();
    ctx.arc(0, 0, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff4a6";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  });
}

function drawParticles() {
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 4, 4);
  });
  ctx.globalAlpha = 1;
}

function draw() {
  ctx.clearRect(0, 0, width, height);
  drawSky();
  drawMountainLayer();
  drawTemple();
  drawGround();
  drawCoins();
  drawObstacles();
  drawRunner();
  drawParticles();
  if (paused) {
    ctx.fillStyle = "rgba(3, 12, 8, 0.48)";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#fff4c4";
    ctx.font = "bold 42px Impact, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PAUSED", width / 2, height / 2);
  }
}

function loop(time) {
  const dt = (time - lastTime) / 1000 || 0;
  lastTime = time;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("resize", resize);
window.addEventListener("orientationchange", () => setTimeout(resize, 100));
document.getElementById("play").addEventListener("click", startGame);
document.getElementById("retry").addEventListener("click", startGame);
document.getElementById("pause").addEventListener("click", event => {
  event.stopPropagation();
  togglePause();
});

let touchStartY = 0;
let touchStartX = 0;
window.addEventListener("touchstart", event => {
  touchStartY = event.changedTouches[0].clientY;
  touchStartX = event.changedTouches[0].clientX;
}, { passive: true });
window.addEventListener("touchend", event => {
  const dy = event.changedTouches[0].clientY - touchStartY;
  const dx = event.changedTouches[0].clientX - touchStartX;
  if (dy > 45 && Math.abs(dy) > Math.abs(dx)) slide();
  else if (dy < 35) jump();
}, { passive: true });
window.addEventListener("keydown", event => {
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault();
    jump();
  }
  if (event.code === "ArrowDown") slide();
  if (event.code === "KeyP" || event.code === "Escape") togglePause();
});
canvas.addEventListener("pointerdown", event => {
  if (event.pointerType === "mouse") jump();
});

resize();
draw();
requestAnimationFrame(loop);
const POWERUP_TYPES = ["shield", "magnet", "jump"];
const OBSTACLE_TYPES = ["crate", "spikes", "drone"];

const powerUpState = {
  items: [],
  spawnTimer: 4,
  active: { shield: 0, magnet: 0, jump: 0 }
};

const obstacleState = {
  items: [],
  spawnTimer: 1.8
};

function resetEntities() {
  powerUpState.items = [];
  powerUpState.spawnTimer = 4;
  powerUpState.active = { shield: 0, magnet: 0, jump: 0 };
  obstacleState.items = [];
  obstacleState.spawnTimer = 1.8;
  syncPowerUpHud();
}

function aabb(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function spawnEntities(dt, speed, groundY, canvasWidth) {
  powerUpState.spawnTimer -= dt;
  if (powerUpState.spawnTimer <= 0) {
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    powerUpState.items.push({
      type,
      x: canvasWidth + 40,
      y: groundY - (Math.random() > 0.5 ? 110 : 55),
      w: 32,
      h: 32
    });
    powerUpState.spawnTimer = 6 + Math.random() * 5;
  }

  obstacleState.spawnTimer -= dt;
  if (obstacleState.spawnTimer <= 0) {
    const type = OBSTACLE_TYPES[Math.floor(Math.random() * OBSTACLE_TYPES.length)];
    const isDrone = type === "drone";
    obstacleState.items.push({
      type,
      x: canvasWidth + 40,
      y: isDrone ? groundY - 95 : groundY - 40,
      w: type === "spikes" ? 44 : 38,
      h: 40,
      phase: Math.random() * Math.PI * 2,
      baseY: groundY - 95
    });
    obstacleState.spawnTimer = Math.max(0.95, 2.2 - speed * 0.0012) + Math.random() * 0.7;
  }
}

function syncPowerUpHud() {
  const map = [
    ["shield", "hud-shield", "timer-shield"],
    ["magnet", "hud-magnet", "timer-magnet"],
    ["jump", "hud-jump", "timer-jump"]
  ];
  for (const [key, hudId, timerId] of map) {
    const el = document.getElementById(hudId);
    const timerEl = document.getElementById(timerId);
    if (!el || !timerEl) continue;
    const rem = powerUpState.active[key];
    el.style.display = rem > 0 ? "inline-block" : "none";
    timerEl.textContent = rem.toFixed(1);
  }
}

function updatePowerUps(dt, speed, player, coins) {
  for (const key of Object.keys(powerUpState.active)) {
    if (powerUpState.active[key] > 0) {
      powerUpState.active[key] = Math.max(0, powerUpState.active[key] - dt);
    }
  }
  syncPowerUpHud();

  // Coin magnet pull
  if (powerUpState.active.magnet > 0 && Array.isArray(coins)) {
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    for (const coin of coins) {
      const cx = coin.x + (coin.w || 20) / 2;
      const cy = coin.y + (coin.h || 20) / 2;
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < 220 && dist > 1) {
        coin.x += (dx / dist) * 420 * dt;
        coin.y += (dy / dist) * 420 * dt;
      }
    }
  }

  // Spawned power-up collection
  for (let i = powerUpState.items.length - 1; i >= 0; i--) {
    const item = powerUpState.items[i];
    item.x -= speed * dt;
    if (aabb(player, item)) {
      powerUpState.active[item.type] = item.type === "shield" ? 12 : 8;
      powerUpState.items.splice(i, 1);
      syncPowerUpHud();
      continue;
    }
    if (item.x + item.w < -60) powerUpState.items.splice(i, 1);
  }
}

function updateObstacles(dt, speed, player, onGameOver) {
  for (let i = obstacleState.items.length - 1; i >= 0; i--) {
    const obs = obstacleState.items[i];
    obs.x -= speed * (obs.type === "drone" ? 1.15 : 1) * dt;
    if (obs.type === "drone") {
      obs.phase += dt * 5;
      obs.y = obs.baseY + Math.sin(obs.phase) * 18;
    }

    if (aabb(player, obs)) {
      obstacleState.items.splice(i, 1);
      if (powerUpState.active.shield > 0) {
        powerUpState.active.shield = 0; // Absorb one hit
        syncPowerUpHud();
        continue;
      }
      if (typeof onGameOver === "function") onGameOver();
      return;
    }
    if (obs.x + obs.w < -60) obstacleState.items.splice(i, 1);
  }
}

function drawPowerUps(ctx) {
  const colors = { shield: "#3b82f6", magnet: "#f59e0b", jump: "#10b981" };
  const labels = { shield: "S", magnet: "M", jump: "J" };
  for (const item of powerUpState.items) {
    ctx.fillStyle = colors[item.type] || "#fff";
    ctx.fillRect(item.x, item.y, item.w, item.h);
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 16px system-ui,sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(labels[item.type] || "?", item.x + item.w / 2, item.y + item.h / 2);
  }
}

function drawObstacles(ctx) {
  for (const obs of obstacleState.items) {
    if (obs.type === "crate") {
      ctx.fillStyle = "#92400e";
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
    } else if (obs.type === "drone") {
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
    } else {
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.moveTo(obs.x, obs.y + obs.h);
      ctx.lineTo(obs.x + obs.w / 2, obs.y);
      ctx.lineTo(obs.x + obs.w, obs.y + obs.h);
      ctx.closePath();
      ctx.fill();
    }
  }
}
