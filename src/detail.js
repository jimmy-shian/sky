// 詳情頁面腳本
let supabase = null;
let userIP = '';
let userLikes = new Set();
let userReports = new Set();
let currentImageGallery = [];
let currentImageIndex = 0;
let currentReportTarget = null;

// 導航相關變量
let currentType = null;
let currentId = null;
let allPosts = [];
let currentIndex = -1;

// 點讚防抖機制
const pendingContentLikes = new Map();
const contentLikeDebounceTimers = new Map();

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', async () => {
    try {
        console.log('🚀 Detail 頁面開始初始化...');
        
        // 設置隨機導航 icon
        setRandomNavIcon();
        
        // 初始化 Supabase
        await initializeApp();
        console.log('✅ Supabase 初始化完成');
        
        // 獲取用戶標識
        await getUserFingerprint();
        console.log('✅ 用戶標識獲取完成');
        
        // 加載用戶數據
        loadUserLikes();
        loadUserReports();
        
        // 初始化導航
        initNavigation();
        
        // 初始化模态視窗
        initModals();
        console.log('✅ UI 初始化完成');
        
        // 加載詳情
        await loadDetail();
        console.log('✅ 詳情加載完成');
        
        // 移除 Loading 覆蓋層
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.style.opacity = '0';
            loadingOverlay.style.transition = 'opacity 0.3s ease-out';
            setTimeout(() => {
                loadingOverlay.remove();
            }, 300);
        }
        
    } catch (error) {
        console.error('❌ 初始化失敗:', error);
        
        // 移除 Loading 覆蓋层
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.remove();
        }
        
        document.getElementById('detailContent').innerHTML = `
            <div class="error">
                <i class="fas fa-exclamation-circle"></i>
                <p>載入失敗：${error.message}</p>
                <button class="btn btn-primary" onclick="window.history.back()">返回</button>
            </div>
        `;
    }
});

// ==================== 隨機 Icon ====================
function setRandomNavIcon() {
    const icons = ['img/sky.png', 'img/sky_2.png', 'img/sky_moom.png'];
    const randomIcon = icons[Math.floor(Math.random() * icons.length)];
    const navIconElement = document.getElementById('navIcon');
    if (navIconElement) {
        navIconElement.src = randomIcon;
    }
}

// ==================== 初始化 Supabase ====================
async function initializeApp() {
    if (!GAS_CONFIG.url) {
        throw new Error('GAS URL 未設置，請在主頁面設置');
    }
    
    try {
        const response = await fetch(GAS_CONFIG.url + '?action=getPublicConfig');
        const result = await response.json();
        
        if (!result.success || !result.config.supabase) {
            throw new Error('無法獲取 Supabase 配置');
        }
        
        const { url, anonKey } = result.config.supabase;
        supabase = window.supabase.createClient(url, anonKey);
        
        console.log('✅ Supabase 初始化成功');
    } catch (error) {
        console.error('❌ Supabase 初始化失敗:', error);
        throw error;
    }
}

// ==================== 獲取用戶標識 ====================
async function getUserFingerprint() {
    try {
        const response = await fetch('https://api.ipify.org?format=json');
        const data = await response.json();
        userIP = data.ip;
    } catch (error) {
        console.error('Error getting user IP:', error);
        userIP = 'unknown_' + Date.now();
    }
}

// ==================== 加載用戶數據 ====================
function loadUserLikes() {
    const stored = localStorage.getItem('userLikes');
    if (stored) {
        userLikes = new Set(JSON.parse(stored));
    }
}

function loadUserReports() {
    const stored = localStorage.getItem('userReports');
    if (stored) {
        userReports = new Set(JSON.parse(stored));
    }
}

// ==================== 導航功能 ====================
function initNavigation() {
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.querySelector('.nav-menu');

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
        });
    }
}

