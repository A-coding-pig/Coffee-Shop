const SAVE_KEY = "cozy-coffee-shop-save-v1";

const DRINKS = [
  { id: "espresso", name: "浓缩咖啡", cost: 2, price: 6, stock: 12, buyPrice: 2 },
  { id: "latte", name: "拿铁", cost: 4, price: 10, stock: 8, buyPrice: 4 },
  { id:"mocha", name: "摩卡", cost: 5, price: 12, stock: 6, buyPrice: 5 }
];

const defaultGame = {
  day: 1,
  coins: 120,
  reputation: 50,
  sales: 0,
  open: false,
  drinks: DRINKS,
  log: ["欢迎来到你的咖啡小店！"]
};

let game = loadGame();

const $ = (id) => document.getElementById(id);

function loadGame() {
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (error) {
    console.warn("存档读取失败", error);
  }
  return structuredClone(defaultGame);
}

function saveGame() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(game));
  setMessage("进度已保存。");
}

function setMessage(text) {
  $("message").textContent = text;
}

function addLog(text) {
  game.log.unshift(text);
  game.log = game.log.slice(0, 20);
  render();
  saveGame();
}

function render() {
  $("dayTitle").textContent = `第 ${game.day} 天`;
  $("coins").textContent = game.coins;
  $("reputation").textContent = game.reputation;
  $("sales").textContent = game.sales;

  $("stockList").innerHTML = game.drinks.map((drink) => `
    <div class="stock-row">
      <span>${drink.name}<br>库存 ${drink.stock}</span>
      <input type="number" min="1" value="${drink.price}" data-price="${drink.id}" aria-label="${drink.name}售价">
      <button class="pixel-button" data-buy="${drink.id}">进货 $${drink.buyPrice}</button>
    </div>
  `).join("");

  $("log").innerHTML = game.log.map((item) => `<div>› ${item}</div>`).join("");

  const openButton = $("openButton");
  openButton.disabled = game.open;
  openButton.textContent = game.open ? "营业中" : "开始营业";
}

function buyStock(id) {
  const drink = game.drinks.find((item) => item.id === id);
  if (game.coins < drink.buyPrice) {
    setMessage("金币不够进货。");
    return;
  }
  game.coins -= drink.buyPrice;
  drink.stock += 1;
  addLog(`进了一份${drink.name}，消费 $${drink.buyPrice}`);
  setMessage(`${drink.name}库存增加。`);
}

function setPrice(id, price) {
  const drink = game.drinks.find((item) => item.id === id);
  drink.price = Math.max(1, Number(price) || 1);
  saveGame();
}

function startDay() {
  if (game.open) return;
  game.open = true;
  game.sales = 0;

  const customers = 4 + Math.floor(Math.random() * 4) + Math.floor(game.reputation / 30);
  let sold = 0;
  let income = 0;

  for (let i = 0; i < customers; i++) {
    const available = game.drinks.filter((drink) => drink.stock > 0);
    if (!available.length) break;

    const drink = available[Math.floor(Math.random() * available.length)];
    const valueScore = drink.price / drink.cost;
    const chance = Math.max(.15, Math.min(.85, .75 - (valueScore - 2) * .15));

    if (Math.random() < chance) {
      drink.stock -= 1;
      game.coins += drink.price;
      income += drink.price;
      sold += 1;
    }
  }

  const oldReputation = game.reputation;
  game.reputation = Math.max(0, Math.min(100, game.reputation + Math.floor(sold / 2) - 2));

  addLog(`第 ${game.day} 天卖出 ${sold} 杯，收入 $${income}`);
  setMessage(`营业结束！卖出 ${sold} 杯，收入 $${income}。好感度 ${game.reputation >= oldReputation ? "上升" : "下降"}。`);
  game.sales = sold;
  game.open = false;
  game.day += 1;
  saveGame();
  render();
}

$("stockList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-buy]");
  if (button) buyStock(button.dataset.buy);
});

$("stockList").addEventListener("change", (event) => {
  if (event.target.dataset.price) setPrice(event.target.dataset.price, event.target.value);
});

$("openButton").addEventListener("click", startDay);
$("saveButton").addEventListener("click", saveGame);

$("pauseButton").addEventListener("click", () => {
  saveGame();
  $("pauseDialog").showModal();
});

$("resumeButton").addEventListener("click", () => {
  $("pauseDialog").close();
});

window.addEventListener("beforeunload", saveGame);

render();
saveGame();
// 进度每天、进货和定价后都会保存在浏览器中。
// 关闭页面或刷新后会自动读取上次存档。
