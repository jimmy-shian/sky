# 光遇教學網站 - 部署指南

## 📋 部署前準備

在開始部署之前，請確保您已經：
1. ✅ 擁有 GitHub 帳號
2. ✅ 擁有 Supabase 帳號並已建立專案
3. ✅ 已完成資料庫設定

## 🗄️ 步驟一：設定 Supabase 資料庫

### 1.1 登入 Supabase

前往 [Supabase](https://supabase.com/) 並登入您的帳號。

### 1.2 執行資料庫設定

1. 在 Supabase Dashboard 中，點擊左側選單的 **SQL Editor**
2. 點擊 **New Query**
3. 複製 `database-setup.sql` 檔案的全部內容
4. 貼上到 SQL Editor
5. 點擊 **Run** 執行

### 1.3 驗證資料庫設定

執行完成後，請檢查：
1. 前往 **Table Editor**，確認已建立 3 個表格：
   - `posts`
   - `community_content`
   - `creators`
2. 點擊每個表格，確認有範例資料

### 1.4 確認 API 金鑰

1. 在 Supabase Dashboard 中，點擊左下角的 **Settings** (齒輪圖示)
2. 點擊 **API**
3. 確認您的：
   - **URL**: 應該是 `https://sbydnycybxzgntnjekun.supabase.co`
   - **anon public key**: 應該已經在 `app.js` 中正確設定

## 🚀 步驟二：部署到 GitHub Pages

### 2.1 建立 GitHub Repository

1. 登入 [GitHub](https://github.com/)
2. 點擊右上角的 **+** → **New repository**
3. 填寫資訊：
   - **Repository name**: `sky-tutorial-website` (或任何您喜歡的名稱)
   - **Description**: 光遇教學網站
   - **Public** (必須是公開的才能使用 GitHub Pages 免費版)
4. **不要**勾選 "Initialize this repository with a README"
5. 點擊 **Create repository**

### 2.2 上傳程式碼到 GitHub

#### 方式一：使用 Git 命令列（推薦）

1. 開啟終端機/命令提示字元
2. 切換到專案目錄：
```bash
cd "C:\Users\user\Downloads\光遇網站系統問卷調查"
```

3. 初始化 Git 儲存庫：
```bash
git init
```

4. 新增所有檔案：
```bash
git add .
```

5. 提交變更：
```bash
git commit -m "Initial commit: 光遇教學網站"
```

6. 設定主分支名稱：
```bash
git branch -M main
```

7. 連結到 GitHub repository (請替換成您的使用者名稱和 repo 名稱)：
```bash
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
```

8. 推送到 GitHub：
```bash
git push -u origin main
```

#### 方式二：使用 GitHub Desktop（較簡單）

1. 下載並安裝 [GitHub Desktop](https://desktop.github.com/)
2. 登入您的 GitHub 帳號
3. 點擊 **File** → **Add local repository**
4. 選擇專案資料夾
5. 點擊 **Publish repository**
6. 確認資訊後點擊 **Publish**

#### 方式三：手動上傳（最簡單）

1. 前往您剛建立的 GitHub repository 頁面
2. 點擊 **uploading an existing file**
3. 將以下檔案拖曳上傳：
   - `index.html`
   - `styles.css`
   - `app.js`
   - `README.md`
   - `.gitignore`
   - `database-setup.sql`
   - `DEPLOYMENT_GUIDE.md`
4. 在 "Commit changes" 欄位填寫：`Initial commit`
5. 點擊 **Commit changes**

### 2.3 啟用 GitHub Pages

1. 在您的 GitHub repository 頁面，點擊 **Settings**
2. 在左側選單中找到 **Pages**
3. 在 **Source** 下：
   - **Branch**: 選擇 `main`
   - **Folder**: 選擇 `/ (root)`
4. 點擊 **Save**
5. 等待約 1-2 分鐘

### 2.4 訪問您的網站

部署完成後，您會看到一個綠色的通知，顯示：
```
Your site is published at https://YOUR_USERNAME.github.io/YOUR_REPO_NAME/
```

點擊這個連結即可訪問您的網站！

## ✅ 驗證部署

### 檢查清單

- [ ] 網站能正常開啟
- [ ] 能看到首頁的英雄區塊
- [ ] 導航選單能正常運作
- [ ] "最新消息" 區塊顯示範例文章
- [ ] "遊戲攻略" 區塊顯示範例文章
- [ ] "社群創作" 區塊顯示範例內容
- [ ] "創作者" 區塊顯示範例創作者
- [ ] 能點擊 "新增" 按鈕並看到表單
- [ ] 能提交新內容
- [ ] 能查看內容詳情
- [ ] 能刪除內容（輸入密碼：`skychildren2025`）

## 🔧 常見問題排除

### Q1: 網站顯示 404 錯誤

**解決方案：**
1. 確認 GitHub Pages 已正確啟用
2. 確認選擇的是 `main` branch 和 `/ (root)` 資料夾
3. 等待幾分鐘讓 GitHub 完成部署
4. 清除瀏覽器快取後重新整理

### Q2: 看不到任何資料

**解決方案：**
1. 按 F12 開啟開發者工具，查看 Console 是否有錯誤
2. 確認 Supabase 資料庫已正確設定
3. 確認 `app.js` 中的 Supabase URL 和 Key 正確
4. 確認 RLS 政策已正確設定
5. 確認表格中有資料

### Q3: CORS 錯誤

**解決方案：**
1. 前往 Supabase Dashboard
2. 點擊 **Settings** → **API**
3. 在 **CORS** 設定中，新增您的 GitHub Pages URL
4. 格式：`https://YOUR_USERNAME.github.io`

### Q4: 無法新增或刪除內容

**解決方案：**
1. 檢查 Supabase RLS 政策是否正確
2. 再次執行 `database-setup.sql` 中的政策設定
3. 確認刪除時使用的密碼是：`skychildren2025`

### Q5: 手機版選單無法顯示

**解決方案：**
1. 清除瀏覽器快取
2. 確認所有 CSS 和 JS 檔案都已上傳
3. 檢查開發者工具的 Console 是否有載入錯誤

## 🔄 更新網站

當您想更新網站內容時：

### 使用 Git 命令列：
```bash
git add .
git commit -m "更新說明"
git push
```

### 使用 GitHub Desktop：
1. 在 GitHub Desktop 中查看變更
2. 填寫 commit 訊息
3. 點擊 **Commit to main**
4. 點擊 **Push origin**

### 手動上傳：
1. 前往 GitHub repository
2. 找到要更新的檔案
3. 點擊檔案名稱
4. 點擊鉛筆圖示 (Edit)
5. 進行修改
6. 點擊 **Commit changes**

## 📱 分享您的網站

部署完成後，您可以：
1. 在 README.md 中新增網站連結
2. 分享給光遇玩家社群
3. 在社群媒體上推廣

## 🎉 恭喜！

您已成功將光遇教學網站部署到 GitHub Pages！

現在您可以：
- 新增更多遊戲攻略
- 收集玩家創作
- 推薦優質創作者
- 持續更新最新消息

## 📞 需要協助？

如果遇到任何問題：
1. 查看 [GitHub Pages 說明文件](https://docs.github.com/en/pages)
2. 查看 [Supabase 說明文件](https://supabase.com/docs)
3. 在 GitHub repository 中開啟 Issue

---

祝您使用愉快！✨