// ==================== 載入詳情 ====================
async function loadDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const type = urlParams.get('type');
    const id = urlParams.get('id');
    
    if (!type || !id) {
        throw new Error('缺少必要參數');
    }
    
    try {
        let data, images;
        
        if (type === 'post') {
            const { data: postData, error } = await supabase
                .from('posts')
                .select('*')
                .eq('id', id)
                .single();
            
            if (error) throw error;
            data = postData;
            
            // 載入圖片
            const { data: imgData } = await supabase
                .from('images')
                .select('*')
                .eq('post_id', id)
                .order('image_order');
            images = imgData || [];
            
        } else if (type === 'community') {
            const { data: communityData, error } = await supabase
                .from('community_content')
                .select('*')
                .eq('id', id)
                .single();
            
            if (error) throw error;
            data = communityData;
            
            // 載入圖片
            const { data: imgData } = await supabase
                .from('images')
                .select('*')
                .eq('community_content_id', id)
                .order('image_order');
            images = imgData || [];
        } else {
            throw new Error('無效的類型');
        }
        
        // 保存當前類型和 ID
        currentType = type;
        currentId = id;
        
        displayDetail(data, type, images);
        
        // 載入所有文章並更新導航按鈕
        await loadAllPostsForNavigation(type);
    } catch (error) {
        console.error('Error loading detail:', error);
        throw error;
    }
}

// ==================== 載入所有文章用於導航 ====================
async function loadAllPostsForNavigation(type) {
    try {
        if (type === 'post') {
            const { data, error } = await supabase
                .from('posts')
                .select('id, title')
                .eq('is_published', true)
                .eq('is_hidden', false)
                .order('created_at', { ascending: false });
            
            if (!error && data) {
                allPosts = data;
            }
        } else if (type === 'community') {
            const { data, error } = await supabase
                .from('community_content')
                .select('id, title')
                .eq('is_hidden', false)
                .order('created_at', { ascending: false });
            
            if (!error && data) {
                allPosts = data;
            }
        }
        
        // 找到當前文章的索引
        currentIndex = allPosts.findIndex(post => post.id === currentId);
        
        // 更新按鈕狀態
        updateNavigationButtons();
    } catch (error) {
        console.error('Error loading posts for navigation:', error);
    }
}

// ==================== 更新導航按鈕 ====================
function updateNavigationButtons() {
    const prevBtn = document.getElementById('prevPostBtn');
    const nextBtn = document.getElementById('nextPostBtn');
    
    if (!prevBtn || !nextBtn) return;
    
    // 有上一篇（索引大於 0）
    if (currentIndex > 0) {
        nextBtn.style.display = 'flex';
        nextBtn.title = allPosts[currentIndex - 1].title;
    } else {
        nextBtn.style.display = 'none';
    }
    
    // 有下一篇（索引小於最後一個）
    if (currentIndex >= 0 && currentIndex < allPosts.length - 1) {
        prevBtn.style.display = 'flex';
        prevBtn.title = allPosts[currentIndex + 1].title;
    } else {
        prevBtn.style.display = 'none';
    }
}

// ==================== 導航到上/下一篇 ====================
function navigatePost(direction) {
    if (currentIndex === -1 || allPosts.length === 0) return;
    
    let targetIndex;
    if (direction === 'prev') {
        targetIndex = currentIndex + 1; // 下一篇（時間更舊）
    } else if (direction === 'next') {
        targetIndex = currentIndex - 1; // 上一篇（時間更新）
    }
    
    if (targetIndex >= 0 && targetIndex < allPosts.length) {
        const targetPost = allPosts[targetIndex];
        // 重新載入頁面
        window.location.href = `detail.html?type=${currentType}&id=${targetPost.id}`;
    }
}

