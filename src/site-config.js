// 光遇教學網站 - 統一站點配置
// 這個文件管理網站的共用元素，修改這裡會應用到所有頁面

const SITE_CONFIG = {
    // 網站名稱
    siteName: '光遇教學網站',
    
    // Footer 配置
    footer: {
        copyrightYear: 2025,
        copyrightText: '光遇教學網站. 本網站為粉絲自製，與官方無關。',
        madeWithText: 'Made with',
        madeWithIcon: 'fas fa-heart',
        madeByText: 'Sky Community'
    },
    
    // Navbar 配置
    navbar: {
        brandText: '光遇教學網站',
        logoMobileAlt: '光遇',
        logoMobileSrc: 'img/sky-logo-white.png',
        iconOptions: ['img/sky.png', 'img/sky_2.png', 'img/sky_moom.png'], // 隨機 icon
        links: [
            { text: '首頁', href: 'index.html#home', id: 'home' },
            { text: '最新消息', href: 'index.html#news', id: 'news' },
            { text: '遊戲攻略', href: 'index.html#guides', id: 'guides' },
            { text: '社群創作', href: 'index.html#community', id: 'community' },
            { text: '光翼位置', href: 'wings.html', id: 'wings' },
            { text: '後台', href: 'admin.html', id: 'admin', style: 'color: #f4a460;', icon: 'fas fa-user-shield' }
        ]
    }
};

// 渲染 Footer
function renderFooter(containerId = 'siteFooter') {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    const config = SITE_CONFIG.footer;
    container.innerHTML = `
        <footer class="footer">
            <div class="container">
                <p>&copy; ${config.copyrightYear} ${config.copyrightText}</p>
                <p>${config.madeWithText} <i class="${config.madeWithIcon}"></i> by ${config.madeByText}</p>
            </div>
        </footer>
    `;
}

// 渲染 Navbar
function renderNavbar(containerId = 'siteNavbar', activePage = '') {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    const config = SITE_CONFIG.navbar;
    
    // 隨機選擇 icon
    const randomIcon = config.iconOptions[Math.floor(Math.random() * config.iconOptions.length)];
    
    // 生成導航連結
    const navLinks = config.links.map(link => {
        const isActive = activePage === link.id ? ' active' : '';
        const style = link.style ? ` style="${link.style}"` : '';
        const icon = link.icon ? `<i class="${link.icon}"></i> ` : '';
        
        return `<li><a href="${link.href}" class="nav-link${isActive}"${style}>${icon}${link.text}</a></li>`;
    }).join('');
    
    container.innerHTML = `
        <nav class="navbar">
            <div class="container">
                <div class="nav-brand">
                    <img id="navIcon" src="${randomIcon}" alt="Sky Icon" class="nav-icon">
                    <span class="nav-brand-text">${config.brandText}</span>
                    <img src="${config.logoMobileSrc}" alt="${config.logoMobileAlt}" class="nav-logo-mobile">
                </div>
                <ul class="nav-menu">
                    ${navLinks}
                </ul>
                <div class="nav-toggle" id="navToggle">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>
        </nav>
    `;
    
    // 初始化導航功能
    initNavToggle();
}

// 初始化導航切換功能
function initNavToggle() {
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.querySelector('.nav-menu');
    
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
        });
    }
}

// 頁面載入時自動渲染（如果有對應的容器）
document.addEventListener('DOMContentLoaded', () => {
    // 這裡不自動渲染，讓各頁面自己控制
    // 如需自動渲染，取消註釋下面兩行
    // renderFooter();
    // renderNavbar();
});
