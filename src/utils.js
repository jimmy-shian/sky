/**
 * 工具函數庫
 */

// ==================== 時間格式化 ====================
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

// ==================== Google Apps Script 調用 ====================
async function sendGASNotification(data) {
    // 從 config.js 获取 GAS URL
    const GAS_URL = GAS_CONFIG.url;
    
    if (!GAS_URL || GAS_URL === 'YOUR_GOOGLE_APPS_SCRIPT_URL') {
        console.warn('GAS URL 未設定，跳過郵件通知');
        return { success: false, message: 'GAS URL 未設定' };
    }
    
    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        return { success: true, message: '通知已發送' };
    } catch (error) {
        console.error('Error sending GAS notification:', error);
        return { success: false, message: error.message };
    }
}