// ==================== 顯示詳情 ====================
function displayDetail(data, type, images = []) {
    const content = document.getElementById('detailContent');
    const isLiked = userLikes.has(`${type}_${data.id}`);
    const hasReported = userReports.has(`${type}_${data.id}`);
    const authorDisplay = data.is_anonymous ? '匿名' : (data.author_name || '未知作者');
    const timeAgo = getTimeAgo(data.created_at);
    
    let imagesHTML = '';
    if (images.length > 0) {
        imagesHTML = `
            <div class="image-gallery">
                ${images.map((img, index) => `
                    <img src="${img.image_data}" 
                         alt="Image ${index + 1}" 
                         onclick="openImageGallery(${JSON.stringify(images.map(i => i.image_data))}, ${index})">
                `).join('')}
            </div>
        `;
    }
    
    if (type === 'post') {
        const htmlContent = window.marked ? marked.parse(data.content) : data.content.replace(/\n/g, '<br>');
        
        content.innerHTML = `
            <div class="detail-header">
                <h1 class="detail-title">${data.title}</h1>
                <div class="detail-meta">
                    <span class="detail-category">${data.category}</span>
                    <span><i class="fas fa-user"></i> ${authorDisplay}</span>
                    <span><i class="fas fa-clock"></i> ${timeAgo}</span>
                    <button class="like-button ${isLiked ? 'liked' : ''}" onclick="toggleLike('post', '${data.id}')">
                        <i class="fas fa-heart"></i>
                        <span>${data.likes_count || 0}</span>
                    </button>
                    <button class="report-button ${hasReported ? 'reported' : ''}" 
                            onclick="openReportModal('post', '${data.id}', '${data.title.replace(/'/g, "\\'")}')"
                            title="檢舉內容">
                        <i class="fas fa-flag"></i>
                    </button>
                </div>
            </div>
            ${data.cover_image_url ? `<img src="${data.cover_image_url}" alt="${data.title}" style="width: 100%; border-radius: 8px; margin: 1rem 0;">` : ''}
            ${imagesHTML}
            <div class="detail-content">${htmlContent}</div>
            <div class="copyright-notice">
                <p><i class="fas fa-info-circle"></i> 版權聲明：本內容由 ${authorDisplay} 發布於光遇教學網站</p>
            </div>
        `;
    } else {
        content.innerHTML = `
            <div class="detail-header">
                <h1 class="detail-title">${data.title}</h1>
                <div class="detail-meta">
                    <span class="detail-category">${data.content_type}</span>
                    <span><i class="fas fa-user"></i> ${authorDisplay}</span>
                    <span><i class="fas fa-clock"></i> ${timeAgo}</span>
                    <button class="like-button ${isLiked ? 'liked' : ''}" onclick="toggleLike('community', '${data.id}')">
                        <i class="fas fa-heart"></i>
                        <span>${data.likes_count || 0}</span>
                    </button>
                    <button class="report-button ${hasReported ? 'reported' : ''}" 
                            onclick="openReportModal('community', '${data.id}', '${data.title.replace(/'/g, "\\'")}')"
                            title="檢舉內容">
                        <i class="fas fa-flag"></i>
                    </button>
                </div>
            </div>
            <div class="detail-content">
                <p><strong>描述：</strong>${data.description || '無描述'}</p>
                ${data.link ? `<p><strong>連結：</strong><a href="${data.link}" target="_blank" rel="noopener">${data.link}</a></p>` : ''}
            </div>
            ${imagesHTML}
            <div class="copyright-notice">
                <p><i class="fas fa-info-circle"></i> 版權聲明：本內容由 ${authorDisplay} 發布於光遇教學網站</p>
            </div>
        `;
    }
}

// ==================== 時間格式化 ====================
function getTimeAgo(dateString) {
    const now = new Date();
    const past = new Date(dateString);
    const diffMs = now - past;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return '剛剛';
    if (diffMins < 60) return `${diffMins}分鐘前`;
    if (diffHours < 24) return `${diffHours}小時前`;
    if (diffDays < 30) return `${diffDays}天前`;
    return past.toLocaleDateString('zh-TW');
}

// ==================== 圖片畫廊 ====================
function openImageGallery(images, index) {
    currentImageGallery = images;
    currentImageIndex = index;
    
    const modal = document.getElementById('imageModal');
    const modalImg = document.getElementById('modalImage');
    const counter = document.getElementById('imageCounter');
    
    modal.style.display = 'block';
    modalImg.src = images[index];
    counter.textContent = `${index + 1} / ${images.length}`;
}

function closeImageGallery() {
    document.getElementById('imageModal').style.display = 'none';
}

function changeImage(direction) {
    currentImageIndex += direction;
    if (currentImageIndex < 0) currentImageIndex = currentImageGallery.length - 1;
    if (currentImageIndex >= currentImageGallery.length) currentImageIndex = 0;
    
    document.getElementById('modalImage').src = currentImageGallery[currentImageIndex];
    document.getElementById('imageCounter').textContent = `${currentImageIndex + 1} / ${currentImageGallery.length}`;
}

