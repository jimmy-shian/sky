// ==================== 載入共用組件 ====================

// 載入 Navbar
async function loadNavbar() {
    try {
        const response = await fetch('components/navbar.html');
        const html = await response.text();
        document.body.insertAdjacentHTML('afterbegin', html);
        
        // 初始化導航欄（隨機圖標等）
        if (typeof initNavbar === 'function') {
            initNavbar();
        }
    } catch (error) {
        console.error('Error loading navbar:', error);
    }
}

// 載入 Footer
async function loadFooter() {
    try {
        const response = await fetch('components/footer.html');
        const html = await response.text();
        document.body.insertAdjacentHTML('beforeend', html);
    } catch (error) {
        console.error('Error loading footer:', error);
    }
}

// 初始化導航a欄（隨機圖標、當前頁面高亮、平滑滞動）
function initNavbar() {
    // 隨機選擇導航a圖標
    const navIcons = ['img/sky.png', 'img/sky_2.png', 'img/sky_moom.png'];
    const randomNavIcon = navIcons[Math.floor(Math.random() * navIcons.length)];
    const navIconElement = document.getElementById('navIcon');
    if (navIconElement) {
        navIconElement.src = randomNavIcon;
    }
    
    const navLinks = document.querySelectorAll('.nav-link');
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const currentHash = window.location.hash;
    
    // 當前頁面高亮邏輯
    function updateActiveLink() {
        const hash = window.location.hash || '#home';
        
        navLinks.forEach(link => {
            const href = link.getAttribute('href');
            
            // 如果在 index.html 或空路徑，檢查 hash
            if (currentPage === 'index.html' || currentPage === '') {
                if (href && href.includes('#')) {
                    const linkHash = href.split('#')[1];
                    if (hash === `#${linkHash}`) {
                        link.classList.add('active');
                    } else {
                        link.classList.remove('active');
                    }
                } else {
                    link.classList.remove('active');
                }
            } else {
                // 其他頁面，檢查文件名
                if (href && href.includes(currentPage)) {
                    link.classList.add('active');
                } else {
                    link.classList.remove('active');
                }
            }
        });
    }
    
    // 初始化時更新
    updateActiveLink();
    
    // 監聽 hash 變化
    window.addEventListener('hashchange', updateActiveLink);
    
    // 導航連結點擊事件（平滑滞動）
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            
            // 如果是錠點連結且在當前頁面
            if (href && href.includes('#') && (currentPage === 'index.html' || currentPage === '')) {
                const hash = href.split('#')[1];
                const targetElement = document.getElementById(hash);
                
                if (targetElement) {
                    e.preventDefault();
                    
                    // 更新 URL
                    history.pushState(null, '', `#${hash}`);
                    
                    // 平滑滞動
                    targetElement.scrollIntoView({ behavior: 'smooth' });
                    
                    // 更新高亮
                    updateActiveLink();
                }
            }
        });
    });
    
    // 手機選單切換
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.querySelector('.nav-menu');
    
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            navToggle.classList.toggle('active');
        });
        
        // 點擊連結後關閉選單
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                navToggle.classList.remove('active');
            });
        });
    }
}

// 頁面載入時執行
document.addEventListener('DOMContentLoaded', async () => {
    await loadNavbar();
    await loadFooter();
});
