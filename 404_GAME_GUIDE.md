# 404 翻牌記憶遊戲說明

## 🎮 遊戲特色

### 頁面功能
1. ✅ 顯示 404 錯誤訊息
2. ✅ 回到首頁按鈕
3. ✅ 翻牌記憶遊戲

### 遊戲規則
- **遊戲板：** 4 行 × 8 列 = 32 張牌（16 對）
- **目標：** 找出所有配對的卡片
- **計時：** 記錄遊戲時間
- **計數：** 統計翻牌次數

---

## 🎯 遊戲功能

### 1. 開始遊戲
- 點擊「開始遊戲」按鈕
- 所有卡片會展示 **1 秒鐘**
- 然後卡片翻回，開始計時

### 2. 翻牌規則
- 每次可以翻開 **2 張卡片**
- 如果圖案相同 → **配對成功**（綠色）
- 如果圖案不同 → **翻回去**
- 繼續直到找出所有配對

### 3. 偷看功能 👀
- 每局有 **1 次** 偷看機會
- 點擊「偷看一次」按鈕
- 所有未配對的卡片會顯示 **2 秒**
- 使用後此功能消失

### 4. 遊戲統計
- **時間：** 從開始到完成的秒數
- **翻牌：** 總共翻牌次數
- **配對：** 已配對 / 總對數

### 5. 遊戲結束
- 配對所有卡片後遊戲結束
- 顯示最終成績
- 可以「再玩一次」

---

## 🎨 使用的圖標

當前使用 16 種 Font Awesome 圖標：

| 圖標 | 類別 | 說明 |
|------|------|------|
| ❤️ `fa-heart` | 基礎 | 愛心 |
| ⭐ `fa-star` | 基礎 | 星星 |
| 🌙 `fa-moon` | 天空 | 月亮 |
| ☀️ `fa-sun` | 天空 | 太陽 |
| ☁️ `fa-cloud` | 天空 | 雲朵 |
| 🔥 `fa-fire` | 元素 | 火焰 |
| ❄️ `fa-snowflake` | 元素 | 雪花 |
| ⚡ `fa-bolt` | 元素 | 閃電 |
| 💎 `fa-gem` | 物品 | 寶石 |
| 👑 `fa-crown` | 物品 | 皇冠 |
| 🏆 `fa-trophy` | 物品 | 獎盃 |
| 🎁 `fa-gift` | 物品 | 禮物 |
| 🎵 `fa-music` | 其他 | 音樂 |
| 🔔 `fa-bell` | 其他 | 鈴鐺 |
| 🚩 `fa-flag` | 其他 | 旗幟 |
| 🚀 `fa-rocket` | 其他 | 火箭 |

---

## 🔧 自定義圖標

### 方法1：修改現有圖標

編輯 `404.html` 中的 `ICONS` 陣列：

```javascript
const ICONS = [
    'fa-heart', 'fa-star', 'fa-moon', 'fa-sun',     // 第1-4對
    'fa-cloud', 'fa-fire', 'fa-snowflake', 'fa-bolt', // 第5-8對
    'fa-gem', 'fa-crown', 'fa-trophy', 'fa-gift',   // 第9-12對
    'fa-music', 'fa-bell', 'fa-flag', 'fa-rocket'   // 第13-16對
];
```

### 方法2：使用光遇相關圖標

```javascript
const ICONS = [
    'fa-feather-pointed',  // 羽毛（光翼）
    'fa-fire',             // 蠟燭
    'fa-heart',            // 愛心
    'fa-star',             // 星星
    'fa-hands-praying',    // 祈禱
    'fa-lightbulb',        // 光明
    'fa-snowflake',        // 雪花
    'fa-sun',              // 太陽
    'fa-moon',             // 月亮
    'fa-cloud',            // 雲朵
    'fa-mountain',         // 山
    'fa-tree',             // 樹
    'fa-water',            // 水
    'fa-wind',             // 風
    'fa-ghost',            // 靈魂
    'fa-dove'              // 鴿子
];
```

### 方法3：使用表情符號

```javascript
// 將 <i class="fas ${card.icon}"></i> 改為
// <span>${card.icon}</span>

const ICONS = [
    '🕯️', '❤️', '⭐', '🌙', 
    '☀️', '☁️', '🔥', '❄️',
    '💎', '👑', '🏆', '🎁',
    '🎵', '🔔', '🚩', '🚀'
];
```

---

## 🎨 自定義外觀

### 修改配色

```css
/* 背景漸層 */
background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);

/* 卡片背面（未翻開） */
.card {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

/* 卡片正面（翻開） */
.card.flipped {
    background: white;
    color: #667eea;
}

/* 配對成功 */
.card.matched {
    background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
}
```