// ==================== 點讚功能（即時更新版） ====================
async function toggleLike(type, id) {
    const key = `${type}_${id}`;
    
    // 檢查限流
    if (!await checkRateLimit('like', 10)) {
        alert('操作過於頻繁，請稍後再試');
        return;
    }
    
    // 獲取點讚按鈕
    const likeBtn = document.querySelector('.like-button');
    if (!likeBtn) {
        console.error('找不到點讚按鈕');
        return;
    }
    
    const likeCountSpan = likeBtn.querySelector('span');
    const currentCount = parseInt(likeCountSpan.textContent) || 0;
    
    // 檢查是否已點讚
    const isCurrentlyLiked = likeBtn.classList.contains('liked');
    
    // 立即更新 UI
    if (isCurrentlyLiked) {
        // 收回點讚
        likeBtn.classList.remove('liked');
        likeCountSpan.textContent = Math.max(0, currentCount - 1);
    } else {
        // 新增點讚
        likeBtn.classList.add('liked');
        likeCountSpan.textContent = currentCount + 1;
    }
    
    // 更新 LocalStorage
    if (isCurrentlyLiked) {
        userLikes.delete(key);
    } else {
        userLikes.add(key);
    }
    localStorage.setItem('userLikes', JSON.stringify([...userLikes]));
    
    // 記錄到待處理佇列
    if (!pendingContentLikes.has(key)) {
        // 首次點讚，記錄原始狀態
        pendingContentLikes.set(key, {
            type: type,
            id: id,
            originalLiked: isCurrentlyLiked,
            originalCount: currentCount,
            currentLiked: !isCurrentlyLiked,
            currentCount: isCurrentlyLiked ? Math.max(0, currentCount - 1) : currentCount + 1
        });
    } else {
        // 更新當前狀態
        const pending = pendingContentLikes.get(key);
        pending.currentLiked = !isCurrentlyLiked;
        pending.currentCount = isCurrentlyLiked ? Math.max(0, currentCount - 1) : currentCount + 1;
    }
    
    // 清除舊的計時器
    if (contentLikeDebounceTimers.has(key)) {
        clearTimeout(contentLikeDebounceTimers.get(key));
    }
    
    // 設定新的 10 秒計時器
    const timerId = setTimeout(async () => {
        await syncContentLikeToDatabase(key);
    }, 10000); // 10秒
    
    contentLikeDebounceTimers.set(key, timerId);
}

// 同步內容點讚到資料庫
async function syncContentLikeToDatabase(key) {
    const pending = pendingContentLikes.get(key);
    if (!pending) return;
    
    const { type, id } = pending;
    
    try {
        // 判斷是新增還是刪除
        const finalLiked = pending.currentLiked;
        const originalLiked = pending.originalLiked;
        
        if (finalLiked === originalLiked) {
            // 狀態沒有變化，不需要更新資料庫
            console.log('點讚狀態未變化，無需同步');
        } else if (finalLiked && !originalLiked) {
            // 新增點讚
            const { error: likeError } = await supabase
                .from('likes')
                .insert([{
                    [type === 'post' ? 'post_id' : 'community_content_id']: id,
                    user_ip: userIP,
                    user_fingerprint: userIP
                }]);
            
            if (likeError && likeError.code !== '23505') {
                throw likeError;
            }
            
            // 更新點讚計數
            const table = type === 'post' ? 'posts' : 'community_content';
            await supabase
                .from(table)
                .update({ likes_count: pending.currentCount })
                .eq('id', id);
            
            console.log('內容點讚已同步到資料庫');
        } else if (!finalLiked && originalLiked) {
            // 刪除點讚
            await supabase
                .from('likes')
                .delete()
                .eq(type === 'post' ? 'post_id' : 'community_content_id', id)
                .eq('user_ip', userIP);
            
            // 更新點讚計數
            const table = type === 'post' ? 'posts' : 'community_content';
            await supabase
                .from(table)
                .update({ likes_count: pending.currentCount })
                .eq('id', id);
            
            console.log('內容點讚已收回並同步');
        }
        
    } catch (error) {
        console.error('Error syncing content like to database:', error);
        // 同步失敗，重新載入以獲取正確狀態
        await loadDetail();
    } finally {
        // 清理
        pendingContentLikes.delete(key);
        contentLikeDebounceTimers.delete(key);
    }
}

