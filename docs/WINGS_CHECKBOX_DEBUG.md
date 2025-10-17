# Wings 勾選功能除錯報告

## 勾選流程分析

### 主區域光翼
1. **wingKey 生成**: `${map.id}_${index}`
   - 例如：`morning-island_0`, `morning-island_1`
2. **onClick 事件**: 點擊整個區塊 → `document.getElementById('checkbox_${wingKey}').click()`
3. **onChange 事件**: `toggleWingCollection('${map.id}', ${index})`
4. **localStorage key**: `${map.id}_${index}`

### 子區域光翼
1. **wingKey 生成**: `${subArea.id}_${subIndex}`
   - 例如：`prophecy-cave_0`, `sanctuary-islands_0`
2. **onClick 事件**: 點擊整個區塊 → `document.getElementById('checkbox_${wingKey}').click()`
3. **onChange 事件**: `toggleWingCollection('${subArea.id}', ${subIndex})`
4. **localStorage key**: `${subArea.id}_${subIndex}`

## 函數檢查

### toggleWingCollection(mapId, index)
```javascript
const key = `${mapId}_${index}`;  // ✅ 正確組合 key
if (collected[key]) {
    delete collected[key];
} else {
    collected[key] = true;
}
saveCollectedWings(collected);
updateCollectionStats();
```
**狀態**: ✅ 正確

### updateLocationStyle(checkbox)
```javascript
const wingLocation = checkbox.closest('.wing-location');
if (checkbox.checked) {
    wingLocation.classList.add('collected');
} else {
    wingLocation.classList.remove('collected');
}
```
**狀態**: ✅ 正確

### updateMapStats(mapId)
**問題**: 只計算主區域的光翼，不包括子區域！

**當前邏輯**:
```javascript
// 計算主區域光翼
for (let i = 0; i < map.locations.length; i++) {
    totalInMap++;
    if (collected[`${mapId}_${i}`]) {  // ✅ 主區域正確
        collectedInMap++;
    }
}

// 計算子區域光翼
if (map.subAreas && map.subAreas.length > 0) {
    map.subAreas.forEach(subArea => {
        for (let i = 0; i < subArea.locations.length; i++) {
            totalInMap++;
            if (collected[`${subArea.id}_${i}`]) {  // ✅ 子區域正確
                collectedInMap++;
            }
        }
    });
}
```
**狀態**: ✅ 邏輯正確

## 測試步驟

### 測試 1：主區域勾選
1. 打開雲野地圖
2. 勾選第一個光翼
3. ✅ 檢查背景是否變綠
4. ✅ 檢查 localStorage 是否保存 `cloud-wilds_0: true`
5. ✅ 檢查進度是否更新為 `1 / 24`

### 測試 2：子區域勾選
1. 繼續在雲野地圖
2. 滾動到「聖島」子區域
3. 勾選第一個光翼
4. ✅ 檢查背景是否變綠
5. ✅ 檢查 localStorage 是否保存 `sanctuary-islands_0: true`
6. ✅ 檢查進度是否更新為 `2 / 24`

### 測試 3：取消勾選
1. 取消勾選任一光翼
2. ✅ 檢查背景是否恢復白色
3. ✅ 檢查 localStorage 是否移除該 key
4. ✅ 檢查進度是否正確減少

### 測試 4：總進度統計
1. 勾選多個光翼（主區域 + 子區域）
2. 返回首頁
3. ✅ 檢查總進度是否正確顯示

## 可能的問題

### 問題 1：localStorage key 衝突
如果不同地圖的子區域使用相同的 ID，會導致衝突。

**檢查**:
- ✅ `morning-island` 主區域
- ✅ `prophecy-cave` 子區域（晨島）
- ✅ `cloud-wilds` 主區域
- ✅ `sanctuary-islands` 子區域（雲野）
- ✅ `prairie-peaks` 子區域（雲野）

**結論**: 所有 ID 都是唯一的，不會衝突 ✅

### 問題 2：checkbox ID 重複
如果 checkbox ID 重複，`document.getElementById()` 只會找到第一個。

**檢查**:
- 主區域: `checkbox_${map.id}_${index}`
- 子區域: `checkbox_${subArea.id}_${subIndex}`

**結論**: ID 是唯一的，不會重複 ✅

### 問題 3：onClick 事件阻止
```javascript
onclick="event.stopPropagation(); document.getElementById('checkbox_${wingKey}').click();"
```

**問題**: 這會觸發 checkbox 的 click，然後 checkbox 會觸發 onchange 事件。
**結論**: 這是正確的流程 ✅

## 樣式檢查

### Hover 效果
**修改前**:
```css
.wing-location:hover {
    transform: translateX(5px);  /* ❌ 會位移 */
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}
```

**修改後**:
```css
.wing-location:hover {
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);  /* ✅ 只有陰影 */
    background: #f0f8ff;  /* ✅ 淺藍背景 */
}
```

### Collected 狀態
```css
.wing-location.collected {
    background: #e8f5e9;  /* ✅ 綠色背景 */
    border-left-color: #4caf50;  /* ✅ 綠色邊框 */
}
```

## 調試建議

如果勾選功能仍有問題，請在瀏覽器 Console 執行：

```javascript
// 1. 查看當前保存的光翼
console.log('Collected Wings:', localStorage.getItem('collectedWings'));

// 2. 清除所有勾選
localStorage.removeItem('collectedWings');
location.reload();

// 3. 手動測試勾選
toggleWingCollection('cloud-wilds', 0);
console.log('After toggle:', localStorage.getItem('collectedWings'));

// 4. 查看所有 checkbox
document.querySelectorAll('.wing-location-checkbox').forEach(cb => {
    console.log('Checkbox:', cb.id, 'Checked:', cb.checked, 'Key:', cb.dataset.wingKey);
});
```

## 總結

經過分析，勾選功能的邏輯是正確的：
- ✅ Key 生成正確
- ✅ localStorage 保存正確
- ✅ 視覺更新正確
- ✅ 統計計算正確
- ✅ Hover 效果已修改

如果仍有問題，可能是：
1. 瀏覽器緩存問題 → 清除緩存重新載入
2. JavaScript 錯誤 → 查看 Console
3. LocalStorage 容量問題 → 清除舊數據
