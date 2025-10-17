# 共用組件使用說明

## 📁 組件結構

```
components/
├── navbar.html          # 導航欄
├── footer.html          # 頁尾
├── load-components.js   # 自動載入組件的腳本
└── README.md           # 本文件
```

---

## 🚀 使用方法

### 方法1：自動載入（推薦）

在 HTML 的 `<head>` 中引入腳本：

```html
<!DOCTYPE html>
<html lang="zh-TW">
<head>
    <meta charset="UTF-8">
    <title>頁面標題</title>
    <link rel="stylesheet" href="styles.css">
    
    <!-- 引入共用組件載入腳本 -->
    <script src="components/load-components.js" defer></script>
</head>
<body>
    <!-- Navbar 和 Footer 會自動載入 -->
    <!-- 這裡放頁面內容 -->
</body>
</html>
```

**優點：**
- ✅ 自動載入，無需手動操作
- ✅ 統一管理，修改一次全部生效
- ✅ 支持隨機圖標、當前頁面高亮

---

### 方法2：手動引入（適用於特殊情況）

如果需要更精確的控制，可以手動引入：

```html
<!DOCTYPE html>
<html lang="zh-TW">
<head>
    <meta charset="UTF-8">
    <title>頁面標題</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <!-- 手動引入 Navbar -->
    <div id="navbar-container"></div>
    
    <!-- 頁面內容 -->
    <main>
        <!-- ... -->
    </main>
    
    <!-- 手動引入 Footer -->
    <div id="footer-container"></div>
    
    <script>
        // 載入 Navbar
        fetch('components/navbar.html')
            .then(response => response.text())
            .then(html => {
                document.getElementById('navbar-container').innerHTML = html;
                initNavbar(); // 初始化
            });
        
        // 載入 Footer
        fetch('components/footer.html')
            .then(response => response.text())
            .then(html => {
                document.getElementById('footer-container').innerHTML = html;
            });
    </script>
</body>
</html>
```

---

## 📝 修改現有頁面

### 步驟1：移除舊的 Navbar 和 Footer

在 HTML 中刪除：
```html
<!-- 刪除這些 -->
<nav class="navbar">...</nav>
<footer class="footer">...</footer>
```

### 步驟2：引入共用組件腳本

在 `<head>` 中添加：
```html
<script src="components/load-components.js" defer></script>
```

### 步驟3：測試

重新載入頁面，確認：
- ✅ Navbar 正確顯示
- ✅ Footer 正確顯示
- ✅ 隨機圖標正常
- ✅ 當前頁面高亮正確

---

## 🎨 自定義 Navbar

### 修改導航連結

編輯 `components/navbar.html`：

```html
<ul class="nav-menu">
    <li><a href="index.html#home" class="nav-link">首頁</a></li>
    <li><a href="index.html#news" class="nav-link">最新消息</a></li>
    <!-- 添加新的連結 -->
    <li><a href="new-page.html" class="nav-link">新頁面</a></li>
</ul>
```

### 修改品牌名稱

```html
<div class="nav-brand">
    <img id="navIcon" src="" alt="Sky Icon" class="nav-icon">
    <span class="nav-brand-text">你的網站名稱</span> <!-- 這裡修改 -->
</div>
```

---

## 🎨 自定義 Footer

編輯 `components/footer.html`：

```html
<footer class="footer">
    <div class="container">
        <p>&copy; 2025 你的網站名稱</p> <!-- 修改版權信息 -->
        <p>Made with <i class="fas fa-heart"></i> by 你的團隊</p>
        <!-- 添加其他元素 -->
    </div>
</footer>
```

---

## ⚙️ 自定義初始化

如果需要自定義初始化邏輯，編輯 `components/load-components.js`：

```javascript
function initNavbar() {
    // 隨機圖標
    const navIcons = ['img/sky.png', 'img/sky_2.png', 'img/sky_moom.png'];
    const randomNavIcon = navIcons[Math.floor(Math.random() * navIcons.length)];
    document.getElementById('navIcon').src = randomNavIcon;
    
    // 當前頁面高亮
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-link').forEach(link => {
        const href = link.getAttribute('href');
        if (href && href.includes(currentPage)) {
            link.classList.add('active');
        }
    });
    
    // 添加你的自定義邏輯
    console.log('Navbar 已初始化');
}
```

---

## 🔍 故障排除

### 問題1：組件沒有顯示

**原因：** 路徑錯誤

**解決：** 確認文件結構
```
your-website/
├── components/
│   ├── navbar.html
│   ├── footer.html
│   └── load-components.js
├── index.html  ← 從這裡引用
└── other-page.html
```

如果 HTML 在子目錄中，調整路徑：
```html
<script src="../components/load-components.js" defer></script>
```

### 問題2：樣式錯亂

**原因：** CSS 路徑問題

**解決：** 確認 `styles.css` 已正確引入
```html
<link rel="stylesheet" href="styles.css">
```

### 問題3：圖標不顯示

**原因：** 圖片路徑錯誤

**解決：** 檢查 `img/` 目錄結構
```
your-website/
├── img/
│   ├── sky.png
│   ├── sky_2.png
│   └── sky_moom.png
```

### 問題4：手機選單不工作

**原因：** JavaScript 未執行

**解決：** 
1. 確認使用 `defer` 屬性
2. 檢查 Console 是否有錯誤
3. 確認 jQuery 或其他庫沒有衝突

---

## 🎯 最佳實踐

### 1. 使用相對路徑
```html
<!-- ✅ 好 -->
<script src="components/load-components.js" defer></script>

<!-- ❌ 壞 -->
<script src="/components/load-components.js" defer></script>
```

### 2. 添加 defer 屬性
```html
<!-- ✅ 好 - 確保 DOM 載入完成 -->
<script src="components/load-components.js" defer></script>

<!-- ❌ 壞 - 可能導致元素找不到 -->
<script src="components/load-components.js"></script>
```

### 3. 保持組件簡潔
- 只放通用內容
- 特殊頁面需求在頁面中處理
- 避免過度依賴組件

### 4. 測試所有頁面
修改組件後，測試：
- ✅ 首頁
- ✅ 內頁
- ✅ 子目錄頁面
- ✅ 手機版

---

## 📊 性能優化

### 1. 使用緩存
瀏覽器會自動緩存組件文件，無需額外配置。

### 2. 最小化 HTTP 請求
```javascript
// 可以考慮將所有組件合併為一個文件
// 但這會失去模組化的優勢，需要權衡
```

### 3. 異步載入
```javascript
// 組件已經是異步載入的
// 不會阻塞頁面渲染
```

---

## 🔄 版本控制

建議在組件文件中添加版本註釋：

```html
<!-- Navbar Component v1.0 - Last updated: 2025-10-16 -->
<nav class="navbar">
    <!-- ... -->
</nav>
```

---

## 📞 技術支援

如有問題：
1. 檢查 Console 是否有錯誤
2. 確認文件路徑正確
3. 測試網路連線
4. 查看瀏覽器相容性

---

## ✅ 已應用頁面清單

使用此文檔來追蹤哪些頁面已經使用共用組件：

- [ ] index.html
- [ ] wings.html
- [ ] admin.html
- [ ] detail.html
- [ ] 其他頁面...

---

## 🎉 總結

使用共用組件的好處：
- ✅ 統一管理
- ✅ 修改一次，全部生效
- ✅ 減少重複代碼
- ✅ 易於維護

**開始使用共用組件，讓網站管理更輕鬆！** 🚀