// ==================== 檢舉功能 ====================
function initModals() {
    const reportModal = document.getElementById('reportModal');
    const closeButtons = document.querySelectorAll('.close');
    const cancelReportBtn = document.getElementById('cancelReportBtn');
    
    closeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            reportModal.style.display = 'none';
        });
    });
    
    if (cancelReportBtn) {
        cancelReportBtn.addEventListener('click', () => {
            reportModal.style.display = 'none';
        });
    }
    
    window.addEventListener('click', (e) => {
        if (e.target === reportModal) {
            reportModal.style.display = 'none';
        }
    });
    
    // 檢舉表單提交
    const reportForm = document.getElementById('reportForm');
    if (reportForm) {
        reportForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await submitReport();
        });
    }
}

function openReportModal(type, id, title) {
    currentReportTarget = { type, id, title };
    document.getElementById('reportModal').style.display = 'block';
}

async function submitReport() {
    if (!currentReportTarget) return;
    
    const { type, id, title } = currentReportTarget;
    const reason = document.getElementById('reportReason').value;
    
    if (!await checkRateLimit('report', 3)) {
        alert('檢舉次數過多，請稍後再試');
        return;
    }
    
    try {
        const { error } = await supabase.from('reports').insert([{
            content_type: type,
            content_id: id,
            reporter_ip: userIP,
            reason: reason || null
        }]);
        
        if (error) throw error;
        
        userReports.add(`${type}_${id}`);
        localStorage.setItem('userReports', JSON.stringify([...userReports]));
        
        const { data: reportData } = await supabase
            .from('reports')
            .select('id', { count: 'exact' })
            .eq('content_type', type)
            .eq('content_id', id);
        
        const reportCount = reportData?.length || 0;
        
        if (reportCount >= 3) {
            const tableName = type === 'post' ? 'posts' : 'community_content';
            await supabase
                .from(tableName)
                .update({ is_hidden: true, report_count: reportCount })
                .eq('id', id);
            
            if (GAS_CONFIG.url) {
                await fetch(GAS_CONFIG.url, {
                    method: 'POST',
                    body: JSON.stringify({
                        action: 'notifyReport',
                        contentType: type,
                        contentId: id,
                        contentTitle: title,
                        reportCount: reportCount
                    })
                });
            }
        }
        
        alert('檢舉已提交');
        document.getElementById('reportModal').style.display = 'none';
        document.getElementById('reportReason').value = '';
        currentReportTarget = null;
        
        await loadDetail();
    } catch (error) {
        console.error('Error submitting report:', error);
        alert('提交失敗');
    }
}

// ==================== 限流檢查 ====================
async function checkRateLimit(action, maxCount) {
    const key = `rateLimit_${action}_${userIP}`;
    const now = Date.now();
    const minute = 60 * 1000;
    
    try {
        const stored = localStorage.getItem(key);
        const data = stored ? JSON.parse(stored) : { count: 0, timestamp: now };
        
        if (now - data.timestamp > minute) {
            localStorage.setItem(key, JSON.stringify({ count: 1, timestamp: now }));
            return true;
        }
        
        if (data.count >= maxCount) {
            return false;
        }
        
        data.count++;
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error('Rate limit check error:', error);
        return true;
    }
}

// ==================== 頁面離開時立即同步所有待處理的點讚 ====================
window.addEventListener('beforeunload', async (e) => {
    if (pendingContentLikes.size > 0) {
        // 清除所有計時器
        contentLikeDebounceTimers.forEach((timerId) => {
            clearTimeout(timerId);
        });
        
        // 立即同步所有待處理的點讚
        const syncPromises = [];
        pendingContentLikes.forEach((_, key) => {
            syncPromises.push(syncContentLikeToDatabase(key));
        });
        
        // 等待所有同步完成
        await Promise.all(syncPromises);
    }
});

// ==================== 頁面可見性變化時同步 ====================
document.addEventListener('visibilitychange', async () => {
    if (document.hidden && pendingContentLikes.size > 0) {
        // 頁面被隱藏時（切換分頁），同步待處理的點讚
        const syncPromises = [];
        pendingContentLikes.forEach((_, key) => {
            // 清除計時器
            if (contentLikeDebounceTimers.has(key)) {
                clearTimeout(contentLikeDebounceTimers.get(key));
            }
            syncPromises.push(syncContentLikeToDatabase(key));
        });
        await Promise.all(syncPromises);
    }
});
