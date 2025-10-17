// Supabase 配置
// ⚠️ 所有敏感配置已移除，将从 GAS 获取
// Supabase 客户端（将在初始化后创建）
let supabase = null;

// GAS_URL 从 config.js 中的 GAS_CONFIG 获取

// 全域變數
let currentSection = 'news';
let currentFilter = 'all';
let userIP = '';
let userLikes = new Set();
let userReports = new Set();
let currentImageGallery = [];
let currentImageIndex = 0;
let currentReportTarget = null;

// ==================== 數據緩存機制 ====================
const dataCache = {
    posts: { data: null, timestamp: 0 },
    community: { data: null, timestamp: 0 },
    creators: { data: null, timestamp: 0 }
};

const CACHE_DURATION = 10 * 60 * 1000; // 10分鐘

function getCachedData(key) {
    const cached = dataCache[key];
    if (cached && cached.data && (Date.now() - cached.timestamp) < CACHE_DURATION) {
        console.log(`✅ 使用緩存數據: ${key}`);
        return cached.data;
    }
    return null;
}

function setCachedData(key, data) {
    if (!dataCache[key]) {
        dataCache[key] = { data: null, timestamp: 0 };
    }
    dataCache[key].data = data;
    dataCache[key].timestamp = Date.now();
    console.log(`💾 緩存數據: ${key}`);
}

function clearCache(key = null) {
    if (key) {
        dataCache[key] = { data: null, timestamp: 0 };
    } else {
        Object.keys(dataCache).forEach(k => {
            dataCache[k] = { data: null, timestamp: 0 };
        });
    }
}

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', async () => {
    try {
        console.log('🚀 開始初始化...');
        
        // 1. 初始化 Supabase 配置
        await initializeApp();
        console.log('✅ Supabase 初始化完成');
        
        // 2. 获取用户标识
        await getUserFingerprint();
        console.log('✅ 用户標識獲取完成');
        
        // 3. 加载用户数据
        loadUserLikes();
        loadUserReports();
        
        // 4. 初始化 UI
        // 導航功能由 load-components.js 處理，這裡只初始化其他功能
        initContactButton();
        initFilterButtons();
        initModals();
        initImageGallery();
        initTaskForm();
        console.log('✅ UI 初始化完成');
        
        // 5. 加载内容
        loadAllContent();
        loadDailyTasks();
        
        console.log('✅ 初始化完成');
        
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
        
        // 移除 Loading 覆蓋層
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.remove();
        }
        
        alert('初始化失敗，請檢查 GAS URL 是否設置正確。');
    }
});

// 初始化应用（从 GAS 获取配置）
async function initializeApp() {
    if (!GAS_CONFIG.url) {
        throw new Error('GAS URL 未设置，请执行: localStorage.setItem("GAS_URL", "YOUR_GAS_URL")');
    }
    
    try {
        // 从 GAS 获取 Supabase 配置
        const response = await fetch(GAS_CONFIG.url + '?action=getPublicConfig');
        const result = await response.json();
        
        if (!result.success || !result.config.supabase) {
            throw new Error('无法获取 Supabase 配置');
        }
        
        const { url, anonKey } = result.config.supabase;
        
        // 创建 Supabase 客户端
        supabase = window.supabase.createClient(url, anonKey);
        
        console.log('✅ Supabase 初始化成功');
    } catch (error) {
        console.error('❌ Supabase 初始化失败:', error);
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
        userIP = 'unknown_' + Date.now();
    }
}

// ==================== 載入用戶點讚記錄 ====================
function loadUserLikes() {
    const saved = localStorage.getItem('userLikes');
    if (saved) {
        userLikes = new Set(JSON.parse(saved));
    }
}

function saveUserLikes() {
    localStorage.setItem('userLikes', JSON.stringify([...userLikes]));
}

function loadUserReports() {
    const saved = localStorage.getItem('userReports');
    if (saved) {
        userReports = new Set(JSON.parse(saved));
    }
}

function saveUserReports() {
    localStorage.setItem('userReports', JSON.stringify([...userReports]));
}

// ==================== 限流檢查 ====================
async function checkRateLimit(actionType) {
    try {
        const { data, error } = await supabase
            .from('rate_limits')
            .select('*')
            .eq('ip_address', userIP)
            .eq('action_type', actionType)
            .single();

        const now = new Date();
        const windowDuration = 60 * 1000; // 1分鐘
        const maxRequests = actionType === 'like' ? 10 : actionType === 'report' ? 3 : 5;

        if (data) {
            const windowStart = new Date(data.window_start);
            const timePassed = now - windowStart;

            if (timePassed < windowDuration) {
                if (data.request_count >= maxRequests) {
                    return false; // 超過限制
                }
                // 更新計數
                await supabase
                    .from('rate_limits')
                    .update({ request_count: data.request_count + 1 })
                    .eq('id', data.id);
            } else {
                // 重置窗口
                await supabase
                    .from('rate_limits')
                    .update({ 
                        request_count: 1,
                        window_start: now.toISOString()
                    })
                    .eq('id', data.id);
            }
        } else {
            // 建立新記錄
            await supabase
                .from('rate_limits')
                .insert([{
                    ip_address: userIP,
                    action_type: actionType,
                    request_count: 1,
                    window_start: now.toISOString()
                }]);
        }
        return true;
    } catch (error) {
        console.error('Rate limit check error:', error);
        return true; // 錯誤時允許通過
    }
}

// ==================== 隨機 Icon ====================
function setRandomNavIcon() {
    const icons = ['img/sky.png', 'img/sky_2.png', 'img/sky_moom.png'];
    const randomIcon = icons[Math.floor(Math.random() * icons.length)];
    const navIconElement = document.getElementById('navIcon');
    if (navIconElement) {
        navIconElement.src = randomIcon;
    }
}

// ==================== 聯絡按鈕初始化 ====================
function initContactButton() {
    const contactModal = document.getElementById('contactModal');
    const contactAdminBtn = document.getElementById('contactAdminBtn');
    
    if (contactAdminBtn && contactModal) {
        contactAdminBtn.addEventListener('click', () => {
            contactModal.style.display = 'block';
        });
    }
}

// ==================== 篩選按鈕 ====================
function initFilterButtons() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const parentSection = e.target.closest('.section');
            const sectionId = parentSection.id;
            const category = e.target.dataset.category;
            
            // 更新活動狀態
            parentSection.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            
            // 套用篩選
            filterContent(sectionId, category);
        });
    });
}

