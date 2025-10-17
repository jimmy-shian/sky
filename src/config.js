/**
 * 前端配置文件
 * ⚠️ 重要：此文件不包含任何敏感信息
 * 所有敏感数据（密码、私钥等）都存储在 Google Apps Script 中
 */

// Google Apps Script URL（唯一需要在前端配置的）
// 使用方式: localStorage.setItem('GAS_URL', 'YOUR_GAS_WEB_APP_URL')
const GAS_CONFIG = {
    url: 'https://script.google.com/macros/s/AKfycbzmfHZISVEzuSqDe5S-z_Wu6-t0FnH1CdPjQ1xe0tyizwfLrQaRqDjQ-oGhyxqofNci/exec'
};

// 应用公开配置
const APP_CONFIG = {
    siteName: '光遇教學網站',
    sessionTimeout: 24 * 60 * 60 * 1000, // 24小时
    
    // 限流配置（公开无妨）
    rateLimit: {
        like: { max: 10, window: 60000 },
        report: { max: 3, window: 60000 },
        contact: { max: 5, window: 60000 }
    },
    
    // 图片配置（公开无妨）
    image: {
        maxSize: 10 * 1024 * 1024,
        targetSize: 200,
        maxWidth: 1200,
        quality: 0.85,
        format: 'webp'
    },
    
    // 检举配置（公开无妨）
    report: {
        autoHideThreshold: 3
    }
};

// Supabase 配置（将从 GAS 获取）
let SUPABASE_CONFIG = {
    url: '',
    anonKey: ''
};

// 从 GAS 获取 Supabase 配置
async function initializeSupabaseConfig() {
    if (!GAS_CONFIG.url) {
        console.error('❌ GAS URL 未设置！');
        console.log('请在浏览器 Console 执行: localStorage.setItem("GAS_URL", "YOUR_GAS_URL")');
        throw new Error('GAS URL 未设置');
    }
    
    try {
        const response = await fetch(GAS_CONFIG.url + '?action=getPublicConfig');
        const result = await response.json();
        
        if (result.success && result.config.supabase) {
            SUPABASE_CONFIG = result.config.supabase;
            console.log('✅ Supabase 配置已从 GAS 获取');
            return SUPABASE_CONFIG;
        } else {
            throw new Error('无法获取 Supabase 配置');
        }
    } catch (error) {
        console.error('❌ 获取配置失败:', error);
        throw error;
    }
}

// 验证管理员密码（通过 GAS）
async function verifyAdminPassword(password) {
    if (!GAS_CONFIG.url) {
        throw new Error('GAS URL 未设置');
    }
    
    try {
        const response = await fetch(GAS_CONFIG.url + '?action=verifyAdmin&password=' + encodeURIComponent(password));
        const result = await response.json();
        return result.valid || false;
    } catch (error) {
        console.error('密码验证失败:', error);
        return false;
    }
}
