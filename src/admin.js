// Supabase 配置
// ⚠️ 所有敏感配置已移除，將從 GAS 獲取
// Supabase 客戶端（將在初始化後創建）
let supabase = null;

// GAS_URL 從 config.js 中的 GAS_CONFIG 獲取

// 全域變數
let sessionToken = null;
let uploadedImages = [];
let currentEditId = null;
let currentEditType = null;

// 存儲所有數據供前端篩選
let allPosts = [];
let allCommunity = [];
let allCreators = [];
let allReports = [];
let allContacts = [];

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', async () => {
    // 禁用密碼輸入框
    const passwordInput = document.getElementById('adminPassword');
    if (passwordInput) {
        passwordInput.disabled = true;
        passwordInput.placeholder = '正在初始化，請稍候...';
    }
    
    try {
        console.log('🚀 開始初始化...');
        
        // 1. 初始化 Supabase（必須先完成）
        await initializeApp();
        console.log('✅ Supabase 初始化完成');
        
        // 2. 初始化導航
        initNavigation();
        
        // 3. 初始化表單和面板
        initLoginForm();
        initAdminPanel();
        
        // 4. 檢查登入狀態（最後執行）
        checkSession();
        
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
        
        // 啟用密碼輸入框
        if (passwordInput) {
            passwordInput.disabled = false;
            passwordInput.placeholder = '請輸入管理員密碼';
            passwordInput.focus();
        }
        
    } catch (error) {
        console.error('❌ 初始化失敗:', error);
        
        // 移除 Loading 覆蓋層
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.remove();
        }
        
        // 啟用密碼輸入框
        if (passwordInput) {
            passwordInput.disabled = false;
            passwordInput.placeholder = '請輸入管理員密碼';
        }
        
        alert('初始化失敗，請檢查 GAS URL 是否正確設置。');
        // 顯示登入頁面
        showLoginPage();
    }
});

// ==================== 導航功能 ====================
function initNavigation() {
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.querySelector('.nav-menu');
    
    // 手機選單切換
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
        });
    }
}

// 初始化應用
async function initializeApp() {
    if (!GAS_CONFIG.url) {
        throw new Error('GAS URL 未設置');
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

// ==================== 檢查登入狀態 ====================
function checkSession() {
    sessionToken = localStorage.getItem('adminSessionToken');
    const expiresAt = localStorage.getItem('adminSessionExpires');
    
    if (sessionToken && expiresAt) {
        const now = new Date().getTime();
        if (now < parseInt(expiresAt)) {
            showAdminPanel();
            return;
        }
    }
    
    showLoginPage();
}

function showLoginPage() {
    const loginPage = document.getElementById('loginPage');
    const adminPage = document.getElementById('adminPage');
    
    // 淡出後台頁面
    adminPage.style.opacity = '0';
    setTimeout(() => {
        adminPage.style.display = 'none';
        loginPage.style.display = 'flex';
        loginPage.style.opacity = '0';
        
        // 淡入登入頁面
        setTimeout(() => {
            loginPage.style.opacity = '1';
        }, 50);
    }, 300);
}

function showAdminPanel() {
    const loginPage = document.getElementById('loginPage');
    const adminPage = document.getElementById('adminPage');
    
    // 淡出登入頁面
    loginPage.style.opacity = '0';
    
    setTimeout(() => {
        loginPage.style.display = 'none';
        adminPage.style.display = 'block';
        adminPage.style.opacity = '0';
        
        // 淡入後台頁面
        setTimeout(() => {
            adminPage.style.opacity = '1';
        }, 50);
        
        // 確保 supabase 已初始化
        if (supabase) {
            loadAllData();
        } else {
            console.error('❌ Supabase 尚未初始化，等待初始化完成...');
            // 等待初始化完成
            const checkInterval = setInterval(() => {
                if (supabase) {
                    clearInterval(checkInterval);
                    console.log('✅ Supabase 已就緒，開始載入數據');
                    loadAllData();
                }
            }, 100);
        }
    }, 300);
}

// ==================== 登入表單 ====================
function initLoginForm() {
    document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const password = document.getElementById('adminPassword').value;
        const submitBtn = e.target.querySelector('button[type="submit"]');
        
        // 禁用按鈕，顯示加載動畫
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 驗證中...';
        
        try {
            // 通過 GAS 驗證密碼
            const result = await verifyAdminPassword(password);
            
            if (result.locked) {
                // 登入已被鎖定
                alert('⚠️ ' + result.message);
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> 登入';
                return;
            }
            
            if (result.valid) {
                // 顯示成功狀態
                submitBtn.innerHTML = '<i class="fas fa-check"></i> 驗證成功！';
                
                // 等待 500ms 再跳轉
                await new Promise(resolve => setTimeout(resolve, 500));
                
                // 生成 session token
                sessionToken = generateToken();
                const expiresAt = new Date().getTime() + (24 * 60 * 60 * 1000); // 24小時
                
                localStorage.setItem('adminSessionToken', sessionToken);
                localStorage.setItem('adminSessionExpires', expiresAt.toString());
                
                showAdminPanel();
            } else {
                // 密碼錯誤，顯示剩餘嘗試次數
                alert(result.message || '密碼錯誤！');
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> 登入';
            }
        } catch (error) {
            console.error('驗證失敗:', error);
            alert('驗證失敗，請檢查網絡連接。');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> 登入';
        }
    });
}