### 修改遊戲板大小

```css
/* 當前：4x8 */
.game-board {
    grid-template-columns: repeat(8, 1fr);
}

/* 改為 5x8 需要：
   1. 修改 CSS
   2. 修改 JavaScript ROWS = 5
   3. 修改 TOTAL_PAIRS = 20
   4. 在 ICONS 陣列增加 4 個圖標
*/
```

### 修改卡片圓角

```css
.card {
    border-radius: 10px; /* 調整這裡 */
}
```

---

## 📱 響應式設計

### 桌面版（> 768px）
- 8 列布局
- 大圖標（2rem）
- 水平統計顯示

### 手機版（≤ 768px）
- 4 列布局（相同卡片，只是排列不同）
- 小圖標（1.5rem）
- 垂直統計顯示

```css
@media (max-width: 768px) {
    .game-board {
        grid-template-columns: repeat(4, 1fr);
    }
}
```

---

## ⚙️ 遊戲設定

### 可調整參數

```javascript
// 遊戲板大小
const ROWS = 4;        // 行數
const COLS = 8;        // 列數
const TOTAL_PAIRS = 16; // 總對數

// 時間設定
1000  // 開始前展示時間（毫秒）
600   // 翻牌動畫時間
400   // 翻回動畫時間
2000  // 偷看顯示時間

// 偷看次數
let peekUsed = 0;  // 已使用次數
最大次數：1（可以修改為 2 或更多）
```

---

## 🎯 遊戲難度調整

### 簡單模式（3x6 = 18張，9對）
```javascript
const ROWS = 3;
const COLS = 6;
const TOTAL_PAIRS = 9;
const ICONS = [...]; // 9個圖標
```

### 中等模式（4x8 = 32張，16對）
```javascript
// 當前設定
```

### 困難模式（5x10 = 50張，25對）
```javascript
const ROWS = 5;
const COLS = 10;
const TOTAL_PAIRS = 25;
const ICONS = [...]; // 25個圖標
```

---

## 🔍 技術細節

### 核心功能

#### 1. 洗牌算法（Fisher-Yates）
```javascript
function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}
```

#### 2. 翻牌邏輯
```javascript
1. 檢查遊戲狀態（已開始、可翻牌）
2. 檢查卡片狀態（未翻開、未配對）
3. 翻開卡片，加入 flippedCards 陣列
4. 如果翻開 2 張，檢查配對
5. 配對成功 → 標記為 matched
6. 配對失敗 → 翻回去
```

#### 3. 計時器
```javascript
setInterval(() => {
    timer++;
    updateStats();
}, 1000);
```

---

## 🎨 動畫效果

### 1. Hover 效果
```css
.card:hover {
    transform: translateY(-5px);
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3);
}
```

### 2. 配對動畫
```css
@keyframes matchAnimation {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.1); }
}
```

### 3. 完成動畫
```css
@keyframes slideDown {
    from {
        opacity: 0;
        transform: translateY(-20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
```

---

## 🐛 故障排除

### 問題1：圖標不顯示
**原因：** Font Awesome CDN 載入失敗

**解決：**
```html
<!-- 確認 CDN 連結正確 -->
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
```

### 問題2：點擊無反應
**原因：** JavaScript 錯誤

**解決：**
1. 打開 Console (F12)
2. 查看錯誤訊息
3. 檢查函數名稱拼寫

### 問題3：卡片排列錯亂
**原因：** CSS Grid 設定錯誤

**解決：**
```css
.game-board {
    display: grid;
    grid-template-columns: repeat(8, 1fr); /* 確認列數 */
}
```

---

## 📊 效能優化

### 1. 減少重繪
- 使用 CSS transform 而非 top/left
- 使用 class 切換而非直接修改樣式

### 2. 事件委託
- 可以改為在 gameBoard 上監聽點擊
- 減少事件監聽器數量

### 3. 防抖
- 連續點擊時暫時禁用（已實現）

---

## 🎉 未來增強

### 可能的改進
1. 難度選擇（簡單/中等/困難）
2. 排行榜（最快時間）
3. 音效（翻牌、配對、完成）
4. 主題切換（深色/淺色）
5. 多人模式
6. 更多圖標集（動物、食物等）
7. 保存最佳成績（LocalStorage）
8. 分享功能（社交媒體）

---

## 🎯 總結

**404 翻牌記憶遊戲** 提供了：
- ✅ 有趣的404頁面體驗
- ✅ 完整的記憶遊戲
- ✅ 美觀的UI設計
- ✅ 流暢的動畫效果
- ✅ 響應式布局
- ✅ 可自定義配置

**讓錯誤頁面也變得有趣！** 🎮