// ==================== 模態視窗 ====================
function initModals() {
    const formModal = document.getElementById('formModal');
    
    // 關閉按鈕
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', () => {
            detailModal.style.display = 'none';
            reportModal.style.display = 'none';
            contactModal.style.display = 'none';
            if (formModal) formModal.style.display = 'none';
        });
    });

    // 點擊外部關閉
    window.addEventListener('click', (e) => {
        if (e.target === detailModal) detailModal.style.display = 'none';
        if (e.target === reportModal) reportModal.style.display = 'none';
        if (e.target === contactModal) contactModal.style.display = 'none';
        if (e.target === formModal) formModal.style.display = 'none';
    });

    // 檢舉表單
    document.getElementById('cancelReportBtn').addEventListener('click', () => {
        reportModal.style.display = 'none';
    });
    document.getElementById('reportForm').addEventListener('submit', handleReportSubmit);

    // 聯絡表單
    document.getElementById('cancelContactBtn').addEventListener('click', () => {
        contactModal.style.display = 'none';
    });
    document.getElementById('contactForm').addEventListener('submit', handleContactSubmit);
    
    // 新內容表單
    const cancelFormBtn = document.getElementById('cancelFormBtn');
    if (cancelFormBtn) {
        cancelFormBtn.addEventListener('click', () => {
            if (formModal) formModal.style.display = 'none';
        });
    }
    
    const contentForm = document.getElementById('contentForm');
    if (contentForm) {
        contentForm.addEventListener('submit', handleFormSubmit);
    }
    
    // 創作者表單
    const creatorModal = document.getElementById('creatorModal');
    const cancelCreatorBtn = document.getElementById('cancelCreatorBtn');
    if (cancelCreatorBtn && creatorModal) {
        cancelCreatorBtn.addEventListener('click', () => {
            creatorModal.style.display = 'none';
        });
    }
    
    const creatorForm = document.getElementById('creatorForm');
    if (creatorForm) {
        creatorForm.addEventListener('submit', handleCreatorSubmit);
    }
    
    // 添加 creatorModal 到關閉機制
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', () => {
            if (creatorModal) creatorModal.style.display = 'none';
        });
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === creatorModal) creatorModal.style.display = 'none';
    });
    
    // 圖片上傳功能
    initImageUpload();
    
    // 匿名發布邏輯
    const isAnonymousCheckbox = document.getElementById('isAnonymous');
    const authorNameInput = document.getElementById('authorName');
    
    if (isAnonymousCheckbox && authorNameInput) {
        isAnonymousCheckbox.addEventListener('change', function() {
            if (this.checked) {
                authorNameInput.disabled = true;
                authorNameInput.value = '';
                authorNameInput.style.backgroundColor = '#f0f0f0';
                authorNameInput.style.cursor = 'not-allowed';
            } else {
                authorNameInput.disabled = false;
                authorNameInput.style.backgroundColor = '';
                authorNameInput.style.cursor = 'text';
            }
        });
    }
    
    // 所有模態視窗點擊外部關閉
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.style.display = 'none';
            }
        });
    });
    
    // 根據 section 顯示/隱藏檔案URL欄位（只在社群創作時顯示）
    const formSection = document.getElementById('formSection');
    const fileUrlGroup = document.getElementById('fileUrlGroup');
    
    if (formSection && fileUrlGroup) {
        // 初始化檢查
        function updateFileUrlVisibility() {
            const section = formSection.value;
            if (section === 'community') {
                fileUrlGroup.style.display = 'block';
            } else {
                fileUrlGroup.style.display = 'none';
                // 清空輸入
                const fileUrlInput = document.getElementById('fileUrl');
                if (fileUrlInput) fileUrlInput.value = '';
            }
        }
        
        // 監聽 section 變化
        formSection.addEventListener('change', updateFileUrlVisibility);
        
        // 初始設定
        updateFileUrlVisibility();
    }
}

// ==================== 載入每日任務 ====================
let countdownInterval = null;

async function loadDailyTasks() {
    try {
        // 從 daily_config 讀取重置時間
        const { data: configData } = await supabase
            .from('daily_config')
            .select('*')
            .in('config_key', ['task_reset_hour', 'task_reset_minute']);
        
        let resetHour = 15; // 預設下午3點
        let resetMinute = 0;
        
        if (configData && configData.length > 0) {
            configData.forEach(config => {
                if (config.config_key === 'task_reset_hour') {
                    resetHour = parseInt(config.config_value);
                }
                if (config.config_key === 'task_reset_minute') {
                    resetMinute = parseInt(config.config_value);
                }
            });
        }
        
        // 計算下次重置時間
        function getNextResetTime() {
            const now = new Date();
            const nextReset = new Date();
            nextReset.setHours(resetHour, resetMinute, 0, 0);
            
            // 如果今天的重置時間已過，設定為明天
            if (now >= nextReset) {
                nextReset.setDate(nextReset.getDate() + 1);
            }
            
            return nextReset;
        }
        
        // 更新倒數計時器
        function updateCountdown() {
            const now = new Date();
            const nextReset = getNextResetTime();
            const diff = nextReset - now;
            
            if (diff <= 0) {
                document.getElementById('countdownTimer').textContent = '正在重置...';
                // 重新載入任務
                setTimeout(() => loadDailyTasks(), 1000);
                return;
            }
            
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);
            
            document.getElementById('countdownTimer').textContent = 
                `${hours.toString().padStart(2, '0')} : ${minutes.toString().padStart(2, '0')} : ${seconds.toString().padStart(2, '0')}`;

            // 動態更新背景顏色
            const totalSecondsInDay = 24 * 60 * 60;
            const remainingSeconds = diff / 1000;
            const percentage = Math.max(0, Math.min(1, remainingSeconds / totalSecondsInDay));

            // 顏色插值：從灰色 (#888) 到粉紅色 (#E91E63)
            const startColor = { r: 136, g: 136, b: 136 }; // #888888
            const endColor = { r: 233, g: 30, b: 99 };   // #E91E63

            const r = Math.round(startColor.r + (endColor.r - startColor.r) * (1 - percentage));
            const g = Math.round(startColor.g + (endColor.g - startColor.g) * (1 - percentage));
            const b = Math.round(startColor.b + (endColor.b - startColor.b) * (1 - percentage));

            const color1 = `rgb(${r}, ${g}, ${b})`;
            const color2 = `rgb(${Math.max(0, r - 40)}, ${Math.max(0, g - 40)}, ${Math.max(0, b - 40)})`;

            const countdownDiv = document.getElementById('countdownDiv');
            if (countdownDiv) {
                countdownDiv.style.background = `linear-gradient(135deg, ${color1} 0%, ${color2} 100%)`;
            }
        }
        
        // 立即更新一次
        updateCountdown();
        
        // 清除舊的計時器
        if (countdownInterval) {
            clearInterval(countdownInterval);
        }
        
        // 每秒更新
        countdownInterval = setInterval(updateCountdown, 1000);
        
        // 從 daily_config 載入季節資訊、大蠟燭堆文字和資料來源
        const now = new Date();
        const { data: seasonConfig, error: seasonError } = await supabase
            .from('daily_config')
            .select('*')
            .in('config_key', [
                'season_name', 
                'season_start_date', 
                'season_end_date', 
                'big_candle_text',
                'source_links'
            ]);
        
        if (seasonError) {
            console.error('Error loading season config:', seasonError);
            document.getElementById('seasonalCandleInfo').textContent = '無法載入季節資訊';
        } else {
            let seasonName = '';
            let seasonStartDate = '';
            let seasonEndDate = '';
            let bigCandleText = '每日隨機刷新';
            let sourceLinks = [];
            
            if (seasonConfig && seasonConfig.length > 0) {
                seasonConfig.forEach(config => {
                    if (config.config_key === 'season_name') seasonName = config.config_value;
                    if (config.config_key === 'season_start_date') seasonStartDate = config.config_value;
                    if (config.config_key === 'season_end_date') seasonEndDate = config.config_value;
                    if (config.config_key === 'big_candle_text') bigCandleText = config.config_value;
                    if (config.config_key === 'source_links') {
                        try {
                            sourceLinks = JSON.parse(config.config_value || '[]');
                        } catch (e) {
                            sourceLinks = [];
                        }
                    }
                });
            }
            
            // 預設連結（如果沒有設定）
            if (sourceLinks.length === 0) {
                sourceLinks = [
                    { title: '詳細攻略', url: 'https://9-bit.jp/skygold/6593' },
                    { title: '社群討論', url: 'https://discord.com/channels/575762611111592007/575827924343848960' }
                ];
            }
            
            // 更新大蠟燭堆文字
            document.getElementById('bigCandleInfo').textContent = bigCandleText;
            
            // 如果有配置季節名稱
            if (seasonName) {
                // 情況1：沒有任何日期，顯示尚未開始
                if (!seasonStartDate && !seasonEndDate) {
                    document.getElementById('seasonalCandleInfo').innerHTML = `
                        <strong>${seasonName}</strong><br>
                        <small style="color: #ff9800;">尚未開始</small>
                    `;
                }
                // 情況2：只有開始日期，沒有結束日期，顯示已開始X天
                else if (seasonStartDate && !seasonEndDate) {
                    const startDate = new Date(seasonStartDate);
                    if (now >= startDate) {
                        const daysPassed = Math.floor((now - startDate) / (1000 * 60 * 60 * 24));
                        document.getElementById('seasonalCandleInfo').innerHTML = `
                            <strong>${seasonName}</strong><br>
                            <small style="color: #4caf50;">已開始 ${daysPassed} 天</small>
                        `;
                    } else {
                        const daysUntil = Math.ceil((startDate - now) / (1000 * 60 * 60 * 24));
                        const formattedDate = `${startDate.getMonth()+1}/${startDate.getDate()}`;
                        document.getElementById('seasonalCandleInfo').innerHTML = `
                            <strong>${seasonName}</strong><br>
                            <small style="color: #ff9800;">${formattedDate} 開始 (${daysUntil}天後)</small>
                        `;
                    }
                }
                // 情況3：有完整日期，顯示剩餘天數
                else if (seasonStartDate && seasonEndDate) {
                    const startDate = new Date(seasonStartDate);
                    const endDate = new Date(seasonEndDate);
                    
                    // 檢查是否在季節期間內
                    if (now >= startDate && now <= endDate) {
                        // 當前有季節，計算剩餘天數
                        const daysLeft = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
                        document.getElementById('seasonalCandleInfo').innerHTML = `
                            <strong>${seasonName}</strong><br>
                            <small style="color: #666;">剩餘 ${daysLeft} 天</small>
                        `;
                    } else if (now < startDate) {
                        // 季節還未開始
                        const daysUntil = Math.ceil((startDate - now) / (1000 * 60 * 60 * 24));
                        const formattedDate = `${startDate.getMonth()+1}/${startDate.getDate()}`;
                        document.getElementById('seasonalCandleInfo').innerHTML = `
                            <strong>${seasonName}</strong><br>
                            <small style="color: #ff9800;">${formattedDate} 開始 (${daysUntil}天後)</small>
                        `;
                    } else {
                        // 季節已結束
                        document.getElementById('seasonalCandleInfo').innerHTML = `
                            <strong>${seasonName}</strong><br>
                            <small style="color: #999;">已結束</small>
                        `;
                    }
                }
            } else {
                // 沒有配置季節
                document.getElementById('seasonalCandleInfo').innerHTML = `
                    <strong>無季節</strong><br>
                    <small style="color: #999;">管理員尚未設定</small>
                `;
            }
            
            // 更新資料來源連結（動態）
            const sourceInfoElement = document.querySelector('.source-info');
            if (sourceInfoElement) {
                const linksHTML = sourceLinks.map(link => `
                    <p>
                        <i class="fas fa-link"></i> <strong>${link.title}：</strong>
                        <a href="${link.url}" target="_blank">${link.title}</a>
                    </p>
                `).join('');
                
                sourceInfoElement.innerHTML = linksHTML;
            }
        }
        
        // 載入任務簡評列表（最多10則，按愛心排序）
        await loadTaskComments();
        
    } catch (error) {
        console.error('Error in loadDailyTasks:', error);
        document.getElementById('countdownTimer').textContent = '載入失敗';
    }
}