// 通過 GAS 驗證管理員密碼
async function verifyAdminPassword(password) {
    if (!GAS_CONFIG.url) {
        throw new Error('GAS URL 未設置');
    }
    
    try {
        const response = await fetch(GAS_CONFIG.url + '?action=verifyAdmin&password=' + encodeURIComponent(password));
        const result = await response.json();
        
        // 返回完整結果對象
        return {
            valid: result.valid || false,
            locked: result.locked || false,
            message: result.message || '',
            attempts: result.attempts || 0,
            remainingAttempts: result.remainingAttempts || 0,
            remainingMinutes: result.remainingMinutes || 0
        };
    } catch (error) {
        console.error('密碼驗證失敗:', error);
        throw error;
    }
}

// ==================== 初始化管理面板 ====================
function initAdminPanel() {
    // 標籤切換
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            const tabName = e.target.dataset.tab;
            switchTab(tabName);
        });
    });

    // 登出按鈕
    document.getElementById('logoutBtn').addEventListener('click', logout);

    // 編輯模態視窗
    document.querySelector('#editModal .close').addEventListener('click', () => {
        document.getElementById('editModal').style.display = 'none';
    });
    
    document.getElementById('cancelEditBtn').addEventListener('click', () => {
        document.getElementById('editModal').style.display = 'none';
    });

    document.getElementById('editForm').addEventListener('submit', handleEditSubmit);

    // 圖片上傳
    initImageUpload();
}

// ==================== 標籤切換 ====================
function switchTab(tabName) {
    // 更新標籤樣式
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // 顯示對應內容
    document.querySelectorAll('.admin-tab-content').forEach(content => {
        content.style.display = 'none';
    });
    document.getElementById(`${tabName}Tab`).style.display = 'block';
}

// ==================== 載入所有數據 ====================
async function loadAllData() {
    await loadPosts();
    await loadCommunity();
    await loadCreators();
    await loadReports();
    await loadContacts();
    await loadTaskTimeConfig();
    await loadFrontendTextConfig();
}

// ==================== 載入文章 ====================
async function loadPosts(applyFilter = false) {
    try {
        // 如果是第一次載入，從數據庫抽取所有數據
        if (!applyFilter || allPosts.length === 0) {
            const { data, error } = await supabase
                .from('posts')
                .select('*')
                .order('created_at', { ascending: false });
            
            if (error) throw error;
            allPosts = data || [];
        }
        
        // 獲取篩選和排序參數
        const categoryFilter = document.getElementById('postCategoryFilter')?.value || 'all';
        const sortBy = document.getElementById('postSortBy')?.value || 'created_at';
        
        // 前端篩選
        let filteredData = allPosts;
        if (categoryFilter !== 'all') {
            filteredData = allPosts.filter(post => post.category === categoryFilter);
        }
        
        // 前端排序
        filteredData = [...filteredData];
        if (sortBy === 'created_at_asc') {
            filteredData.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        } else if (sortBy === 'likes_count') {
            filteredData.sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
        } else if (sortBy === 'report_count') {
            filteredData.sort((a, b) => (b.report_count || 0) - (a.report_count || 0));
        } else {
            filteredData.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        }
        
        const data = filteredData;
        const tbody = document.getElementById('postsTableBody');
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">暫無文章</td></tr>';
            return;
        }

        tbody.innerHTML = data.map(post => `
            <tr>
                <td data-label="標題">${post.title}</td>
                <td data-label="作者">${post.is_anonymous ? '匿名' : (post.author_name || '未知')}</td>
                <td data-label="分類"><span class="content-card-category">${post.category}</span></td>
                <td data-label="點讚數">${post.likes_count || 0}</td>
                <td data-label="檢舉數">${post.report_count || 0}</td>
                <td data-label="狀態">${getStatusBadge(post)}</td>
                <td data-label="建立時間">${formatDate(post.created_at)}</td>
                <td data-label="操作" class="admin-actions">
                    <button class="btn-edit" onclick="editPost('${post.id}')">
                        <i class="fas fa-edit"></i> 編輯
                    </button>
                    <button class="btn-delete" onclick="deletePost('${post.id}')">
                        <i class="fas fa-trash"></i> 刪除
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading posts:', error);
    }
}

// ==================== 載入社群創作 ====================
async function loadCommunity(applyFilter = false) {
    try {
        // 如果是第一次載入，從數據庫抽取所有數據
        if (!applyFilter || allCommunity.length === 0) {
            const { data, error } = await supabase
                .from('community_content')
                .select('*')
                .order('created_at', { ascending: false });
            
            if (error) throw error;
            allCommunity = data || [];
        }
        
        // 獲取篩選參數
        const typeFilter = document.getElementById('communityTypeFilter')?.value || 'all';
        
        // 前端篩選
        let filteredData = allCommunity;
        if (typeFilter !== 'all') {
            filteredData = allCommunity.filter(item => 
                (item.content_type === typeFilter) || (item.category === typeFilter)
            );
        }
        
        const data = filteredData;
        const tbody = document.getElementById('communityTableBody');
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">暫無創作</td></tr>';
            return;
        }

        tbody.innerHTML = data.map(item => `
            <tr>
                <td data-label="標題">${item.title}</td>
                <td data-label="作者">${item.is_anonymous ? '匿名' : (item.author_name || '未知')}</td>
                <td data-label="類型"><span class="content-card-category">${item.category || item.content_type}</span></td>
                <td data-label="點讚數">${item.likes_count || 0}</td>
                <td data-label="檢舉數">${item.report_count || 0}</td>
                <td data-label="狀態"><span class="status-badge ${item.status || 'approved'}">${item.status || 'approved'}</span></td>
                <td data-label="建立時間">${formatDate(item.created_at)}</td>
                <td data-label="操作" class="admin-actions">
                    <button class="btn-edit" onclick="editCommunity('${item.id}')">
                        <i class="fas fa-edit"></i> 編輯
                    </button>
                    <button class="btn-delete" onclick="deleteCommunity('${item.id}')">
                        <i class="fas fa-trash"></i> 刪除
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading community:', error);
    }
}

