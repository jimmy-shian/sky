# 快速修復指南

## ✅ 已完成

### 1. 自定義 Select 動畫
- ✅ 創建 `custom-select.css`
- ✅ 創建 `src/custom-select.js`  
- ✅ 在 `index.html` 中引入

**使用方法**：頁面載入後自動應用到所有 select 元素

---

## ⏳ 待處理（按優先級排序）

### 🔴 高優先級 - 立即修復

#### 1. 匿名發布勾選框位置
**問題**：勾選框位置不對齊

**解決方案**：
```html
<!-- 修改 index.html 第 275-278 行 -->
<div class="form-group">
    <label for="authorName">作者名稱</label>
    <input type="text" id="authorName" placeholder="請輸入作者名稱（可選）">
</div>
<div class="form-group" style="display: flex; align-items: center; gap: 0.5rem;">
    <input type="checkbox" id="isAnonymous" style="width: auto; margin: 0;">
    <label for="isAnonymous" style="margin: 0; cursor: pointer;">匿名發布</label>
</div>
```

#### 2. 模態視窗點擊外部關閉
**問題**：編輯視窗點空白處無法關閉

**解決方案**：在 `src/app.js` 的 `initModals` 函數中添加：
```javascript
// 為所有模態視窗添加點擊外部關閉
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
});
```

#### 3. Admin 導航按鈕顯示
**問題**：手機版導航按鈕未顯示

**當前狀態**：已在 admin.html 添加響應式 CSS，但可能需要檢查 z-index 和 display 屬性

**檢查點**：
- 確認 `.nav-menu` 的 CSS
- 確認沒有其他元素遮擋
- 測試在實際手機上的顯示

---

### 🟡 中優先級 - 功能增強

#### 4. YouTube 頭像自動抓取
**實現步驟**：

1. 在創作者表單添加 URL 監聽：
```javascript
document.getElementById('creatorLink').addEventListener('blur', function() {
    const url = this.value;
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
        const videoId = extractYouTubeID(url);
        if (videoId) {
            const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
            document.getElementById('creatorAvatar').value = thumbnailUrl;
        }
    }
});

function extractYouTubeID(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
}
```

#### 5. 社群創作分享檔案網址
**數據庫更新**：
```sql
ALTER TABLE community_content ADD COLUMN file_url TEXT;
```

**表單更新**：
在 index.html 添加欄位（line 240-250 附近）：
```html
<div class="form-group">
    <label for="fileUrl">分享檔案網址（選填）</label>
    <input type="url" id="fileUrl" placeholder="Google Drive、Dropbox 等分享連結">
    <small style="color: #666;">可選填檔案分享連結，如 Google Drive、Dropbox 等</small>
</div>
```

**提交邏輯更新**：
在 `handleFormSubmit` 中添加：
```javascript
if (section === 'community') {
    postData.file_url = document.getElementById('fileUrl').value || null;
}
```

---

### 🟢 低優先級 - 管理功能

#### 6. Admin 內容管理排序和篩選

**添加篩選下拉選單**（admin.html）：
```html
<div style="margin-bottom: 1rem; display: flex; gap: 1rem; align-items: center;">
    <select id="categoryFilter">
        <option value="">全部分類</option>
        <option value="復刻先祖">復刻先祖</option>
        <option value="新季節">新季節</option>
        <option value="官方公告">官方公告</option>
        <option value="新手教學">新手教學</option>
        <option value="攻略心得">攻略心得</option>
        <option value="其他">其他</option>
    </select>
    
    <select id="sortBy">
        <option value="created_at">時間排序</option>
        <option value="likes_count">點讚數排序</option>
        <option value="report_count">檢舉數排序</option>
    </select>
</div>
```

**篩選邏輯**（admin.js）：
```javascript
async function loadPosts() {
    const category = document.getElementById('categoryFilter').value;
    const sortBy = document.getElementById('sortBy').value;
    
    let query = supabase.from('posts').select('*');
    
    if (category) {
        query = query.eq('category', category);
    }
    
    query = query.order(sortBy, { ascending: false });
    
    const { data, error } = await query;
    // ... render data
}
```

#### 7. 光翼詳細位置
**這是最大的任務** - 需要手動整理 120+ 個光翼位置

**數據範例**：
```javascript
{
    id: 'morning-island',
    name: '晨島',
    wingCount: 9,
    locations: [
        { id: 1, title: '洞窟入口', description: '進入第一個洞窟後，左側石頭後方', checked: false },
        { id: 2, title: '雲洞', description: '飛到最高的雲洞中', checked: false },
        { id: 3, title: '遺跡廣場', description: '遺跡廣場中央的光柱旁', checked: false },
        // ... 更多位置
    ]
}
```

**建議**：
1. 先在 Excel/Google Sheets 整理所有位置
2. 轉換為 JSON 格式
3. 批量導入到 wings.html

---

## 📋 快速執行清單

### 今天可以完成：
1. [ ] 修復匿名勾選框位置
2. [ ] 添加模態視窗點擊外部關閉
3. [ ] 測試 Admin 導航按鈕顯示
4. [ ] 實現 YouTube 頭像自動抓取

### 需要準備數據：
5. [ ] 整理光翼詳細位置數據
6. [ ] 更新數據庫添加 file_url 欄位

### 後續優化：
7. [ ] Admin 排序篩選功能
8. [ ] 批量操作功能

---

## 🔧 測試步驟

### 測試 Custom Select：
1. 打開 index.html
2. 點擊任一 select
3. 確認展開動畫流暢
4. 選擇選項後確認值正確

### 測試匿名發布：
1. 勾選匿名
2. 確認作者欄位禁用
3. 提交後檢查數據庫

### 測試模態關閉：
1. 打開任一模態視窗
2. 點擊背景空白處
3. 確認視窗關閉

---

**建議執行順序**：
1. 先修復 UI 問題（勾選框、模態關閉）
2. 再添加功能（YouTube 頭像、檔案網址）
3. 最後整理數據（光翼位置）
