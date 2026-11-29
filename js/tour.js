"use strict";

(() => {
  const board = document.getElementById("chessboard");
  const ctx = board.getContext("2d");
  const startSelect = document.getElementById("start-square");
  const stepButton = document.getElementById("step");
  const playButton = document.getElementById("play");
  const restartButton = document.getElementById("restart");
  const position = document.getElementById("board-position");
  const progress = document.getElementById("board-progress");
  const announcement = document.getElementById("tour-announcement");
  const moves = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const offsets = Array.from({ length: 64 }, (_, square) => {
    const x = square % 8;
    const y = Math.floor(square / 8);
    return moves.map(([dx, dy]) => [x + dx, y + dy])
      .filter(([col, row]) => col >= 0 && col < 8 && row >= 0 && row < 8)
      .map(([col, row]) => row * 8 + col);
  });
  const files = "ABCDEFGH";
  const palette = { ink: "#345345", paper: "#f4f4eb", sage: "#dce6db", highlight: "#dabb9e", trail: "#88482d" };
  const routes = new Map();
  let route = [];
  let index = 0;
  let timer = null;

  function squareName(square) {
    return files[square % 8] + (1 + Math.floor(square / 8));
  }
  function findTour(start) {
    if (routes.has(start)) return routes.get(start);
    const visited = new Set();
    const path = [];
    function onwardCount(square) {
      return offsets[square].filter(candidate => !visited.has(candidate)).length;
    }
    function visit(square) {
      visited.add(square);
      path.push(square);
      if (path.length === 64) return true;
      const candidates = offsets[square].filter(candidate => !visited.has(candidate));
      candidates.sort((a, b) => onwardCount(a) - onwardCount(b));
      for (const candidate of candidates) {
        if (visit(candidate)) return true;
      }
      visited.delete(square);
      path.pop();
      return false;
    }
    visit(start);
    routes.set(start, path);
    return path;
  }

  function drawKnight(x, y, size) {
    // Silhouette drawn in a 64-unit square, facing left.
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 64, size / 64);
    ctx.fillStyle = palette.ink;
    ctx.beginPath();
    ctx.moveTo(12, 52); ctx.bezierCurveTo(15, 43, 23, 40, 26, 32);
    ctx.lineTo(17, 36); ctx.lineTo(11, 34); ctx.lineTo(9, 29); ctx.lineTo(20, 15);
    ctx.lineTo(20, 9); ctx.lineTo(26, 12); ctx.lineTo(30, 6); ctx.lineTo(34, 13);
    ctx.bezierCurveTo(47, 16, 53, 28, 52, 45); ctx.lineTo(51, 52); ctx.closePath(); ctx.fill();
    ctx.fillRect(9, 54, 46, 5);
    ctx.fillStyle = palette.highlight; ctx.beginPath(); ctx.arc(23, 21, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawBoard() {
    const side = board.width;
    const margin = 32;
    const cell = (side - margin - 12) / 8;
    const left = margin;
    const top = 12;
    const point = square => [left + (square % 8 + .5) * cell,
      top + (7.5 - Math.floor(square / 8)) * cell];
    ctx.fillStyle = palette.ink; ctx.fillRect(0, 0, side, side);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? palette.paper : palette.sage;
        ctx.fillRect(left + col * cell, top + row * cell, cell, cell);
      }
    }
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillStyle = palette.paper;
    for (let n = 0; n < 8; n++) {
      ctx.fillText(files[n], left + (n + .5) * cell, side - 13);
      ctx.fillText(String(8 - n), 15, top + (n + .5) * cell);
    }
    if (index > 0) {
      ctx.strokeStyle = palette.trail; ctx.lineWidth = 2.8; ctx.lineJoin = "round";
      ctx.beginPath();
      route.slice(0, index + 1).forEach((square, n) => {
        const [x, y] = point(square);
        if (n === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.fillStyle = palette.ink;
      route.slice(0, index).forEach(square => {
        const [x, y] = point(square);
        ctx.beginPath(); ctx.arc(x, y, 3.8, 0, Math.PI * 2); ctx.fill();
      });
    }
    const [x, y] = point(route[index]);
    ctx.fillStyle = palette.highlight; ctx.fillRect(x - cell / 2, y - cell / 2, cell, cell);
    drawKnight(x - cell / 2, y - cell / 2, cell);
  }

  function refresh() {
    const square = squareName(route[index]);
    const complete = index === 63;
    position.textContent = "Knight on " + square;
    progress.textContent = (index + 1) + " / 64 squares";
    board.setAttribute("aria-label", "Knight at " + square + ", square " + (index + 1) + " of 64.");
    stepButton.disabled = complete;
    playButton.disabled = complete;
    playButton.textContent = timer === null ? "Play" : "Pause";
    drawBoard();
  }
  function stop() {
    clearInterval(timer);
    timer = null;
  }
  function advance(announce) {
    if (index < 63) index++;
    if (index === 63) stop();
    refresh();
    if (index === 63) announcement.textContent = "Tour complete. All 64 squares visited.";
    else if (announce) announcement.textContent = position.textContent + ". " + progress.textContent + ".";
  }
  function restart(announce) {
    stop();
    const value = startSelect.value;
    route = findTour(files.indexOf(value[0]) + 8 * (Number(value[1]) - 1));
    index = 0;
    refresh();
    if (announce) announcement.textContent = "Tour restarted at " + value + ".";
  }
  stepButton.addEventListener("click", () => { stop(); advance(true); });
  restartButton.addEventListener("click", () => restart(true));
  startSelect.addEventListener("change", () => restart(true));
  playButton.addEventListener("click", () => {
    if (timer !== null) {
      stop(); refresh(); announcement.textContent = "Paused. " + position.textContent + ".";
      return;
    }
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1050 : 525;
    timer = setInterval(() => advance(false), delay);
    advance(false);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && timer !== null) { stop(); refresh(); }
  });
  restart(false);
})();