// ==================== 載入創作者 ====================
async function loadCreators(applyFilter = false) {
    try {
        // 如果是第一次載入，從數據庫抽取所有數據
        if (!applyFilter || allCreators.length === 0) {
            const { data, error } = await supabase
                .from('creators')
                .select('*')
                .order('id', { ascending: true });
            
            if (error) throw error;
            allCreators = data || [];
        }
        
        // 獲取篩選參數
        const typeFilter = document.getElementById('creatorTypeFilter')?.value || 'all';
        
        // 前端篩選
        let filteredData = allCreators;
        if (typeFilter !== 'all') {
            filteredData = allCreators.filter(creator => creator.creator_type === typeFilter);
        }
        
        const data = filteredData;
        const tbody = document.getElementById('creatorsTableBody');
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">暫無創作者</td></tr>';
            return;
        }

        tbody.innerHTML = data.map(creator => `
            <tr>
                <td>${creator.name}</td>
                <td><span class="creator-type">${creator.creator_type}</span></td>
                <td>${creator.description || '無描述'}</td>
                <td class="admin-actions">
                    <button class="btn-edit" onclick="editCreator(${creator.id})">
                        <i class="fas fa-edit"></i> 編輯
                    </button>
                    <button class="btn-delete" onclick="deleteCreator(${creator.id})">
                        <i class="fas fa-trash"></i> 刪除
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading creators:', error);
    }
}

// ==================== 編輯文章 ====================
async function editPost(postId) {
    try {
        const { data, error } = await supabase
            .from('posts')
            .select('*')
            .eq('id', postId)
            .single();

        if (error) throw error;

        currentEditId = postId;
        currentEditType = 'post';

        document.getElementById('editModalTitle').textContent = '編輯文章';
        document.getElementById('editId').value = postId;
        document.getElementById('editType').value = 'post';
        document.getElementById('editTitle').value = data.title;
        document.getElementById('editContent').value = data.content;
        document.getElementById('editCoverImage').value = data.cover_image_url || '';
        document.getElementById('editIsPublished').checked = data.is_published;

        // 設定分類選項
        const categories = ['復刻先祖', '新季節', '官方公告', '體驗服', '新手專區', '地圖指南', '進階技巧'];
        document.getElementById('editCategory').innerHTML = categories.map(cat => 
            `<option value="${cat}" ${cat === data.category ? 'selected' : ''}>${cat}</option>`
        ).join('');

        // 設定時間
        if (data.display_start_time) {
            document.getElementById('editStartTime').value = formatDateTimeLocal(data.display_start_time);
        }
        if (data.display_end_time) {
            document.getElementById('editEndTime').value = formatDateTimeLocal(data.display_end_time);
        }

        // 載入圖片
        await loadImages(postId, 'post');

        document.getElementById('editModal').style.display = 'block';
    } catch (error) {
        console.error('Error loading post:', error);
        alert('載入文章失敗');
    }
}

// ==================== 編輯社群創作 ====================
async function editCommunity(contentId) {
    try {
        const { data, error } = await supabase
            .from('community_content')
            .select('*')
            .eq('id', contentId)
            .single();

        if (error) throw error;

        currentEditId = contentId;
        currentEditType = 'community';

        document.getElementById('editModalTitle').textContent = '編輯社群創作';
        document.getElementById('editId').value = contentId;
        document.getElementById('editType').value = 'community';
        document.getElementById('editTitle').value = data.title;
        document.getElementById('editContent').value = data.description || '';
        document.getElementById('editCoverImage').value = data.file_url || '';

        // 設定分類選項
        const types = ['樂譜', '繪畫', '文章'];
        document.getElementById('editCategory').innerHTML = types.map(type => 
            `<option value="${type}" ${type === data.content_type ? 'selected' : ''}>${type}</option>`
        ).join('');

        // 載入圖片
        await loadImages(contentId, 'community');

        document.getElementById('editModal').style.display = 'block';
    } catch (error) {
        console.error('Error loading community content:', error);
        alert('載入創作失敗');
    }
}

// ==================== 編輯創作者 ====================
async function editCreator(creatorId) {
    try {
        const { data, error } = await supabase
            .from('creators')
            .select('*')
            .eq('id', creatorId)
            .single();

        if (error) throw error;

        currentEditId = creatorId;
        currentEditType = 'creator';

        document.getElementById('editModalTitle').textContent = '編輯創作者';
        document.getElementById('editId').value = creatorId;
        document.getElementById('editType').value = 'creator';
        document.getElementById('editTitle').value = data.name;
        document.getElementById('editContent').value = data.description || '';
        document.getElementById('editCoverImage').value = data.channel_url || '';

        // 設定類型選項
        const types = ['YouTuber', '繪師'];
        document.getElementById('editCategory').innerHTML = types.map(type => 
            `<option value="${type}" ${type === data.creator_type ? 'selected' : ''}>${type}</option>`
        ).join('');

        document.getElementById('editModal').style.display = 'block';
    } catch (error) {
        console.error('Error loading creator:', error);
        alert('載入創作者失敗');
    }
}

// ==================== 處理編輯提交 ====================
async function handleEditSubmit(e) {
    e.preventDefault();

    const id = document.getElementById('editId').value;
    const type = document.getElementById('editType').value;
    const title = document.getElementById('editTitle').value;
    const category = document.getElementById('editCategory').value;
    const content = document.getElementById('editContent').value;
    const coverImage = document.getElementById('editCoverImage').value;
    const isPublished = document.getElementById('editIsPublished').checked;
    const startTime = document.getElementById('editStartTime').value;
    const endTime = document.getElementById('editEndTime').value;

    try {
        if (type === 'post') {
            const { error } = await supabase
                .from('posts')
                .update({
                    title: title,
                    category: category,
                    content: content,
                    cover_image_url: coverImage,
                    is_published: isPublished,
                    display_start_time: startTime || null,
                    display_end_time: endTime || null,
                    updated_at: new Date().toISOString()
                })
                .eq('id', id);

            if (error) throw error;

            // 保存圖片
            await saveImages(id, 'post');
            await loadPosts();
        } else if (type === 'community') {
            const { error } = await supabase
                .from('community_content')
                .update({
                    title: title,
                    content_type: category,
                    description: content,
                    file_url: coverImage,
                    updated_at: new Date().toISOString()
                })
                .eq('id', id);

            if (error) throw error;

            // 保存圖片
            await saveImages(id, 'community');
            await loadCommunity();
        } else if (type === 'creator') {
            const { error } = await supabase
                .from('creators')
                .update({
                    name: title,
                    creator_type: category,
                    description: content,
                    channel_url: coverImage
                })
                .eq('id', id);

            if (error) throw error;
            await loadCreators();
        }

        document.getElementById('editModal').style.display = 'none';
        alert('保存成功！');
    } catch (error) {
        console.error('Error saving:', error);
        alert('保存失敗：' + error.message);
    }
}

// ==================== 圖片上傳初始化 ====================
function initImageUpload() {
    const uploadArea = document.getElementById('imageUploadArea');
    const imageInput = document.getElementById('imageInput');

    uploadArea.addEventListener('click', () => {
        imageInput.click();
    });

    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });

    uploadArea.addEventListener('drop', async (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        const files = e.dataTransfer.files;
        await handleImageFiles(files);
    });

    imageInput.addEventListener('change', async (e) => {
        await handleImageFiles(e.target.files);
    });
}

// ==================== 處理圖片文件 ====================
async function handleImageFiles(files) {
    for (let file of files) {
        if (!file.type.startsWith('image/')) {
            alert(`${file.name} 不是圖片文件`);
            continue;
        }

        if (file.size > 2 * 1024 * 1024) {
            alert(`${file.name} 大小超過 2MB 限制`);
            continue;
        }

        try {
            const compressedImage = await compressImage(file);
            uploadedImages.push(compressedImage);
            displayImagePreview(compressedImage);
        } catch (error) {
            console.error('Error processing image:', error);
            alert(`處理 ${file.name} 失敗`);
        }
    }
}

// ==================== 壓縮圖片 ====================
function compressImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                const maxSize = 1200;

                if (width > height && width > maxSize) {
                    height = (height * maxSize) / width;
                    width = maxSize;
                } else if (height > maxSize) {
                    width = (width * maxSize) / height;
                    height = maxSize;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob((blob) => {
                    const reader2 = new FileReader();
                    reader2.onloadend = () => {
                        resolve({
                            data: reader2.result,
                            mimeType: file.type,
                            size: blob.size
                        });
                    };
                    reader2.readAsDataURL(blob);
                }, file.type, 0.85);
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// ==================== 顯示圖片預覽 ====================
function displayImagePreview(image) {
    const container = document.getElementById('imagePreviewContainer');
    const div = document.createElement('div');
    div.className = 'image-preview-item';
    div.innerHTML = `
        <img src="${image.data}" alt="Preview">
        <button class="remove-image" onclick="removeImagePreview(this, '${image.data}')">
            <i class="fas fa-times"></i>
        </button>
    `;
    container.appendChild(div);
}

// ==================== 移除圖片預覽 ====================
function removeImagePreview(btn, imageData) {
    uploadedImages = uploadedImages.filter(img => img.data !== imageData);
    btn.parentElement.remove();
}

// ==================== 保存圖片到資料庫 ====================
async function saveImages(contentId, contentType) {
    if (uploadedImages.length === 0) return;

    try {
        const imageRecords = uploadedImages.map((img, index) => ({
            post_id: contentType === 'post' ? contentId : null,
            community_content_id: contentType === 'community' ? contentId : null,
            image_data: img.data,
            image_order: index,
            file_size: img.size,
            mime_type: img.mimeType
        }));

        const { error } = await supabase
            .from('images')
            .insert(imageRecords);

        if (error) throw error;

        uploadedImages = [];
        document.getElementById('imagePreviewContainer').innerHTML = '';
    } catch (error) {
        console.error('Error saving images:', error);
        throw error;
    }
}

// ==================== 載入圖片 ====================
async function loadImages(contentId, contentType) {
    try {
        const column = contentType === 'post' ? 'post_id' : 'community_content_id';
        const { data, error } = await supabase
            .from('images')
            .select('*')
            .eq(column, contentId)
            .order('image_order');

        if (error) throw error;

        const container = document.getElementById('imagePreviewContainer');
        container.innerHTML = '';

        if (data && data.length > 0) {
            data.forEach(img => {
                displayImagePreview({
                    data: img.image_data,
                    mimeType: img.mime_type,
                    size: img.file_size
                });
            });
        }
    } catch (error) {
        console.error('Error loading images:', error);
    }
}

// ==================== Markdown 工具 ====================
function insertMarkdown(type) {
    const textarea = document.getElementById('editContent');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    let replacement = '';

    switch (type) {
        case 'bold':
            replacement = `**${selectedText || '粗體文字'}**`;
            break;
        case 'italic':
            replacement = `*${selectedText || '斜體文字'}*`;
            break;
        case 'heading':
            replacement = `### ${selectedText || '標題'}`;
            break;
        case 'link':
            replacement = `[${selectedText || '連結文字'}](網址)`;
            break;
        case 'list':
            replacement = `- ${selectedText || '列表項目'}`;
            break;
        case 'code':
            replacement = `\`${selectedText || '代碼'}\``;
            break;
    }

    textarea.value = textarea.value.substring(0, start) + replacement + textarea.value.substring(end);
    textarea.focus();
}