// ==================== 初始化任務表單 ====================
function initTaskForm() {
    const toggleBtn = document.getElementById('toggleTaskFormBtn');
    const formContainer = document.getElementById('taskFormContainer');
    const taskForm = document.getElementById('newTaskForm');
    const cancelBtn = document.getElementById('cancelTaskBtn');
    
    if (toggleBtn && formContainer) {
        toggleBtn.addEventListener('click', () => {
            formContainer.classList.toggle('active');
            const isActive = formContainer.classList.contains('active');
            toggleBtn.innerHTML = isActive
                ? '<i class="fas fa-minus"></i> 收起簡評區'
                : '<i class="fas fa-edit"></i> 今日任務簡評或說明';
        });
    }
    
    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            formContainer.classList.remove('active');
            toggleBtn.innerHTML = '<i class="fas fa-edit"></i> 今日任務簡評或說明';
            // 延遲重置表單以獲得更好的動畫效果
            setTimeout(() => taskForm.reset(), 500);
        });
    }
    
    if (taskForm) {
        taskForm.addEventListener('submit', handleTaskSubmit);
    }
}

// ==================== 處理任務提交 ====================
async function handleTaskSubmit(e) {
    e.preventDefault();
    
    const content = document.getElementById('taskContent').value;
    
    if (!content) {
        alert('請填寫任務內容');
        return;
    }
    
    try {
        // 從 daily_config 讀取管理員設定的時間
        const { data: configData, error: configError } = await supabase
            .from('daily_config')
            .select('*')
            .in('config_key', ['task_reset_hour', 'task_reset_minute']);
        
        let resetHour = 15; // 預設下午3點
        let resetMinute = 0;
        
        if (!configError && configData && configData.length > 0) {
            configData.forEach(config => {
                if (config.config_key === 'task_reset_hour') {
                    resetHour = parseInt(config.config_value);
                }
                if (config.config_key === 'task_reset_minute') {
                    resetMinute = parseInt(config.config_value);
                }
            });
        }
        
        // 計算明天的重置時間
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(resetHour, resetMinute, 0, 0);
        
        // 新增任務簡評（不覆蓋舊的）
        const { error } = await supabase
            .from('daily_tasks')
            .insert([{
                content: content,
                expires_at: tomorrow.toISOString(),
                is_active: true
            }]);
        
        if (error) throw error;

        // 清除緩存並重新載入
        clearCache('daily_tasks'); // 只清除任務緩存

        // 關閉表單並重置
        const formContainer = document.getElementById('taskFormContainer');
        formContainer.classList.remove('active');
        document.getElementById('toggleTaskFormBtn').innerHTML = '<i class="fas fa-edit"></i> 今日任務簡評或說明';
        setTimeout(() => document.getElementById('newTaskForm').reset(), 500);

        alert('簡評發布成功！感謝您的分享！');
        
        // 重新載入任務簡評列表
        await loadTaskComments();
        
    } catch (error) {
        console.error('Error submitting task:', error);
        alert('發布失敗，請稍後再試');
    }
}

