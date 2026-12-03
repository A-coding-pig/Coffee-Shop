const SAVE_KEY = "cozy-coffee-shop-save-v1";

const DRINKS = [
  { id: "espresso", name: "浓缩咖啡", cost: 2, price: 6, stock: 12, buyPrice: 2 },
  { id: "latte", name: "拿铁", cost: 4, price: 10, stock: 8, buyPrice: 4 },
  { id: "mocha", name: "摩卡", cost: 5, price: 12, stock: 6, buyPrice: 5 }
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
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function loadGame() {
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // 兼容旧存档：以后增加饮品数据时也会补齐新商品。
      parsed.drinks = DRINKS.map((drink) => ({
        ...drink,
        ...(parsed.drinks || []).find((savedDrink) => savedDrink.id === drink.id)
      }));
      return { ...defaultGame, ...parsed };
    }
  } catch (error) {
    console.warn("存档读取失败", error);
  }
  return structuredClone(defaultGame);
}

function saveGame(showMessage = false) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(game));
    if (showMessage) setMessage("进度已保存。");
  } catch (error) {
    console.warn("存档保存失败", error);
    if (showMessage) setMessage("存档失败，请检查浏览器存储设置。");
  }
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
  if (!drink) return;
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
  if (!drink) return;
  drink.price = Math.max(1, Math.floor(Number(price) || 1));
  saveGame();
}

// 顾客对每种饮品都有自己的预算和口味偏好。标价越超过顾客愿付价格，越难成交。
function getPurchaseChance(drink) {
  const fairPrice = drink.cost * 2.5;
  const budgetFactor = 0.8 + Math.random() * 0.55;
  const tasteFactor = 0.85 + Math.random() * 0.3;
  const willingnessToPay = fairPrice * budgetFactor * tasteFactor;
  const pricePressure = drink.price / willingnessToPay;
  const reputationBonus = (game.reputation - 50) / 250;
  const chance = 0.9 - Math.max(0, pricePressure - 0.75) * 0.6 + reputationBonus;

  return {
    chance: clamp(chance, 0.05, 0.97),
    fairPrice,
    willingnessToPay
  };
}

function startDay() {
  if (game.open) return;
  game.open = true;
  game.sales = 0;

  const customers = 4 + Math.floor(Math.random() * 4) + Math.floor(game.reputation / 30);
  let sold = 0;
  let income = 0;
  let satisfaction = 0;
  let consideredCustomers = 0;

  for (let i = 0; i < customers; i++) {
    const available = game.drinks.filter((drink) => drink.stock > 0);
    if (!available.length) break;

    const drink = available[Math.floor(Math.random() * available.length)];
    const { chance, fairPrice, willingnessToPay } = getPurchaseChance(drink);
    consideredCustomers += 1;

    if (Math.random() < chance) {
      drink.stock -= 1;
      game.coins += drink.price;
      income += drink.price;
      sold += 1;

      // 合理价位带来好评；明显高于参考价会让顾客觉得贵。
      if (drink.price <= fairPrice * 1.05) satisfaction += 1;
      else if (drink.price > fairPrice * 1.35) satisfaction -= 1;
    } else if (drink.price > willingnessToPay) {
      // 顾客因价格超预算离开，会降低对店铺的印象。
      satisfaction -= 1;
    }
  }

  const oldReputation = game.reputation;
  const reputationChange = consideredCustomers
    ? clamp(Math.round(satisfaction / Math.max(2, consideredCustomers * 0.6)), -3, 3)
    : 0;
  game.reputation = clamp(game.reputation + reputationChange, 0, 100);
  game.sales = sold;
  game.open = false;

  const reputationText = reputationChange > 0
    ? `好感度 +${reputationChange}`
    : reputationChange < 0
      ? `好感度 ${reputationChange}`
      : "好感度不变";
  game.log.unshift(`第 ${game.day} 天卖出 ${sold} 杯，收入 $${income}；${reputationText}`);
  game.log = game.log.slice(0, 20);
  game.day += 1;

  render();
  saveGame();
  setMessage(`营业结束！卖出 ${sold} 杯，收入 $${income}。${reputationText}。价格贴近顾客预算更容易成交。`);
}

$("stockList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-buy]");
  if (button) buyStock(button.dataset.buy);
});

$("stockList").addEventListener("change", (event) => {
  if (event.target.dataset.price) setPrice(event.target.dataset.price, event.target.value);
});

$("openButton").addEventListener("click", startDay);
$("saveButton").addEventListener("click", () => saveGame(true));

$("pauseButton").addEventListener("click", () => {
  saveGame();
  $("pauseDialog").showModal();
});

$("resumeButton").addEventListener("click", () => {
  $("pauseDialog").close();
});

window.addEventListener("beforeunload", () => saveGame());

render();
saveGame();
// 进度每天、进货和定价后都会保存在浏览器中。
// 关闭页面或刷新后会自动读取上次存档。