// ==================== 刪除功能 ====================
async function deletePost(postId) {
    if (!confirm('確定要刪除這篇文章嗎？')) return;

    try {
        const { error } = await supabase
            .from('posts')
            .delete()
            .eq('id', postId);

        if (error) throw error;

        alert('刪除成功！');
        await loadPosts();
    } catch (error) {
        console.error('Error deleting post:', error);
        alert('刪除失敗：' + error.message);
    }
}

async function deleteCommunity(contentId) {
    if (!confirm('確定要刪除這個創作嗎？')) return;

    try {
        const { error } = await supabase
            .from('community_content')
            .delete()
            .eq('id', contentId);

        if (error) throw error;

        alert('刪除成功！');
        await loadCommunity();
    } catch (error) {
        console.error('Error deleting community content:', error);
        alert('刪除失敗：' + error.message);
    }
}

async function deleteCreator(creatorId) {
    if (!confirm('確定要刪除這個創作者嗎？')) return;

    try {
        const { error } = await supabase
            .from('creators')
            .delete()
            .eq('id', creatorId);

        if (error) throw error;

        alert('刪除成功！');
        await loadCreators();
    } catch (error) {
        console.error('Error deleting creator:', error);
        alert('刪除失敗：' + error.message);
    }
}

// ==================== 登出 ====================
function logout() {
    // 顯示登出中提示
    const logoutBtn = document.getElementById('logoutBtn');
    const originalText = logoutBtn.innerHTML;
    logoutBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 登出中...';
    logoutBtn.style.pointerEvents = 'none';
    
    // 模擬登出動畫
    setTimeout(() => {
        localStorage.removeItem('adminSessionToken');
        localStorage.removeItem('adminSessionExpires');
        sessionToken = null;
        
        // 恢復按鈕
        logoutBtn.innerHTML = originalText;
        logoutBtn.style.pointerEvents = 'auto';
        
        showLoginPage();
    }, 800);
}