// ==================== 載入任務簡評列表 ====================
async function loadTaskComments() {
    try {
        // 載入所有任務簡評（按愛心數排序，最多10則）
        const { data, error } = await supabase
            .from('daily_tasks')
            .select('*')
            .eq('is_active', true)
            .eq('is_hidden', false)
            .order('likes_count', { ascending: false })
            .order('created_at', { ascending: false })
            .limit(10);
        
        if (error) throw error;
        
        const container = document.getElementById('taskCommentsList');
        if (!container) return;
        
        if (!data || data.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #999; padding: 2rem;">還沒有任何簡評，快來發布第一則吧！</p>';
            return;
        }
        
        container.innerHTML = data.map((task) => {
            const isLiked = userLikes.has(`task_${task.id}`);
            const hasReported = userReports.has(`task_${task.id}`);
            const timeAgo = getTimeAgo(task.created_at);
            const authorDisplay = task.is_anonymous ? '匿名' : (task.author_name || '匿名');
            
            return `
                <div class="task-comment-item" data-task-id="${task.id}">
                    <div class="task-comment-header">
                        <span class="task-comment-author"><i class="fas fa-user"></i> ${authorDisplay}</span>
                        <span class="task-comment-time">${timeAgo}</span>
                    </div>
                    <div class="task-comment-content">${task.content}</div>
                    <div class="task-comment-actions">
                        <button class="task-like-btn ${isLiked ? 'liked' : ''}" 
                                onclick="toggleTaskLike('${task.id}')"
                                title="點讚">
                            <i class="fas fa-heart"></i>
                            <span>${task.likes_count || 0}</span>
                        </button>
                        <button class="task-report-btn ${hasReported ? 'reported' : ''}" 
                                onclick="openTaskReportModal('${task.id}', '${task.content.replace(/'/g, "\\'").substring(0, 30)}...')"
                                title="檢舉內容">
                            <i class="fas fa-flag"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Error loading task comments:', error);
        const container = document.getElementById('taskCommentsList');
        if (container) {
            container.innerHTML = '<p style="text-align: center; color: #999;">載入失敗，請稍後再試</p>';
        }
    }
}

// ==================== 任務簡評點讚（防抖優化） ====================
// 待處理的點讚佇列
let pendingLikes = new Map(); // taskId -> { isLiked: boolean, originalCount: number, currentCount: number }
let likeDebounceTimers = new Map(); // taskId -> timerId

// 文章和社群創作的待處理點讚佇列
const pendingContentLikes = new Map();
const contentLikeDebounceTimers = new Map();

async function toggleTaskLike(taskId) {
    const key = `task_${taskId}`;
    
    // 獲取當前任務的 DOM 元素
    const taskElement = document.querySelector(`[data-task-id="${taskId}"]`);
    if (!taskElement) return;
    
    const likeBtn = taskElement.querySelector('.task-like-btn');
    const likeCountSpan = likeBtn.querySelector('span');
    const currentCount = parseInt(likeCountSpan.textContent) || 0;
    
    // 檢查是否已點讚
    const isCurrentlyLiked = likeBtn.classList.contains('liked');
    
    // 立即更新 UI
    if (isCurrentlyLiked) {
        // 收回點讚
        likeBtn.classList.remove('liked');
        likeCountSpan.textContent = currentCount - 1;
        userLikes.delete(key);
    } else {
        // 點讚
        likeBtn.classList.add('liked');
        likeCountSpan.textContent = currentCount + 1;
        userLikes.add(key);
    }
    
    // 儲存到 localStorage
    saveUserLikes();
    
    // 記錄到待處理佇列
    if (!pendingLikes.has(taskId)) {
        // 第一次操作，記錄原始狀態
        pendingLikes.set(taskId, {
            originalLiked: isCurrentlyLiked,
            originalCount: currentCount,
            currentLiked: !isCurrentlyLiked,
            currentCount: isCurrentlyLiked ? currentCount - 1 : currentCount + 1
        });
    } else {
        // 更新當前狀態
        const pending = pendingLikes.get(taskId);
        pending.currentLiked = !isCurrentlyLiked;
        pending.currentCount = isCurrentlyLiked ? currentCount - 1 : currentCount + 1;
    }
    
    // 清除舊的計時器
    if (likeDebounceTimers.has(taskId)) {
        clearTimeout(likeDebounceTimers.get(taskId));
    }
    
    // 設定新的 10 秒計時器
    const timerId = setTimeout(async () => {
        await syncLikeToDatabase(taskId);
    }, 10000); // 10秒
    
    likeDebounceTimers.set(taskId, timerId);
}

// 同步點讚到資料庫（任務簡評）
async function syncLikeToDatabase(taskId) {
    const pending = pendingLikes.get(taskId);
    if (!pending) return;
    
    const key = `task_${taskId}`;
    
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
                .from('task_likes')
                .insert([{
                    task_id: taskId,
                    user_ip: userIP,
                    user_fingerprint: userIP
                }]);
            
            if (likeError && likeError.code !== '23505') {
                throw likeError;
            }
            
            // 更新點讚計數
            await supabase
                .from('daily_tasks')
                .update({ likes_count: pending.currentCount })
                .eq('id', taskId);
            
            console.log('點讚已同步到資料庫');
        } else if (!finalLiked && originalLiked) {
            // 刪除點讚
            await supabase
                .from('task_likes')
                .delete()
                .eq('task_id', taskId)
                .eq('user_ip', userIP);
            
            // 更新點讚計數
            await supabase
                .from('daily_tasks')
                .update({ likes_count: pending.currentCount })
                .eq('id', taskId);
            
            console.log('點讚已收回並同步');
        }
        
    } catch (error) {
        console.error('Error syncing like to database:', error);
        // 同步失敗，重新載入以獲取正確狀態
        await loadTaskComments();
    } finally {
        // 清理
        pendingLikes.delete(taskId);
        likeDebounceTimers.delete(taskId);
    }
}

// 同步內容點讚到資料庫（文章和社群創作）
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
        await loadAllContent();
    } finally {
        // 清理
        pendingContentLikes.delete(key);
        contentLikeDebounceTimers.delete(key);
    }
}

// ==================== 打開任務簡評檢舉模態視窗 ====================
function openTaskReportModal(taskId, taskPreview) {
    const key = `task_${taskId}`;
    
    if (userReports.has(key)) {
        alert('你已經檢舉過此內容');
        return;
    }
    
    currentReportTarget = { type: 'task', id: taskId, title: taskPreview };
    document.getElementById('reportReason').value = '';
    
    const reportModal = document.getElementById('reportModal');
    if (reportModal) {
        reportModal.style.display = 'block';
    }
}

// ==================== 處理任務簡評檢舉 ====================
async function handleTaskReportSubmit(taskId, reason) {
    const key = `task_${taskId}`;
    
    try {
        // 新增檢舉記錄
        const { error: reportError } = await supabase
            .from('task_reports')
            .insert([{
                task_id: taskId,
                user_ip: userIP,
                reason: reason,
                status: 'pending'
            }]);
        
        if (reportError) {
            if (reportError.code === '23505') {
                alert('你已經檢舉過此內容');
                return;
            }
            throw reportError;
        }
        
        // 更新檢舉計數
        const { data: taskData } = await supabase
            .from('daily_tasks')
            .select('report_count')
            .eq('id', taskId)
            .single();
        
        const newCount = (taskData?.report_count || 0) + 1;
        
        await supabase
            .from('daily_tasks')
            .update({ 
                report_count: newCount,
                is_hidden: newCount >= 3
            })
            .eq('id', taskId);
        
        // 儲存到 localStorage
        userReports.add(key);
        saveUserReports();
        
        // 如果達到3次，發送郵件通知管理員
        if (newCount >= 3 && GAS_CONFIG.url) {
            try {
                await fetch(GAS_CONFIG.url, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        type: 'report',
                        contentType: 'task',
                        contentId: taskId,
                        reportReason: reason,
                        reportCount: newCount,
                        userIp: userIP
                    })
                });
            } catch (error) {
                console.error('Error sending email:', error);
            }
        }
        
        alert('檢舉已提交，感謝你的回報');
        
        // 重新載入任務簡評
        await loadTaskComments();
        
    } catch (error) {
        console.error('Error reporting task:', error);
        alert('檢舉提交失敗，請稍後再試');
    }
}

// ==================== 載入所有內容 ====================
async function loadAllContent() {
    await loadPosts('news', 'newsGrid');
    await loadPosts('guides', 'guidesGrid');
    await loadCommunityContent();
    await loadCreators();
}

// ==================== 載入文章 ====================
async function loadPosts(section, gridId) {
    const grid = document.getElementById(gridId);
    grid.innerHTML = '<div class="loading">載入中...</div>';

    try {
        // 嘗試使用緩存
        const cacheKey = `posts_${section}`;
        const cached = getCachedData(cacheKey);
        if (cached) {
            renderPosts(cached, grid);
            return;
        }

        let categoryFilter = section === 'news' 
            ? ['復刻先祖', '新季節', '官方公告', '體驗服']
            : ['新手專區', '地圖指南', '進階技巧'];

        const now = new Date().toISOString();
        
        const { data, error } = await supabase
            .from('posts')
            .select('*')
            .in('category', categoryFilter)
            .eq('is_published', true)
            .or(`display_start_time.is.null,display_start_time.lte.${now}`)
            .or(`display_end_time.is.null,display_end_time.gte.${now}`)
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!data || data.length === 0) {
            grid.innerHTML = '<div class="loading">暫無內容</div>';
            return;
        }

        // 緩存數據
        setCachedData(cacheKey, data);
        renderPosts(data, grid);
    } catch (error) {
        console.error('Error loading posts:', error);
        grid.innerHTML = '<div class="loading">載入失敗，請稍後再試</div>';
    }
}

// ==================== 渲染文章 ====================
function renderPosts(posts, container) {
    if (!posts || posts.length === 0) {
        container.innerHTML = '<div class="loading">暫無內容</div>';
        return;
    }

    container.innerHTML = posts.map(post => {
        const isLiked = userLikes.has(`post_${post.id}`);
        const hasReported = userReports.has(`post_${post.id}`);
        const authorDisplay = post.is_anonymous ? '匿名' : (post.author_name || '未知作者');
        const timeAgo = getTimeAgo(post.created_at);
        
        return `
            <div class="content-card" data-id="${post.id}" data-category="${post.category}">
                ${post.cover_image_url 
                    ? `<img src="${post.cover_image_url}" alt="${post.title}" class="content-card-image">`
                    : ''}
                <div class="content-card-body">
                    <span class="content-card-category">${post.category}</span>
                    <h3 class="content-card-title">${post.title}</h3>
                    <p class="content-card-meta">
                        <i class="fas fa-user"></i> ${authorDisplay} · 
                        <i class="fas fa-clock"></i> ${timeAgo}
                    </p>
                    <p class="content-card-description">${truncateText(post.content, 100)}</p>
                    <div class="content-card-actions">
                        <button class="btn btn-primary btn-view" onclick="viewPostDetail('${post.id}')">查看詳情</button>
                        <button class="like-button ${isLiked ? 'liked' : ''}" onclick="toggleLike('post', '${post.id}')">
                            <i class="fas fa-heart"></i>
                            <span>${post.likes_count || 0}</span>
                        </button>
                        <button class="report-button ${hasReported ? 'reported' : ''}" 
                                onclick="openReportModal('post', '${post.id}', '${post.title.replace(/'/g, "\\'")}')"
                                title="檢舉內容">
                            <i class="fas fa-flag"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ==================== 載入社群創作 ====================
async function loadCommunityContent() {
    const grid = document.getElementById('communityGrid');
    grid.innerHTML = '<div class="loading">載入中...</div>';

    try {
        const { data, error } = await supabase
            .from('community_content')
            .select('*')
            .eq('status', 'approved')
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!data || data.length === 0) {
            grid.innerHTML = '<div class="loading">暫無創作內容</div>';
            return;
        }

        renderCommunityContent(data, grid);
    } catch (error) {
        console.error('Error loading community content:', error);
        grid.innerHTML = '<div class="loading">載入失敗，請稍後再試</div>';
    }
}

// ==================== 渲染社群創作 ====================
function renderCommunityContent(items, container) {
    container.innerHTML = items.map(item => {
        const isLiked = userLikes.has(`community_${item.id}`);
        const hasReported = userReports.has(`community_${item.id}`);
        const authorDisplay = item.is_anonymous ? '匿名' : (item.author_name || '未知作者');
        const timeAgo = getTimeAgo(item.created_at);
        
        return `
            <div class="content-card" data-id="${item.id}" data-category="${item.content_type}">
                <div class="content-card-image"></div>
                <div class="content-card-body">
                    <span class="content-card-category">${item.content_type}</span>
                    <h3 class="content-card-title">${item.title}</h3>
                    <p class="content-card-meta">
                        <i class="fas fa-user"></i> ${authorDisplay} · 
                        <i class="fas fa-clock"></i> ${timeAgo}
                    </p>
                    <p class="content-card-description">${item.description || '無描述'}</p>
                    ${item.file_url ? `<p><a href="${item.file_url}" target="_blank">下載/查看檔案</a></p>` : ''}
                    <div class="content-card-actions">
                        <button class="btn btn-primary btn-view" onclick="viewCommunityDetail('${item.id}')">查看詳情</button>
                        <button class="like-button ${isLiked ? 'liked' : ''}" onclick="toggleLike('community', '${item.id}')">
                            <i class="fas fa-heart"></i>
                            <span>${item.likes_count || 0}</span>
                        </button>
                        <button class="report-button ${hasReported ? 'reported' : ''}" 
                                onclick="openReportModal('community', '${item.id}', '${item.title.replace(/'/g, "\\'")}')"
                                title="檢舉內容">
                            <i class="fas fa-flag"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ==================== 載入創作者 ====================
async function loadCreators() {
    const grid = document.getElementById('creatorsGrid');
    grid.innerHTML = '<div class="loading">載入中...</div>';

    try {
        const { data, error } = await supabase
            .from('creators')
            .select('*')
            .order('id', { ascending: true });

        if (error) throw error;

        if (!data || data.length === 0) {
            grid.innerHTML = '<div class="loading">暫無推薦創作者</div>';
            return;
        }

        renderCreators(data, grid);
    } catch (error) {
        console.error('Error loading creators:', error);
        grid.innerHTML = '<div class="loading">載入失敗，請稍後再試</div>';
    }
}

// ==================== 渲染創作者 ====================
function renderCreators(creators, container) {
    container.innerHTML = creators.map(creator => `
        <div class="creator-card" data-id="${creator.id}" data-category="${creator.creator_type}">
            <img src="${creator.avatar_url || 'https://via.placeholder.com/120'}" 
                 alt="${creator.name}" 
                 class="creator-avatar">
            <h3 class="creator-name">${creator.name}</h3>
            <span class="creator-type">${creator.creator_type}</span>
            <p class="creator-description">${creator.description || '無描述'}</p>
            <a href="${creator.channel_url}" target="_blank" class="creator-link">
                <i class="fas fa-external-link-alt"></i> 前往頻道
            </a>
        </div>
    `).join('');
}

// ==================== 篩選內容 ====================
function filterContent(sectionId, category) {
    const grid = document.querySelector(`#${sectionId} .content-grid, #${sectionId} .creators-grid`);
    const cards = grid.querySelectorAll('.content-card, .creator-card');

    cards.forEach(card => {
        if (category === 'all' || card.dataset.category === category) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// ==================== 點讚功能（即時更新版） ====================
async function toggleLike(type, id) {
    const key = `${type}_${id}`;
    
    // 檢查限流
    const canProceed = await checkRateLimit('like');
    if (!canProceed) {
        alert('操作過於頻繁，請稍後再試');
        return;
    }

    // 獲取當前內容的 DOM 元素
    const contentElement = document.querySelector(`[data-id="${id}"]`);
    if (!contentElement) {
        console.error('找不到對應的內容元素');
        return;
    }
    
    const likeBtn = contentElement.querySelector('.like-button');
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
    saveUserLikes();
    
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

// ==================== 查看文章詳情 ====================
async function viewPostDetail(postId) {
    // 在新標籤頁打開詳情頁面
    window.open(`detail.html?type=post&id=${postId}`, '_blank');
}

// ==================== 查看社群創作詳情 ====================
async function viewCommunityDetail(contentId) {
    // 在新標籤頁打開詳情頁面
    window.open(`detail.html?type=community&id=${contentId}`, '_blank');
}

// ==================== 載入內容的圖片 ====================
async function loadImagesForContent(contentId, contentType) {
    try {
        const column = contentType === 'post' ? 'post_id' : 'community_content_id';
        const { data, error } = await supabase
            .from('images')
            .select('*')
            .eq(column, contentId)
            .order('image_order');

        if (error) throw error;
        return data || [];
    } catch (error) {
        console.error('Error loading images:', error);
        return [];
    }
}

// ==================== 顯示詳情模態視窗 ====================
function showDetailModal(data, type, images = []) {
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
            ${data.cover_image_url ? `<img src="${data.cover_image_url}" alt="${data.title}">` : ''}
            ${imagesHTML}
            <div class="detail-content-body">${htmlContent}</div>
            <div class="copyright-notice">
                <i class="fas fa-info-circle"></i> 
                本網站不負責版權維護，如有侵權內容將會刪除。
            </div>
        `;
    } else if (type === 'community') {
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
            <p><strong>描述：</strong>${data.description || '無描述'}</p>
            ${data.file_url ? `<p><a href="${data.file_url}" target="_blank" class="btn btn-primary">下載/查看檔案</a></p>` : ''}
            ${imagesHTML}
            <div class="copyright-notice">
                <i class="fas fa-info-circle"></i> 
                本網站不負責版權維護，如有侵權內容將會刪除。
            </div>
        `;
    }

    detailModal.style.display = 'block';
}

// ==================== 圖片畫廊初始化 ====================
function initImageGallery() {
    // 創建圖片模態視窗
    const imageModal = document.createElement('div');
    imageModal.id = 'imageModal';
    imageModal.className = 'image-modal';
    imageModal.innerHTML = `
        <span class="close" onclick="closeImageGallery()">&times;</span>
        <div class="image-modal-content">
            <img id="galleryImage" src="" alt="Gallery">
            <button class="image-modal-nav prev" onclick="navigateGallery(-1)">
                <i class="fas fa-chevron-left"></i>
            </button>
            <button class="image-modal-nav next" onclick="navigateGallery(1)">
                <i class="fas fa-chevron-right"></i>
            </button>
        </div>
    `;
    document.body.appendChild(imageModal);
}

function openImageGallery(images, startIndex = 0) {
    currentImageGallery = images;
    currentImageIndex = startIndex;
    updateGalleryImage();
    document.getElementById('imageModal').style.display = 'block';
}

function closeImageGallery() {
    document.getElementById('imageModal').style.display = 'none';
}

function navigateGallery(direction) {
    currentImageIndex += direction;
    if (currentImageIndex < 0) {
        currentImageIndex = currentImageGallery.length - 1;
    } else if (currentImageIndex >= currentImageGallery.length) {
        currentImageIndex = 0;
    }
    updateGalleryImage();
}

function updateGalleryImage() {
    const img = document.getElementById('galleryImage');
    img.src = currentImageGallery[currentImageIndex];
}

// ==================== 開啟表單模態視窗 ====================
function openFormModal(section) {
    const formModal = document.getElementById('formModal');
    const formSection = document.getElementById('formSection');
    const formModalTitle = document.getElementById('formModalTitle');
    const postCategory = document.getElementById('postCategory');
    const contentForm = document.getElementById('contentForm');
    
    if (!formModal) return;
    
    // 設置區域
    formSection.value = section;
    
    // 設置標題和分類
    const categories = {
        news: {
            title: '發布新消息',
            options: ['復刻先祖', '新季節', '官方公告', '其他']
        },
        guides: {
            title: '發布新攻略',
            options: ['新手專區', '地圖指南', '進階技巧', '其他']
        },
        community: {
            title: '發布新創作',
            options: ['樂譜', '繪畫', '攻略影片', '其他']
        }
    };
    
    const config = categories[section] || { title: '發布內容', options: [] };
    formModalTitle.innerHTML = `<i class="fas fa-edit"></i> ${config.title}`;
    
    // 先清空表單（在更新選擇器之前）
    contentForm.reset();
    document.getElementById('imagePreviewContainer').innerHTML = '';
    
    // 設置分類選項
    postCategory.innerHTML = '<option value="">請選擇分類</option>' + 
        config.options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
    
    // 更新已存在的 custom select 顯示
    // wrapper 是 select 的前一個兄弟元素
    const wrapper = postCategory.previousElementSibling;
    if (wrapper && wrapper.classList.contains('custom-select-wrapper')) {
        const trigger = wrapper.querySelector('.select-trigger span');
        const optionsContainer = wrapper.querySelector('.options-container');
        
        if (trigger && optionsContainer) {
            // 更新觸發器文字
            trigger.textContent = '請選擇分類';
            
            // 更新選項列表
            optionsContainer.innerHTML = '';
            Array.from(postCategory.options).forEach((option, index) => {
                const optionDiv = document.createElement('div');
                optionDiv.className = 'option';
                optionDiv.textContent = option.textContent;
                optionDiv.setAttribute('data-value', option.value);
                
                if (option.value === '' || option.disabled) {
                    optionDiv.classList.add('disabled');
                }
                
                // 點擊事件
                optionDiv.addEventListener('click', function() {
                    if (this.classList.contains('disabled')) return;
                    
                    optionsContainer.querySelectorAll('.option').forEach(opt => {
                        opt.classList.remove('selected');
                    });
                    this.classList.add('selected');
                    trigger.textContent = this.textContent;
                    postCategory.value = this.getAttribute('data-value');
                    
                    const event = new Event('change', { bubbles: true });
                    postCategory.dispatchEvent(event);
                    
                    wrapper.classList.remove('open');
                });
                
                optionsContainer.appendChild(optionDiv);
            });
        }
    }
    
    // 顯示模態視窗
    formModal.style.display = 'block';
}

// ==================== 處理表單提交 ====================
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const section = document.getElementById('formSection').value;
    const title = document.getElementById('postTitle').value;
    const category = document.getElementById('postCategory').value;
    const content = document.getElementById('postContent').value;
    const authorName = document.getElementById('authorName').value;
    const isAnonymous = document.getElementById('isAnonymous').checked;
    const fileUrl = document.getElementById('fileUrl') ? document.getElementById('fileUrl').value : null;
    
    if (!title || !category || !content) {
        alert('請填寫所有必填欄位');
        return;
    }
    
    // 顯示預覽確認
    showFormPreview({
        section,
        title,
        category,
        content,
        authorName: isAnonymous ? '匿名' : (authorName || '匿名'),
        isAnonymous,
        fileUrl
    });
}

// ==================== 實際提交表單 ====================
async function actuallySubmitForm(formData) {
    const { section, title, category, content, authorName, isAnonymous, fileUrl } = formData;
    const formModal = document.getElementById('formModal');
    
    try {
        // 準備資料
        const postData = {
            title: title,
            category: category,
            content: content,
            author_name: isAnonymous ? null : (authorName === '匿名' ? null : authorName),
            is_anonymous: isAnonymous
        };
        
        // 如果是 posts 表，添加 section
        if (section !== 'community') {
            postData.section = section;
        } else if (fileUrl) {
            // 如果是社群創作且有檔案網址，添加 file_url
            postData.file_url = fileUrl;
        }
        
        // 插入到資料庫
        const table = section === 'community' ? 'community_content' : 'posts';
        const { data, error } = await supabase
            .from(table)
            .insert([postData])
            .select();
        
        if (error) {
            console.error('Database error:', error);
            throw error;
        }
        
        // 處理圖片上傳
        const uploadedImages = window.uploadedImages || [];
        if (uploadedImages.length > 0 && data && data[0]) {
            const contentId = data[0].id;
            const imagePromises = uploadedImages.map(async (imageData, index) => {
                return supabase
                    .from('content_images')
                    .insert([{
                        post_id: section === 'community' ? null : contentId,
                        community_content_id: section === 'community' ? contentId : null,
                        image_url: imageData,
                        display_order: index
                    }]);
            });
            await Promise.all(imagePromises);
        }
        
        // 清除緩存
        clearCache(`posts_${section}`);
        if (section === 'community') {
            clearCache('community');
        }
        
        // 關閉模態視窗
        if (formModal) formModal.style.display = 'none';
        
        // 重新載入內容
        await loadAllContent();
        
        alert('發布成功！');
        
        // 清空圖片緩存
        window.uploadedImages = [];
        
        // 清空表單
        document.getElementById('contentForm').reset();
        document.getElementById('imagePreviewContainer').innerHTML = '';
        
    } catch (error) {
        console.error('Error submitting form:', error);
        alert('發布失敗，請稍後再試');
    }
}

// ==================== 顯示表單預覽 ====================
function showFormPreview(formData) {
    const { section, title, category, content, authorName } = formData;
    
    // 創建預覽模態視窗
    const previewModal = document.createElement('div');
    previewModal.className = 'modal';
    previewModal.style.display = 'block';
    previewModal.innerHTML = `
        <div class="modal-content" style="max-width: 800px;">
            <span class="close" onclick="this.parentElement.parentElement.remove()">&times;</span>
            <h2><i class="fas fa-eye"></i> 發布預覽</h2>
            <div style="background: #f9f9f9; padding: 2rem; border-radius: 8px; margin: 1rem 0;">
                <div style="margin-bottom: 1rem;">
                    <span class="content-card-category">${category}</span>
                </div>
                <h3 style="margin: 0.5rem 0; color: #333;">${title}</h3>
                <p style="color: #666; font-size: 0.9rem; margin-bottom: 1rem;">
                    <i class="fas fa-user"></i> ${authorName}
                </p>
                <div style="padding: 1.5rem; background: white; border-radius: 8px; max-height: 50vh; overflow-y: auto;">
                    <div class="markdown-content">${marked.parse(content)}</div>
                </div>
            </div>
            <div class="form-actions" style="justify-content: center; gap: 1rem;">
                <button type="button" class="btn btn-primary" onclick="confirmFormPublish(${JSON.stringify(formData).replace(/"/g, '&quot;')})" style="padding: 0.75rem 2rem;">
                    <i class="fas fa-check"></i> 確認發布
                </button>
                <button type="button" class="btn btn-secondary" onclick="this.closest('.modal').remove()" style="padding: 0.75rem 2rem;">
                    <i class="fas fa-edit"></i> 返回編輯
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(previewModal);
    
    // 點擊外部關閉
    previewModal.addEventListener('click', (e) => {
        if (e.target === previewModal) {
            previewModal.remove();
        }
    });
}

// ==================== 確認發布 ====================
function confirmFormPublish(formData) {
    // 關閉預覽模態視窗
    const previewModals = document.querySelectorAll('.modal');
    previewModals.forEach(modal => {
        if (modal.querySelector('.markdown-content')) {
            modal.remove();
        }
    });
    
    // 實際提交
    actuallySubmitForm(formData);
}

function openCreatorModal() {
    const creatorModal = document.getElementById('creatorModal');
    const creatorForm = document.getElementById('creatorForm');
    
    if (!creatorModal) return;
    
    // 清空表單
    if (creatorForm) creatorForm.reset();
    
    // 顯示模態視窗
    creatorModal.style.display = 'block';
    
    // YouTube 連結監聽和頭像自動抽取
    const creatorLink = document.getElementById('creatorLink');
    const creatorAvatar = document.getElementById('creatorAvatar');
    
    if (creatorLink && creatorAvatar) {
        // 移除舊的監聽器（如果存在）
        creatorLink.removeEventListener('blur', handleCreatorLinkBlur);
        // 添加新監聽器
        creatorLink.addEventListener('blur', handleCreatorLinkBlur);
    }
}

// YouTube URL 處理
function handleCreatorLinkBlur() {
    const url = this.value.trim();
    const avatarInput = document.getElementById('creatorAvatar');
    
    if (!url || !avatarInput) return;
    
    // 檢查是否為 YouTube 連結
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
        const videoId = extractYouTubeID(url);
        if (videoId) {
            // 使用 YouTube 縮圖 API
            const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
            avatarInput.value = thumbnailUrl;
            
            // 顯示提示
            const originalPlaceholder = avatarInput.placeholder;
            avatarInput.placeholder = '✅ 已自動填充 YouTube 頻道頭像';
            setTimeout(() => {
                avatarInput.placeholder = originalPlaceholder;
            }, 3000);
        }
    }
}

// 提取 YouTube Video ID
function extractYouTubeID(url) {
    // 支援多種 YouTube URL 格式
    const patterns = [
        /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/ ]{11})/i,
        /^([^"&?\/ ]{11})$/  // 直接輸入 video ID
    ];
    
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match && match[1]) {
            return match[1];
        }
    }
    
    return null;
}

// ==================== 處理創作者提交 ====================
async function handleCreatorSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('creatorName').value;
    const category = document.getElementById('creatorCategory').value;
    const description = document.getElementById('creatorDescription').value;
    const link = document.getElementById('creatorLink').value;
    const avatar = document.getElementById('creatorAvatar').value;
    const creatorModal = document.getElementById('creatorModal');
    
    if (!name || !category || !description || !link) {
        alert('請填寫所有必填欄位');
        return;
    }
    
    try {
        // 插入到資料庫
        const { data, error } = await supabase
            .from('creators')
            .insert([{
                name: name,
                category: category,
                description: description,
                link: link,
                avatar_url: avatar || null
            }])
            .select();
        
        if (error) {
            console.error('Database error:', error);
            throw error;
        }
        
        // 清除緩存
        clearCache('creators');
        
        // 關閉模態視窗
        if (creatorModal) creatorModal.style.display = 'none';
        
        // 重新載入內容
        await loadCreators();
        
        alert('推薦創作者成功！');
        
    } catch (error) {
        console.error('Error submitting creator:', error);
        alert('提交失敗，請稍後再試');
    }
}

// ==================== 工具函數 ====================
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-TW', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

function generateSlug(title) {
    return title
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .substring(0, 50);
}

function getTimeAgo(dateString) {
    const now = new Date();
    const past = new Date(dateString);
    const diffMs = now - past;
    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);
    const diffMonths = Math.floor(diffDays / 30);
    const diffYears = Math.floor(diffDays / 365);
    
    if (diffSeconds < 60) {
        return '剛剛';
    } else if (diffMinutes < 60) {
        return `${diffMinutes} 分鐘前`;
    } else if (diffHours < 24) {
        return `${diffHours} 小時前`;
    } else if (diffDays < 30) {
        return `${diffDays} 天前`;
    } else if (diffMonths < 12) {
        return `${diffMonths} 個月前`;
    } else {
        return `${diffYears} 年前`;
    }
}

// ==================== 圖片上傳功能 ====================
function initImageUpload() {
    const imageUploadArea = document.getElementById('imageUploadArea');
    const imageInput = document.getElementById('imageInput');
    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    
    if (!imageUploadArea || !imageInput || !imagePreviewContainer) return;
    
    // 初始化圖片緩存
    window.uploadedImages = [];
    
    // 點擊上傳區域
    imageUploadArea.addEventListener('click', () => {
        imageInput.click();
    });
    
    // 文件選擇
    imageInput.addEventListener('change', handleImageSelect);
    
    // 拖曳上傳
    imageUploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        imageUploadArea.classList.add('drag-over');
    });
    
    imageUploadArea.addEventListener('dragleave', () => {
        imageUploadArea.classList.remove('drag-over');
    });
    
    imageUploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        imageUploadArea.classList.remove('drag-over');
        const files = e.dataTransfer.files;
        handleImageFiles(files);
    });
}

async function handleImageSelect(e) {
    const files = e.target.files;
    await handleImageFiles(files);
}

async function handleImageFiles(files) {
    const maxImages = 5;
    const currentCount = window.uploadedImages.length;
    
    if (currentCount >= maxImages) {
        alert(`最多只能上傳 ${maxImages} 张圖片`);
        return;
    }
    
    const remainingSlots = maxImages - currentCount;
    const filesToProcess = Array.from(files).slice(0, remainingSlots);
    
    for (const file of filesToProcess) {
        if (!file.type.startsWith('image/')) {
            alert(`${file.name} 不是圖片文件`);
            continue;
        }
        
        try {
            // 使用 image-utils.js 中的壓縮功能
            const compressed = await window.compressImageToWebP(file, 200);
            
            // 提取 data 属性（compressImageToWebP 返回一个对象）
            const dataUrl = compressed.data;
            
            // 添加到緩存
            window.uploadedImages.push(dataUrl);
            
            // 顯示預覽
            displayImagePreview(dataUrl, window.uploadedImages.length - 1);
        } catch (error) {
            console.error('Error processing image:', error);
            alert(`處理圖片 ${file.name} 失敗`);
        }
    }
}

function displayImagePreview(dataUrl, index) {
    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    if (!imagePreviewContainer) return;
    
    const previewItem = document.createElement('div');
    previewItem.className = 'image-preview-item';
    previewItem.innerHTML = `
        <img src="${dataUrl}" alt="預覽">
        <button class="remove-image" onclick="removeImage(${index})">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    imagePreviewContainer.appendChild(previewItem);
}

function removeImage(index) {
    window.uploadedImages.splice(index, 1);
    
    // 重新渲染預覽
    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    if (!imagePreviewContainer) return;
    
    imagePreviewContainer.innerHTML = '';
    window.uploadedImages.forEach((dataUrl, idx) => {
        displayImagePreview(dataUrl, idx);
    });
}

// ==================== Markdown 編輯工具 ====================
function insertMarkdown(type) {
    const textarea = document.getElementById('postContent');
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    const beforeText = textarea.value.substring(0, start);
    const afterText = textarea.value.substring(end);
    
    let insertText = '';
    let cursorOffset = 0;
    
    switch(type) {
        case 'h1':
            insertText = `# ${selectedText || '標題 1'}`;
            cursorOffset = selectedText ? 0 : -5;
            break;
        case 'h2':
            insertText = `## ${selectedText || '標題 2'}`;
            cursorOffset = selectedText ? 0 : -5;
            break;
        case 'h3':
            insertText = `### ${selectedText || '標題 3'}`;
            cursorOffset = selectedText ? 0 : -5;
            break;
        case 'bold':
            insertText = `**${selectedText || '粗體文字'}**`;
            cursorOffset = selectedText ? 0 : -6;
            break;
        case 'italic':
            insertText = `*${selectedText || '斜體文字'}*`;
            cursorOffset = selectedText ? 0 : -5;
            break;
        case 'list':
            insertText = `- ${selectedText || '列表項目'}`;
            cursorOffset = selectedText ? 0 : -5;
            break;
        case 'link':
            insertText = `[${selectedText || '連結文字'}](https://...)`;
            cursorOffset = selectedText ? -14 : -19;
            break;
        case 'code':
            insertText = `\`${selectedText || '代碼'}\``;
            cursorOffset = selectedText ? 0 : -4;
            break;
    }
    
    textarea.value = beforeText + insertText + afterText;
    const newCursorPos = start + insertText.length + cursorOffset;
    textarea.setSelectionRange(newCursorPos, newCursorPos);
    textarea.focus();
}

function previewMarkdown() {
    const content = document.getElementById('postContent').value;
    const formModal = document.getElementById('formModal');
    
    if (!content) {
        alert('請先輸入內容');
        return;
    }
    
    // 創建預覽模態視窗
    const previewModal = document.createElement('div');
    previewModal.className = 'modal';
    previewModal.style.display = 'block';
    previewModal.innerHTML = `
        <div class="modal-content" style="max-width: 800px;">
            <span class="close" onclick="this.parentElement.parentElement.remove()">&times;</span>
            <h2><i class="fas fa-eye"></i> Markdown 預覽</h2>
            <div style="padding: 1.5rem; background: #f9f9f9; border-radius: 8px; margin: 1rem 0; max-height: 60vh; overflow-y: auto;">
                <div class="markdown-content">${marked.parse(content)}</div>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-primary" onclick="confirmPublish()">
                    <i class="fas fa-check"></i> 確認發布
                </button>
                <button type="button" class="btn btn-secondary" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-edit"></i> 返回編輯
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(previewModal);
    
    // 點擊外部關閉
    previewModal.addEventListener('click', (e) => {
        if (e.target === previewModal) {
            previewModal.remove();
        }
    });
}

function confirmPublish() {
    // 關閉預覽模態視窗
    const previewModals = document.querySelectorAll('.modal');
    previewModals.forEach(modal => {
        if (modal.querySelector('.markdown-content')) {
            modal.remove();
        }
    });
    
    // 提交表單
    const contentForm = document.getElementById('contentForm');
    if (contentForm) {
        contentForm.dispatchEvent(new Event('submit'));
    }
}

// ====================檢舉功能 ====================
function openReportModal(type, id, title) {
    const key = `${type}_${id}`;
    
    if (userReports.has(key)) {
        alert('您已經檢舉過此內容');
        return;
    }
    
    currentReportTarget = { type, id, title };
    document.getElementById('reportReason').value = '';
    reportModal.style.display = 'block';
}

async function handleReportSubmit(e) {
    e.preventDefault();
    
    if (!currentReportTarget) return;
    
    const canProceed = await checkRateLimit('report');
    if (!canProceed) {
        alert('檢舉操作過於頻繁，請稍後再試');
        return;
    }
    
    const reason = document.getElementById('reportReason').value;
    const { type, id, title } = currentReportTarget;
    const key = `${type}_${id}`;
    
    try {
        // 如果是任務簡評，使用專用函數處理
        if (type === 'task') {
            await handleTaskReportSubmit(id, reason);
            reportModal.style.display = 'none';
            return;
        }
        
        // 新增檢舉記錄
        await supabase
            .from('reports')
            .insert([{
                [type === 'post' ? 'post_id' : 'community_content_id']: id,
                user_ip: userIP,
                reason: reason,
                status: 'pending'
            }]);
        
        // 更新檢舉計數
        const table = type === 'post' ? 'posts' : 'community_content';
        const { data } = await supabase
            .from(table)
            .select('report_count')
            .eq('id', id)
            .single();
        
        const newCount = (data.report_count || 0) + 1;
        
        await supabase
            .from(table)
            .update({ 
                report_count: newCount,
                is_hidden: newCount >= 3
            })
            .eq('id', id);
        
        userReports.add(key);
        saveUserReports();
        
        // 如果有填寫原因，發送郵件通知
        if (reason && GAS_URL) {
            try {
                await fetch(GAS_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        type: 'report',
                        contentType: type,
                        contentId: id,
                        contentTitle: title,
                        reportReason: reason,
                        reportCount: newCount,
                        userIp: userIP
                    })
                });
            } catch (error) {
                console.error('Error sending email:', error);
            }
        }
        
        reportModal.style.display = 'none';
        alert('檢舉已提交，感謝您的回報');
        await loadAllContent();
        
    } catch (error) {
        console.error('Error submitting report:', error);
        alert('檢舉提交失敗，請稍後再試');
    }
}

// ====================聯絡管理員 ====================
async function handleContactSubmit(e) {
    e.preventDefault();
    
    const canProceed = await checkRateLimit('contact');
    if (!canProceed) {
        alert('操作過於頻繁，請稍後再試');
        return;
    }
    
    const email = document.getElementById('contactEmail').value;
    const message = document.getElementById('contactMessage').value;
    
    try {
        await supabase
            .from('contact_messages')
            .insert([{
                email: email,
                message: message,
                status: 'unread'
            }]);
        
        if (GAS_URL) {
            try {
                await fetch(GAS_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        type: 'contact',
                        email: email,
                        message: message
                    })
                });
            } catch (error) {
                console.error('Error sending email:', error);
            }
        }
        
        contactModal.style.display = 'none';
        document.getElementById('contactForm').reset();
        alert('訊息已送出，我們會盡快回覆您！');
        
    } catch (error) {
        console.error('Error sending contact message:', error);
        alert('送出失敗，請稍後再試');
    }
}

// ==================== 頁面離開時立即同步所有待處理的點讚 ====================
window.addEventListener('beforeunload', async (e) => {
    const allSyncPromises = [];
    
    // 同步任務簡評的點讚
    if (pendingLikes.size > 0) {
        // 清除所有計時器
        likeDebounceTimers.forEach((timerId) => {
            clearTimeout(timerId);
        });
        
        // 立即同步所有待處理的點讚
        pendingLikes.forEach((_, taskId) => {
            allSyncPromises.push(syncLikeToDatabase(taskId));
        });
    }
    
    // 同步文章和社群創作的點讚
    if (pendingContentLikes.size > 0) {
        // 清除所有計時器
        contentLikeDebounceTimers.forEach((timerId) => {
            clearTimeout(timerId);
        });
        
        // 立即同步所有待處理的點讚
        pendingContentLikes.forEach((_, key) => {
            allSyncPromises.push(syncContentLikeToDatabase(key));
        });
    }
    
    // 等待所有同步完成
    if (allSyncPromises.length > 0) {
        await Promise.all(allSyncPromises);
    }
});

// ==================== 頁面可見性變化時同步 ====================
document.addEventListener('visibilitychange', async () => {
    if (document.hidden) {
        const allSyncPromises = [];
        
        // 同步任務簡評的點讚
        if (pendingLikes.size > 0) {
            pendingLikes.forEach((_, taskId) => {
                // 清除計時器
                if (likeDebounceTimers.has(taskId)) {
                    clearTimeout(likeDebounceTimers.get(taskId));
                }
                allSyncPromises.push(syncLikeToDatabase(taskId));
            });
        }
        
        // 同步文章和社群創作的點讚
        if (pendingContentLikes.size > 0) {
            pendingContentLikes.forEach((_, key) => {
                // 清除計時器
                if (contentLikeDebounceTimers.has(key)) {
                    clearTimeout(contentLikeDebounceTimers.get(key));
                }
                allSyncPromises.push(syncContentLikeToDatabase(key));
            });
        }
        
        // 等待所有同步完成
        if (allSyncPromises.length > 0) {
            await Promise.all(allSyncPromises);
        }
    }
});
