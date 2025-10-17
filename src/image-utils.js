/**
 * 圖片處理工具庫
 * 支援壓縮為 WebP 格式，目標大小約 200KB
 */

// ==================== WebP 壓縮 ====================
async function compressImageToWebP(file, targetSizeKB = 200) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            const img = new Image();
            
            img.onload = async () => {
                try {
                    // 計算合適的尺寸
                    let { width, height } = calculateDimensions(img.width, img.height);
                    
                    // 嘗試不同的品質設定，直到達到目標大小
                    let quality = 0.85;
                    let compressedData = null;
                    let attempts = 0;
                    const maxAttempts = 10;
                    
                    while (attempts < maxAttempts) {
                        const canvas = document.createElement('canvas');
                        canvas.width = width;
                        canvas.height = height;
                        
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);
                        
                        // 轉換為 WebP
                        const webpData = canvas.toDataURL('image/webp', quality);
                        const sizeKB = getBase64SizeKB(webpData);
                        
                        console.log(`嘗試 ${attempts + 1}: 品質=${quality.toFixed(2)}, 大小=${sizeKB.toFixed(1)}KB`);
                        
                        if (sizeKB <= targetSizeKB) {
                            compressedData = {
                                data: webpData,
                                sizeKB: sizeKB,
                                width: width,
                                height: height,
                                quality: quality,
                                mimeType: 'image/webp'
                            };
                            break;
                        }
                        
                        // 如果太大，調整策略
                        if (sizeKB > targetSizeKB * 1.5) {
                            // 大幅超過目標，減小尺寸
                            width = Math.floor(width * 0.85);
                            height = Math.floor(height * 0.85);
                            quality = Math.max(0.6, quality - 0.1);
                        } else {
                            // 接近目標，只調整品質
                            quality = Math.max(0.5, quality - 0.05);
                        }
                        
                        attempts++;
                    }
                    
                    if (!compressedData) {
                        // 最後嘗試：使用最小尺寸和品質
                        const canvas = document.createElement('canvas');
                        width = Math.min(800, width);
                        height = Math.floor(width * (img.height / img.width));
                        canvas.width = width;
                        canvas.height = height;
                        
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);
                        
                        const webpData = canvas.toDataURL('image/webp', 0.5);
                        const sizeKB = getBase64SizeKB(webpData);
                        
                        compressedData = {
                            data: webpData,
                            sizeKB: sizeKB,
                            width: width,
                            height: height,
                            quality: 0.5,
                            mimeType: 'image/webp'
                        };
                    }
                    
                    console.log(`✅ 壓縮完成: ${compressedData.sizeKB.toFixed(1)}KB (${compressedData.width}x${compressedData.height})`);
                    resolve(compressedData);
                    
                } catch (error) {
                    reject(error);
                }
            };
            
            img.onerror = () => reject(new Error('圖片載入失敗'));
            img.src = e.target.result;
        };
        
        reader.onerror = () => reject(new Error('檔案讀取失敗'));
        reader.readAsDataURL(file);
    });
}

// ==================== 計算合適的尺寸 ====================
function calculateDimensions(originalWidth, originalHeight, maxSize = 1200) {
    let width = originalWidth;
    let height = originalHeight;
    
    // 如果圖片太大，按比例縮小
    if (width > maxSize || height > maxSize) {
        if (width > height) {
            height = Math.floor((height * maxSize) / width);
            width = maxSize;
        } else {
            width = Math.floor((width * maxSize) / height);
            height = maxSize;
        }
    }
    
    return { width, height };
}

// ==================== 計算 Base64 大小（KB） ====================
function getBase64SizeKB(base64String) {
    // 移除 data URL 前綴
    const base64Data = base64String.split(',')[1];
    // Base64 編碼後，每 4 個字元代表 3 bytes
    const sizeBytes = (base64Data.length * 3) / 4;
    return sizeBytes / 1024;
}

// ==================== 生成縮圖 ====================
async function generateThumbnail(imageData, maxWidth = 200) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ratio = img.height / img.width;
            canvas.width = maxWidth;
            canvas.height = Math.floor(maxWidth * ratio);
            
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            
            resolve(canvas.toDataURL('image/webp', 0.7));
        };
        
        img.onerror = () => reject(new Error('縮圖生成失敗'));
        img.src = imageData;
    });
}

// ==================== 驗證圖片 ====================
function validateImageFile(file) {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    
    if (!file.type.startsWith('image/')) {
        return { valid: false, error: '檔案不是圖片格式' };
    }
    
    if (!validTypes.includes(file.type)) {
        return { valid: false, error: '不支援的圖片格式（支援：JPG, PNG, GIF, WebP）' };
    }
    
    // 原始檔案大小限制 10MB（壓縮前）
    const maxSizeMB = 10;
    if (file.size > maxSizeMB * 1024 * 1024) {
        return { valid: false, error: `檔案太大（限制 ${maxSizeMB}MB）` };
    }
    
    return { valid: true };
}

// ==================== 批次處理圖片 ====================
async function processBatchImages(files, targetSizeKB = 200, onProgress = null) {
    const results = [];
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // 驗證
        const validation = validateImageFile(file);
        if (!validation.valid) {
            results.push({
                success: false,
                fileName: file.name,
                error: validation.error
            });
            continue;
        }
        
        // 壓縮
        try {
            const compressed = await compressImageToWebP(file, targetSizeKB);
            const thumbnail = await generateThumbnail(compressed.data);
            
            results.push({
                success: true,
                fileName: file.name,
                data: compressed.data,
                thumbnail: thumbnail,
                sizeKB: compressed.sizeKB,
                width: compressed.width,
                height: compressed.height,
                mimeType: compressed.mimeType
            });
            
            if (onProgress) {
                onProgress(i + 1, files.length, file.name);
            }
        } catch (error) {
            results.push({
                success: false,
                fileName: file.name,
                error: error.message
            });
        }
    }
    
    return results;
}

// ==================== 格式化檔案大小 ====================
function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// ==================== 檢查 WebP 支援 ====================
function checkWebPSupport() {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    
    // 檢查瀏覽器是否支援 WebP
    return canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
}

// ==================== 初始化檢查 ====================
(function() {
    if (typeof window !== 'undefined') {
        if (!checkWebPSupport()) {
            console.warn('⚠️ 瀏覽器不支援 WebP 格式，將使用 JPEG 格式');
        } else {
            console.log('✅ WebP 格式支援正常');
        }
    }
})();
