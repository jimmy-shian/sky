# 快速開始指南

## 🚀 5分鐘快速部署

### 步驟 1：設定 Supabase 資料庫（2分鐘）

1. 登入 [Supabase](https://supabase.com/)
2. 點擊左側的 **SQL Editor**
3. 點擊 **New Query**
4. 複製並貼上 `database-setup.sql` 的完整內容
5. 點擊 **Run** 執行
6. ✅ 完成！資料庫已設定好

### 步驟 2：本地測試（1分鐘）

在終端機/命令提示字元中執行：

```bash
cd "C:\Users\user\Downloads\光遇網站系統問卷調查"
python -m http.server 8000
```

然後在瀏覽器中開啟：`http://localhost:8000`

### 步驟 3：部署到 GitHub Pages（2分鐘）

#### 方法 A：使用 Git（推薦）

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/你的用戶名/你的repo名.git
git push -u origin main
```

#### 方法 B：手動上傳

1. 在 GitHub 創建新 repository
2. 將所有檔案拖曳上傳
3. 在 Settings → Pages 中啟用 GitHub Pages

### 步驟 4：開始使用

1. 訪問你的網站：`https://你的用戶名.github.io/你的repo名/`
2. 訪問管理後台：`https://你的用戶名.github.io/你的repo名/admin.html`
3. 輸入密碼：`skychildren2025`
4. 開始管理內容！

---

## 📝 常用操作

### 新增文章

1. 前往 `admin.html`
2. 輸入密碼登入
3. 點擊「文章管理」標籤
4. 點擊任一文章的「編輯」
5. 修改內容並保存

### 上傳圖片

1. 在編輯器中找到「圖片上傳」區域
2. 拖曳圖片或點擊上傳
3. 圖片會自動壓縮和預覽
4. 點擊保存

### 設定顯示時間

1. 在編輯器中找到「顯示時間設定」
2. 設定開始時間和結束時間
3. 留空表示永久顯示

### 使用 Markdown

在內容區域使用工具欄：
- **粗體**：選擇文字後點擊「粗體」按鈕
- *斜體*：點擊「斜體」按鈕
- # 標題：點擊「標題」按鈕

---

## 🔐 安全設定

### 修改密碼

編輯 `admin.js` 和 `app.js`，找到：
```javascript
const ADMIN_PASSWORD = 'skychildren2025';
```
改成：
```javascript
const ADMIN_PASSWORD = '你的新密碼';
```

---

## 🆘 遇到問題？

### 問題：看不到資料
**解決**：確認 `database-setup.sql` 已執行完成

### 問題：無法登入後台
**解決**：確認密碼是 `skychildren2025`

### 問題：圖片無法上傳
**解決**：確認圖片小於 2MB

### 問題：點讚不起作用
**解決**：清除瀏覽器快取後重試

---

## 📚 詳細文檔

- [完整更新說明](UPDATE_NOTES.md)
- [部署指南](DEPLOYMENT_GUIDE.md)
- [本地測試](LOCAL_TESTING.md)
- [專案說明](README.md)

---

## ✨ 核心功能

✅ 響應式設計  
✅ Markdown 編輯器  
✅ 圖片上傳與畫廊  
✅ 點讚系統  
✅ 管理員後台  
✅ 顯示時間排程  
✅ 限流保護  
✅ 光影效果  

---

**開始建立您的光遇社群吧！** 🌟
