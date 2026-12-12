const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");

const GRID = 20;
const CELL = canvas.width / GRID;
const BG = "#9ead86";
const INK = "#1b2314";

let snake, dir, queue, food, score, best, timer, state; // state: "ready" | "playing" | "paused" | "over"

try { best = Number(localStorage.getItem("snakeBest")) || 0; } catch (e) { best = 0; }
bestEl.textContent = best;

function reset() {
  snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
  dir = { x: 1, y: 0 };
  queue = [];
  score = 0;
  scoreEl.textContent = 0;
  placeFood();
}

function placeFood() {
  do {
    food = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
  } while (snake.some((s) => s.x === food.x && s.y === food.y));
}

function speed() {
  return Math.max(65, 150 - score * 4);
}

function setDir(dx, dy) {
  if (state === "ready" || state === "over") return;
  const last = queue.length ? queue[queue.length - 1] : dir;
  if (last.x === -dx && last.y === -dy) return; // teskari yo'nalishga burilmaydi
  if (last.x === dx && last.y === dy) return;
  if (queue.length < 2) queue.push({ x: dx, y: dy });
}

function tick() {
  if (state !== "playing") return;
  if (queue.length) dir = queue.shift();

  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
  const hitWall = head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID;
  const hitSelf = snake.some((s) => s.x === head.x && s.y === head.y);

  if (hitWall || hitSelf) return gameOver();

  snake.unshift(head);
  if (head.x === food.x && head.y === food.y) {
    score++;
    scoreEl.textContent = score;
    placeFood();
  } else {
    snake.pop();
  }
  draw();
  timer = setTimeout(tick, speed());
}

function gameOver() {
  state = "over";
  if (score > best) {
    best = score;
    bestEl.textContent = best;
    try { localStorage.setItem("snakeBest", best); } catch (e) {}
  }
  draw();
}

function start() {
  if (state === "playing") { // pauza
    state = "paused";
    clearTimeout(timer);
    draw();
    return;
  }
  if (state === "over" || state === "ready") reset();
  state = "playing";
  clearTimeout(timer);
  tick();
}

function drawCell(x, y, pad = 1) {
  ctx.fillRect(x * CELL + pad, y * CELL + pad, CELL - pad * 2, CELL - pad * 2);
}

function message(lines) {
  ctx.fillStyle = BG;
  ctx.fillRect(40, 130, 280, 100);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 130, 280, 100);
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.font = "bold 22px 'Courier New', monospace";
  ctx.fillText(lines[0], 180, 172);
  ctx.font = "14px 'Courier New', monospace";
  ctx.fillText(lines[1], 180, 202);
}

function draw() {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = INK;
  snake.forEach((s, i) => drawCell(s.x, s.y, i === 0 ? 0 : 1));

  // ovqat: kichik "plus" shaklida
  const fx = food.x * CELL, fy = food.y * CELL, t = CELL / 3;
  ctx.fillRect(fx + t, fy + 2, t, CELL - 4);
  ctx.fillRect(fx + 2, fy + t, CELL - 4, t);

  if (state === "ready") message(["ILON", "OK yoki Bo'sh joy"]);
  if (state === "paused") message(["PAUZA", "Davom etish: Bo'sh joy"]);
  if (state === "over") message(["O'YIN TUGADI", "Ball: " + score + " | Qayta: OK"]);
}

// --- Boshqaruv ---
const KEYS = {
  arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
};

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (KEYS[k]) {
    e.preventDefault();
    if (state === "paused") start();
    setDir(...KEYS[k]);
  } else if (k === " " || k === "enter") {
    e.preventDefault();
    start();
  }
});

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
document.querySelectorAll("[data-dir]").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (state === "paused") start();
    setDir(...DIRS[btn.dataset.dir]);
  });
});
document.getElementById("startBtn").addEventListener("click", start);

// Telefonda surish (swipe)
let touchStart = null;
canvas.addEventListener("touchstart", (e) => {
  touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}, { passive: true });
canvas.addEventListener("touchend", (e) => {
  if (!touchStart) return;
  const dx = e.changedTouches[0].clientX - touchStart.x;
  const dy = e.changedTouches[0].clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
  if (state === "paused") start();
  if (Math.abs(dx) > Math.abs(dy)) setDir(Math.sign(dx), 0);
  else setDir(0, Math.sign(dy));
});

state = "ready";
reset();
draw();
