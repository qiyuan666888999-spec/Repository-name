const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
tg?.setHeaderColor?.("#8c0000");
tg?.setBackgroundColor?.("#270000");

const config = window.WHEEL_CONFIG;
const canvas = document.getElementById("wheel");
const ctx = canvas.getContext("2d");
const spinBtn = document.getElementById("spinBtn");
const resultBox = document.getElementById("resultBox");
const popup = document.getElementById("popup");
const popupIcon = document.getElementById("popupIcon");
const popupText = document.getElementById("popupText");
const confirmBtn = document.getElementById("confirmBtn");
const noticeBar = document.getElementById("noticeBar");

const cx = 360, cy = 360, r = 318;
let rotation = -Math.PI / 2;
let spinning = false;
let currentPrize = null;

// 扇区角度按真实比例：风扇70%、冷风机20%、空调10%
const sectors = [];
let start = 0;
config.prizes.forEach(p => {
  const angle = Math.PI * 2 * (p.probability / 100);
  sectors.push({ ...p, start, end: start + angle, mid: start + angle / 2 });
  start += angle;
});

function drawWheel() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  sectors.forEach((s, i) => {
    const a0 = rotation + s.start;
    const a1 = rotation + s.end;

    const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, r);
    grad.addColorStop(0, lighten(s.color, 30));
    grad.addColorStop(1, s.color);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a0, a1);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = "#7b0000";
    ctx.lineWidth = 6;
    ctx.stroke();

    const mid = (a0 + a1) / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(mid);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff6d2";
    ctx.shadowColor = "rgba(0,0,0,.55)";
    ctx.shadowBlur = 5;
    ctx.font = "bold 46px Arial";
    ctx.fillText(s.icon, 205, -18);
    ctx.font = "900 38px Arial";
    ctx.fillText(s.probability + "%", 205, 32);
    ctx.font = "900 30px Arial";
    ctx.fillText(s.name, 205, 70);
    ctx.restore();
  });

  // 金色外圈
  ctx.beginPath();
  ctx.arc(cx, cy, r + 17, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffe57a";
  ctx.lineWidth = 28;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
  ctx.strokeStyle = "#8c0000";
  ctx.lineWidth = 7;
  ctx.stroke();

  // 灯泡
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI * 2 / 36;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * (r + 17), cy + Math.sin(a) * (r + 17), 8, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? "#fff8c7" : "#ffb600";
    ctx.fill();
  }
}
drawWheel();

function choosePrize() {
  const n = Math.random() * 100;
  let acc = 0;
  for (const p of config.prizes) {
    acc += p.probability;
    if (n < acc) return p;
  }
  return config.prizes[0];
}

function sectorByKey(key) {
  return sectors.find(s => s.key === key);
}

function spin() {
  if (spinning) return;

  if (config.onceOnly && localStorage.getItem("gift_wheel_result")) {
    const saved = JSON.parse(localStorage.getItem("gift_wheel_result"));
    showResult(saved, false);
    return;
  }

  spinning = true;
  spinBtn.disabled = true;
  resultBox.innerHTML = `<div class="result-icon">🎁</div><div class="result-title">正在抽取中...</div><div class="result-text">请稍候，系统正在为您匹配礼品</div>`;

  const prize = choosePrize();
  const sector = sectorByKey(prize.key);
  const pointer = -Math.PI / 2;

  // 让指针停在目标扇区中心
  const targetRotation = pointer - sector.mid + Math.PI * 2 * (7 + Math.floor(Math.random() * 3));
  const startRotation = rotation;
  const delta = targetRotation - startRotation;
  const duration = 5200;
  const startTime = performance.now();

  function animate(now) {
    const p = Math.min((now - startTime) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 4);
    rotation = startRotation + delta * ease;
    drawWheel();

    if (p < 1) {
      requestAnimationFrame(animate);
    } else {
      rotation = targetRotation % (Math.PI * 2);
      drawWheel();
      currentPrize = prize;
      if (config.onceOnly) localStorage.setItem("gift_wheel_result", JSON.stringify(prize));
      showResult(prize, true);
      spinning = false;
    }
  }
  requestAnimationFrame(animate);
}

function showResult(prize, animate) {
  spinBtn.disabled = true;
  spinBtn.innerHTML = `<span>🎁</span>已抽奖`;
  resultBox.innerHTML = `
    <div class="result-icon">${prize.icon}</div>
    <div class="result-title">恭喜您抽中：${prize.name}</div>
    <div class="result-text">请联系客服确认收货地址</div>
  `;
  popupIcon.textContent = prize.icon;
  popupText.textContent = `您抽中了：${prize.name}`;
  popup.classList.add("show");
  noticeBar.textContent = `🎉 恭喜 156****789 抽中 ${prize.name}`;
  if (animate) createConfetti();
  setupTelegramResult(prize);
}

function setupTelegramResult(prize) {
  if (!tg) return;
  tg.MainButton.setText("确认领取");
  tg.MainButton.show();
  tg.MainButton.onClick(() => {
    tg.sendData(JSON.stringify({
      prize_key: prize.key,
      prize_name: prize.name,
      probability: prize.probability,
      telegram_user: tg.initDataUnsafe?.user || null,
      time: new Date().toISOString()
    }));
  });
}

function createConfetti() {
  for (let i = 0; i < 120; i++) {
    const d = document.createElement("div");
    d.className = "confetti";
    d.style.left = Math.random() * 100 + "vw";
    d.style.background = ["#ffd866", "#fff2bd", "#e60012", "#ff8a00", "#1e88e5"][Math.floor(Math.random() * 5)];
    d.style.animationDelay = Math.random() * 0.7 + "s";
    d.style.transform = `rotate(${Math.random() * 360}deg)`;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 3600);
  }
}

function lighten(hex, percent) {
  const num = parseInt(hex.replace("#", ""), 16);
  let r = (num >> 16) + percent;
  let g = ((num >> 8) & 255) + percent;
  let b = (num & 255) + percent;
  r = Math.min(255, r); g = Math.min(255, g); b = Math.min(255, b);
  return `rgb(${r},${g},${b})`;
}

spinBtn.addEventListener("click", spin);
confirmBtn.addEventListener("click", () => {
  popup.classList.remove("show");
  if (currentPrize && tg) {
    tg.sendData(JSON.stringify({
      prize_key: currentPrize.key,
      prize_name: currentPrize.name,
      probability: currentPrize.probability,
      time: new Date().toISOString()
    }));
  }
});