// ==================== 工具函數 ====================
function generateToken() {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

async function getUserIP() {
    try {
        const response = await fetch('https://api.ipify.org?format=json');
        const data = await response.json();
        return data.ip;
    } catch {
        return 'unknown';
    }
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-TW', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function formatDateTimeLocal(dateString) {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function getStatusBadge(post) {
    const now = new Date();
    const start = post.display_start_time ? new Date(post.display_start_time) : null;
    const end = post.display_end_time ? new Date(post.display_end_time) : null;

    if (!post.is_published) {
        return '<span class="status-badge draft">草稿</span>';
    } else if (start && now < start) {
        return '<span class="status-badge scheduled">已排程</span>';
    } else if (end && now > end) {
        return '<span class="status-badge draft">已過期</span>';
    } else {
        return '<span class="status-badge published">已發布</span>';
    }
}

// ====================載入檢舉 ====================
async function loadReports(applyFilter = false) {
    try {
        // 如果是第一次載入，從數據庫抽取所有數據
        if (!applyFilter || allReports.length === 0) {
            const { data, error } = await supabase
                .from('reports')
                .select('*')
                .order('created_at', { ascending: false });
            
            if (error) throw error;
            allReports = data || [];
        }
        
        // 獲取篩選參數
        const statusFilter = document.getElementById('reportStatusFilter')?.value || 'all';
        
        // 前端篩選
        let filteredData = allReports;
        if (statusFilter !== 'all') {
            filteredData = allReports.filter(report => report.status === statusFilter);
        }
        
        const data = filteredData;
        const tbody = document.getElementById('reportsTableBody');
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">無檢舉記錄</td></tr>';
            return;
        }

        // 獲取關聯內容資訊
        const reportsWithContent = await Promise.all(data.map(async (report) => {
            let contentTitle = '未知';
            let contentType = '未知';
            
            if (report.post_id) {
                const { data: post } = await supabase
                    .from('posts')
                    .select('title')
                    .eq('id', report.post_id)
                    .single();
                contentTitle = post?.title || '已刪除';
                contentType = '文章';
            } else if (report.community_content_id) {
                const { data: content } = await supabase
                    .from('community_content')
                    .select('title')
                    .eq('id', report.community_content_id)
                    .single();
                contentTitle = content?.title || '已刪除';
                contentType = '社群創作';
            }
            
            return { ...report, contentTitle, contentType };
        }));

        tbody.innerHTML = reportsWithContent.map(report => `
            <tr style="${report.status === 'pending' ? 'background: #fff3cd;' : ''}">
                <td>${report.contentTitle}</td>
                <td><span class="content-card-category">${report.contentType}</span></td>
                <td>${report.reason || '無原因'}</td>
                <td>${report.user_ip}</td>
                <td><span class="status-badge ${report.status}">${report.status === 'pending' ? '待處理' : '已處理'}</span></td>
                <td>${formatDate(report.created_at)}</td>
                <td class="admin-actions">
                    ${report.status === 'pending' ? `
                        <button class="btn-edit" onclick="resolveReport('${report.id}')">
                            <i class="fas fa-check"></i> 已處理
                        </button>
                    ` : ''}
                    <button class="btn-delete" onclick="deleteReport('${report.id}')">
                        <i class="fas fa-trash"></i> 刪除
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading reports:', error);
    }
}

// ====================載入聯絡訊息 ====================
async function loadContacts(applyFilter = false) {
    try {
        // 如果是第一次載入，從數據庫抽取所有數據
        if (!applyFilter || allContacts.length === 0) {
            const { data, error } = await supabase
                .from('contact_messages')
                .select('*')
                .order('created_at', { ascending: false });
            
            if (error) throw error;
            allContacts = data || [];
        }
        
        // 獲取篩選參數
        const statusFilter = document.getElementById('contactStatusFilter')?.value || 'all';
        
        // 前端篩選
        let filteredData = allContacts;
        if (statusFilter !== 'all') {
            filteredData = allContacts.filter(contact => contact.status === statusFilter);
        }
        
        const data = filteredData;
        const tbody = document.getElementById('contactsTableBody');
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">無聯絡訊息</td></tr>';
            return;
        }

        tbody.innerHTML = data.map(contact => `
            <tr style="${contact.status === 'unread' ? 'background: #e3f2fd;' : ''}">
                <td><a href="mailto:${contact.email}">${contact.email}</a></td>
                <td style="max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                    ${contact.message}
                </td>
                <td><span class="status-badge ${contact.status}">${contact.status === 'unread' ? '未讀' : '已讀'}</span></td>
                <td>${formatDate(contact.created_at)}</td>
                <td class="admin-actions">
                    ${contact.status === 'unread' ? `
                        <button class="btn-edit" onclick="markContactAsRead('${contact.id}')">
                            <i class="fas fa-check"></i> 標記已讀
                        </button>
                    ` : ''}
                    <button class="btn-edit" onclick="viewContactDetail('${contact.id}')">
                        <i class="fas fa-eye"></i> 查看
                    </button>
                    <button class="btn-delete" onclick="deleteContact('${contact.id}')">
                        <i class="fas fa-trash"></i> 刪除
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading contacts:', error);
    }
}

// ====================處理檢舉 ====================
async function resolveReport(reportId) {
    try {
        const { error } = await supabase
            .from('reports')
            .update({ status: 'resolved' })
            .eq('id', reportId);

        if (error) throw error;

        alert('已標記為已處理！');
        await loadReports();
    } catch (error) {
        console.error('Error resolving report:', error);
        alert('處理失敗：' + error.message);
    }
}

async function deleteReport(reportId) {
    if (!confirm('確定要刪除這個檢舉嗎？')) return;

    try {
        const { error } = await supabase
            .from('reports')
            .delete()
            .eq('id', reportId);

        if (error) throw error;

        alert('刪除成功！');
        await loadReports();
    } catch (error) {
        console.error('Error deleting report:', error);
        alert('刪除失敗：' + error.message);
    }
}

// ====================處理聯絡訊息 ====================
async function markContactAsRead(contactId) {
    try {
        const { error } = await supabase
            .from('contact_messages')
            .update({ status: 'read' })
            .eq('id', contactId);

        if (error) throw error;

        alert('已標記為已讀！');
        await loadContacts();
    } catch (error) {
        console.error('Error marking as read:', error);
        alert('操作失敗：' + error.message);
    }
}

async function viewContactDetail(contactId) {
    try {
        const { data, error } = await supabase
            .from('contact_messages')
            .select('*')
            .eq('id', contactId)
            .single();

        if (error) throw error;

        alert(`聯絡訊息\n\n郵件：${data.email}\n時間：${formatDate(data.created_at)}\n\n訊息：\n${data.message}`);
    } catch (error) {
        console.error('Error viewing contact:', error);
        alert('讀取失敗：' + error.message);
    }
}

async function deleteContact(contactId) {
    if (!confirm('確定要刪除這個聯絡訊息嗎？')) return;

    try {
        const { error } = await supabase
            .from('contact_messages')
            .delete()
            .eq('id', contactId);

        if (error) throw error;

        alert('刪除成功！');
        await loadContacts();
    } catch (error) {
        console.error('Error deleting contact:', error);
        alert('刪除失敗：' + error.message);
    }
}

// ====================系統設定 ====================
// 載入每日任務時間配置
async function loadTaskTimeConfig() {
    try {
        const { data, error } = await supabase
            .from('daily_config')
            .select('*')
            .in('config_key', ['task_reset_hour', 'task_reset_minute']);
        
        if (error) throw error;
        
        let hour = 15;
        let minute = 0;
        
        if (data && data.length > 0) {
            data.forEach(config => {
                if (config.config_key === 'task_reset_hour') {
                    hour = parseInt(config.config_value);
                }
                if (config.config_key === 'task_reset_minute') {
                    minute = parseInt(config.config_value);
                }
            });
        }
        
        const hourSelect = document.getElementById('taskResetHour');
        const minuteSelect = document.getElementById('taskResetMinute');
        
        if (hourSelect) hourSelect.value = hour.toString();
        if (minuteSelect) minuteSelect.value = minute.toString();
        
        updateResetTimeDisplay(hour, minute);
    } catch (error) {
        console.error('Error loading task time config:', error);
    }
}

// 儲存每日任務時間配置
async function saveTaskTimeConfig() {
    try {
        const hour = document.getElementById('taskResetHour').value;
        const minute = document.getElementById('taskResetMinute').value;
        
        if (!hour || !minute) {
            alert('請選擇時間！');
            return;
        }
        
        const hourNum = parseInt(hour);
        const minuteNum = parseInt(minute);
        
        if (hourNum < 0 || hourNum > 23 || minuteNum < 0 || minuteNum > 59) {
            alert('時間格式不正確！');
            return;
        }
        
        const { error: error1 } = await supabase
            .from('daily_config')
            .upsert({
                config_key: 'task_reset_hour',
                config_value: hour,
                description: '每日任務重置時間（小時，0-23）',
                updated_at: new Date().toISOString()
            }, { onConflict: 'config_key' });
        
        if (error1) throw error1;
        
        const { error: error2 } = await supabase
            .from('daily_config')
            .upsert({
                config_key: 'task_reset_minute',
                config_value: minute,
                description: '每日任務重置分鐘（0-59）',
                updated_at: new Date().toISOString()
            }, { onConflict: 'config_key' });
        
        if (error2) throw error2;
        
        updateResetTimeDisplay(hourNum, minuteNum);
        alert('設定儲存成功！');
    } catch (error) {
        console.error('Error saving task time config:', error);
        alert('儲存失敗：' + error.message);
    }
}

// 更新時間顯示
function updateResetTimeDisplay(hour, minute) {
    const displayElement = document.getElementById('currentResetTime');
    if (!displayElement) return;
    
    const period = hour >= 12 ? '下午' : '上午';
    const displayHour = hour > 12 ? hour - 12 : (hour === 0 ? 12 : hour);
    const displayMinute = minute.toString().padStart(2, '0');
    
    displayElement.textContent = `${period}${displayHour}點${displayMinute}分`;
}

// 載入季節蠟燭和大蠟燭堆文字配置
async function loadCandleTextConfig() {
    try {
        const { data, error } = await supabase
            .from('daily_config')
            .select('*')
            .in('config_key', ['seasonal_candle_text', 'big_candle_text']);
        
        if (error) throw error;
        
        let seasonalText = '載入中...';
        let bigCandleText = '每日隨機刷新';
        
        if (data && data.length > 0) {
            data.forEach(config => {
                if (config.config_key === 'seasonal_candle_text') {
                    seasonalText = config.config_value;
                }
                if (config.config_key === 'big_candle_text') {
                    bigCandleText = config.config_value;
                }
            });
        }
        
        const seasonalInput = document.getElementById('seasonalCandleText');
        const bigCandleInput = document.getElementById('bigCandleText');
        const seasonalPreview = document.getElementById('seasonalCandlePreview');
        const bigCandlePreview = document.getElementById('bigCandlePreview');
        
        if (seasonalInput) {
            seasonalInput.value = seasonalText;
            // 監聽輸入變化以更新預覽
            seasonalInput.addEventListener('input', (e) => {
                if (seasonalPreview) seasonalPreview.textContent = e.target.value || '載入中...';
            });
        }
        if (bigCandleInput) {
            bigCandleInput.value = bigCandleText;
            // 監聽輸入變化以更新預覽
            bigCandleInput.addEventListener('input', (e) => {
                if (bigCandlePreview) bigCandlePreview.textContent = e.target.value || '每日隨機刷新';
            });
        }
        if (seasonalPreview) seasonalPreview.textContent = seasonalText;
        if (bigCandlePreview) bigCandlePreview.textContent = bigCandleText;
        
    } catch (error) {
        console.error('Error loading candle text config:', error);
    }
}

// 儲存季節蠟燭和大蠟燭堆文字配置
async function saveCandleTextConfig() {
    try {
        const seasonalText = document.getElementById('seasonalCandleText').value;
        const bigCandleText = document.getElementById('bigCandleText').value;
        
        if (!seasonalText || !bigCandleText) {
            alert('請填寫所有文字欄位！');
            return;
        }
        
        // 更新季節蠟燭文字
        const { error: error1 } = await supabase
            .from('daily_config')
            .upsert({
                config_key: 'seasonal_candle_text',
                config_value: seasonalText,
                description: '季節蠟燭顯示文字',
                updated_at: new Date().toISOString()
            }, { onConflict: 'config_key' });
        
        if (error1) throw error1;
        
        // 更新大蠟燭堆文字
        const { error: error2 } = await supabase
            .from('daily_config')
            .upsert({
                config_key: 'big_candle_text',
                config_value: bigCandleText,
                description: '大蠟燭堆顯示文字',
                updated_at: new Date().toISOString()
            }, { onConflict: 'config_key' });
        
        if (error2) throw error2;
        
        alert('文字設定儲存成功！');
    } catch (error) {
        console.error('Error saving candle text config:', error);
        alert('儲存失敗：' + error.message);
    }
}

// 動態資料來源連結管理
let sourceLinksData = [];

function addSourceLinkRow(title = '', url = '') {
    const container = document.getElementById('sourceLinksContainer');
    const index = container.children.length;
    
    const row = document.createElement('div');
    row.className = 'source-link-row';
    row.dataset.index = index;
    row.innerHTML = `
        <input type="text" 
               placeholder="連結標題（例：詳細攻略）" 
               value="${title}"
               data-field="title">
        <input type="url" 
               placeholder="連結網址（https://...）" 
               value="${url}"
               data-field="url">
        <button type="button" class="btn-delete" onclick="removeSourceLinkRow(${index})" title="刪除">
            <i class="fas fa-trash"></i>
        </button>
    `;
    
    container.appendChild(row);
}

function removeSourceLinkRow(index) {
    const row = document.querySelector(`.source-link-row[data-index="${index}"]`);
    if (row) {
        row.remove();
    }
}

function collectSourceLinks() {
    const rows = document.querySelectorAll('.source-link-row');
    const links = [];
    
    rows.forEach(row => {
        const title = row.querySelector('[data-field="title"]').value.trim();
        const url = row.querySelector('[data-field="url"]').value.trim();
        
        if (title && url) {
            links.push({ title, url });
        }
    });
    
    return links;
}

// 載入卡片內容配置
async function loadFrontendTextConfig() {
    try {
        const { data, error } = await supabase
            .from('daily_config')
            .select('*')
            .in('config_key', [
                'season_name', 
                'season_start_date', 
                'season_end_date', 
                'big_candle_text',
                'source_links'
            ]);
        
        if (error) throw error;
        
        let seasonName = '';
        let seasonStartDate = '';
        let seasonEndDate = '';
        let bigCandleText = '每日隨機刷新';
        let sourceLinks = [];
        
        if (data && data.length > 0) {
            data.forEach(config => {
                if (config.config_key === 'season_name') {
                    seasonName = config.config_value;
                }
                if (config.config_key === 'season_start_date') {
                    seasonStartDate = config.config_value;
                }
                if (config.config_key === 'season_end_date') {
                    seasonEndDate = config.config_value;
                }
                if (config.config_key === 'big_candle_text') {
                    bigCandleText = config.config_value;
                }
                if (config.config_key === 'source_links') {
                    try {
                        sourceLinks = JSON.parse(config.config_value || '[]');
                    } catch (e) {
                        sourceLinks = [];
                    }
                }
            });
        }
        
        document.getElementById('seasonName').value = seasonName;
        document.getElementById('seasonStartDate').value = seasonStartDate;
        document.getElementById('seasonEndDate').value = seasonEndDate;
        document.getElementById('bigCandleText').value = bigCandleText;
        
        // 載入資料來源連結
        const container = document.getElementById('sourceLinksContainer');
        if (container) {
            container.innerHTML = '';
            if (sourceLinks.length > 0) {
                sourceLinks.forEach(link => {
                    addSourceLinkRow(link.title || '', link.url || '');
                });
            } else {
                // 預設連結
                addSourceLinkRow('詳細攻略', 'https://9-bit.jp/skygold/6593');
                addSourceLinkRow('社群討論', 'https://discord.com/channels/575762611111592007/575827924343848960');
            }
        }
        
    } catch (error) {
        console.error('Error loading card content config:', error);
    }
}

// 儲存卡片內容配置
async function saveFrontendTextConfig() {
    try {
        const seasonName = document.getElementById('seasonName').value;
        const seasonStartDate = document.getElementById('seasonStartDate').value;
        const seasonEndDate = document.getElementById('seasonEndDate').value;
        const bigCandleText = document.getElementById('bigCandleText').value;
        
        // 收集資料來源連結
        const sourceLinks = collectSourceLinks();
        
        if (!bigCandleText) {
            alert('請填寫大蠟燭堆內容！');
            return;
        }
        
        // 如果填寫了季節資訊，驗證完整性
        if (seasonName || seasonStartDate || seasonEndDate) {
            // if (!seasonName || !seasonStartDate || !seasonEndDate) {
            //     alert('季節資訊需要同時填寫名稱、開始日期和結束日期！');
            //     return;
            // }
            
            // 驗證日期合理性
            if (new Date(seasonStartDate) >= new Date(seasonEndDate)) {
                alert('開始日期必須於結束日期之前！');
                return;
            }
        }
        
        // 更新季節名稱
        const { error: error1 } = await supabase
            .from('daily_config')
            .upsert({
                config_key: 'season_name',
                config_value: seasonName || '',
                description: '當前季節名稱',
                updated_at: new Date().toISOString()
            }, { onConflict: 'config_key' });
        
        if (error1) throw error1;
        
        // 更新季節開始日期
        const { error: error2 } = await supabase
            .from('daily_config')
            .upsert({
                config_key: 'season_start_date',
                config_value: seasonStartDate || '',
                description: '季節開始日期',
                updated_at: new Date().toISOString()
            }, { onConflict: 'config_key' });
        
        if (error2) throw error2;
        
        // 更新季節結束日期
        const { error: error3 } = await supabase
            .from('daily_config')
            .upsert({
                config_key: 'season_end_date',
                config_value: seasonEndDate || '',
                description: '季節結束日期',
                updated_at: new Date().toISOString()
            }, { onConflict: 'config_key' });
        
        if (error3) throw error3;
        
        // 更新大蠟燭堆文字
        const { error: error4 } = await supabase
            .from('daily_config')
            .upsert({
                config_key: 'big_candle_text',
                config_value: bigCandleText,
                description: '大蠟燭堆卡片內容',
                updated_at: new Date().toISOString()
            }, { onConflict: 'config_key' });
        
        if (error4) throw error4;
        
        // 更新資料來源連結
        const { error: error5 } = await supabase
            .from('daily_config')
            .upsert({
                config_key: 'source_links',
                config_value: JSON.stringify(sourceLinks),
                description: '資料來源連結列表',
                updated_at: new Date().toISOString()
            }, { onConflict: 'config_key' });
        
        if (error5) throw error5;
        
        alert('卡片內容儲存成功！使用者重新載入頁面即可看到新內容。');
    } catch (error) {
        console.error('Error saving card content config:', error);
        alert('儲存失敗：' + error.message);
    }
}

// ==================== 資料來源連結已整合在 loadFrontendTextConfig 中 ====================
