/**
 * Google Apps Script - 光遇網站郵件通知系統
 * 
 * 部署說明：
 * 1. 前往 https://script.google.com/
 * 2. 建立新專案
 * 3. 複製此程式碼
 * 4. 修改下方的 ADMIN_EMAIL
 * 5. 部署為 Web 應用程式
 * 6. 授權存取權限
 * 7. 複製部署的 URL 到網站設定中
 */

// ==================== 設定 ====================
// 敏感資訊配置（僅在 GAS 中，不會暴露給前端）
function getConfig() {
  const scriptProperties = PropertiesService.getScriptProperties();
  return {
    admin: {
      email: scriptProperties.getProperty('ADMIN_EMAIL'),
      password: scriptProperties.getProperty('ADMIN_PASSWORD')
    },
    website: {
      name: scriptProperties.getProperty('WEBSITE_NAME'),
      url: scriptProperties.getProperty('WEBSITE_URL')
    },
    supabase: {
      url: scriptProperties.getProperty('SUPABASE_URL'),
      anonKey: scriptProperties.getProperty('SUPABASE_ANONKEY')
    }
  };
}

const CONFIG = getConfig();

const ADMIN_EMAIL = CONFIG.admin.email;
const WEBSITE_NAME = CONFIG.website.name;
const WEBSITE_URL = CONFIG.website.url;

// 登入鎖定設定
const MAX_LOGIN_ATTEMPTS = 3; // 最大嘗試次數
const LOCK_DURATION = 30 * 60 * 1000; // 鎖定時間 30分鐘

// ==================== 登入鎖定管理 ====================
function getLoginAttempts() {
  const props = PropertiesService.getScriptProperties();
  return parseInt(props.getProperty('loginAttempts') || '0');
}

function incrementLoginAttempts() {
  const props = PropertiesService.getScriptProperties();
  const attempts = getLoginAttempts() + 1;
  props.setProperty('loginAttempts', attempts.toString());
  return attempts;
}

function resetLoginAttempts() {
  const props = PropertiesService.getScriptProperties();
  props.setProperty('loginAttempts', '0');
  props.deleteProperty('lockUntil');
  props.deleteProperty('unlockToken');
}

function lockLogin() {
  const props = PropertiesService.getScriptProperties();
  const lockUntil = new Date().getTime() + LOCK_DURATION;
  const unlockToken = generateUnlockToken();
  
  props.setProperty('lockUntil', lockUntil.toString());
  props.setProperty('unlockToken', unlockToken);
  
  // 發送鎖定通知郵件
  sendLockNotification(unlockToken);
  
  return unlockToken;
}

function isLoginLocked() {
  const props = PropertiesService.getScriptProperties();
  const lockUntil = props.getProperty('lockUntil');
  
  if (!lockUntil) return false;
  
  const now = new Date().getTime();
  if (now < parseInt(lockUntil)) {
    return true;
  }
  
  // 鎖定時間已過，自動解鎖
  resetLoginAttempts();
  return false;
}

function unlockWithToken(token) {
  const props = PropertiesService.getScriptProperties();
  const storedToken = props.getProperty('unlockToken');
  
  if (token === storedToken) {
    resetLoginAttempts();
    return true;
  }
  
  return false;
}

function generateUnlockToken() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

function sendLockNotification(unlockToken) {
  const unlockUrl = ScriptApp.getService().getUrl() + '?action=unlock&token=' + unlockToken;
  const subject = `⚠️ ${WEBSITE_NAME} - 管理員登入已鎖定`;
  
  const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .warning-box { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
        .unlock-button { display: inline-block; background: #4CAF50; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>⚠️ 安全警告</h1>
        </div>
        <div class="content">
          <h2>管理員登入已被鎖定</h2>
          <div class="warning-box">
            <strong>原因：</strong>偵測到 ${MAX_LOGIN_ATTEMPTS} 次登入失敗嘗試
          </div>
          <p>為了保護您的帳戶安全，系統已自動鎖定管理員登入功能。</p>
          <p><strong>鎖定時間：</strong>30 分鐘</p>
          <p>如果這是您本人的操作，請點擊下方按鈕立即解鎖：</p>
          <p style="text-align: center;">
            <a href="${unlockUrl}" class="unlock-button">解除鎖定</a>
          </p>
          <p style="font-size: 12px; color: #666;">或複製以下連結在瀏覽器中開啟：<br>${unlockUrl}</p>
          <div class="warning-box">
            <strong>註意：</strong>如果這不是您的操作，請立即檢查您的帳戶安全，並考慮更改管理員密碼。
          </div>
        </div>
        <div class="footer">
          <p>此郵件由 ${WEBSITE_NAME} 系統自動發送</p>
          <p><a href="${WEBSITE_URL}">${WEBSITE_URL}</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  MailApp.sendEmail({
    to: ADMIN_EMAIL,
    subject: subject,
    htmlBody: htmlBody
  });
}

// ==================== 主要處理函數 ====================
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const type = data.type;
    
    switch (type) {
      case 'report':
        return handleReport(data);
      case 'contact':
        return handleContact(data);
      default:
        return createResponse(false, '未知的請求類型');
    }
  } catch (error) {
    Logger.log('Error: ' + error.message);
    return createResponse(false, '處理請求時發生錯誤：' + error.message);
  }
}

// ==================== 處理檢舉 ====================
function handleReport(data) {
  const {
    contentType,  // 'post' 或 'community'
    contentId,
    contentTitle,
    reportReason,
    reportCount,
    userIp
  } = data;
  
  // 組成郵件主旨
  const subject = `[${WEBSITE_NAME}] 內容檢舉通知 - ${contentTitle}`;
  
  // 組成郵件內容
  const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body {
          font-family: Arial, sans-serif;
          line-height: 1.6;
          color: #333;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          background-color: #f9f9f9;
        }
        .header {
          background: linear-gradient(135deg, #6fa3d6, #5e90c4);
          color: white;
          padding: 20px;
          text-align: center;
          border-radius: 10px 10px 0 0;
        }
        .content {
          background: white;
          padding: 20px;
          border-radius: 0 0 10px 10px;
        }
        .info-box {
          background: #f0f0f0;
          padding: 15px;
          margin: 10px 0;
          border-left: 4px solid #6fa3d6;
        }
        .warning {
          background: #fff3cd;
          border-left-color: #ffc107;
          color: #856404;
        }
        .button {
          display: inline-block;
          padding: 12px 24px;
          background: #6fa3d6;
          color: white;
          text-decoration: none;
          border-radius: 5px;
          margin: 10px 0;
        }
        .footer {
          text-align: center;
          padding: 10px;
          color: #666;
          font-size: 12px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h2>⚠️ 內容檢舉通知</h2>
        </div>
        <div class="content">
          <p>您好，管理員：</p>
          
          <p>有使用者檢舉了網站上的內容，請盡快處理。</p>
          
          <div class="info-box">
            <strong>📝 內容資訊：</strong><br>
            類型：${contentType === 'post' ? '文章' : '社群創作'}<br>
            標題：${contentTitle}<br>
            ID：${contentId}
          </div>
          
          <div class="info-box warning">
            <strong>🚨 檢舉詳情：</strong><br>
            檢舉次數：${reportCount} 次<br>
            檢舉原因：${reportReason || '未提供'}
            ${reportCount >= 3 ? '<br><br><strong>⚠️ 注意：此內容已累積 3 次以上檢舉，系統已自動隱藏！</strong>' : ''}
          </div>
          
          <div class="info-box">
            <strong>🔍 其他資訊：</strong><br>
            檢舉者 IP：${userIp}<br>
            時間：${new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}
          </div>
          
          <p style="margin-top: 20px;">
            <a href="${WEBSITE_URL}admin.html" class="button">前往管理後台處理</a>
          </p>
          
          <p style="color: #666; font-size: 14px;">
            請登入管理後台查看該內容，並決定是否刪除或重新公開。
          </p>
        </div>
        <div class="footer">
          <p>${WEBSITE_NAME} 自動通知系統</p>
          <p>${new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}</p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  // 發送郵件
  try {
    MailApp.sendEmail({
      to: ADMIN_EMAIL,
      subject: subject,
      htmlBody: htmlBody
    });
    
    Logger.log('檢舉通知已發送：' + contentTitle);
    return createResponse(true, '檢舉已提交，管理員將盡快處理');
  } catch (error) {
    Logger.log('發送郵件失敗：' + error.message);
    return createResponse(false, '發送通知失敗：' + error.message);
  }
}

// ==================== 處理聯絡訊息 ====================
function handleContact(data) {
  const {
    email,
    message
  } = data;
  
  // 組成郵件主旨
  const subject = `[${WEBSITE_NAME}] 使用者聯絡訊息`;
  
  // 組成郵件內容
  const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body {
          font-family: Arial, sans-serif;
          line-height: 1.6;
          color: #333;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          background-color: #f9f9f9;
        }
        .header {
          background: linear-gradient(135deg, #6fa3d6, #5e90c4);
          color: white;
          padding: 20px;
          text-align: center;
          border-radius: 10px 10px 0 0;
        }
        .content {
          background: white;
          padding: 20px;
          border-radius: 0 0 10px 10px;
        }
        .info-box {
          background: #f0f0f0;
          padding: 15px;
          margin: 10px 0;
          border-left: 4px solid #6fa3d6;
        }
        .message-box {
          background: #e3f2fd;
          padding: 15px;
          margin: 10px 0;
          border-radius: 5px;
          white-space: pre-wrap;
        }
        .footer {
          text-align: center;
          padding: 10px;
          color: #666;
          font-size: 12px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h2>📬 新的聯絡訊息</h2>
        </div>
        <div class="content">
          <p>您好，管理員：</p>
          
          <p>有使用者透過網站聯絡表單發送了訊息。</p>
          
          <div class="info-box">
            <strong>📧 聯絡資訊：</strong><br>
            回覆信箱：<a href="mailto:${email}">${email}</a><br>
            時間：${new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}
          </div>
          
          <div class="message-box">
            <strong>💬 訊息內容：</strong><br><br>
            ${message}
          </div>
          
          <p style="color: #666; font-size: 14px; margin-top: 20px;">
            您可以直接回覆此郵件或點擊上方的信箱連結回覆使用者。
          </p>
        </div>
        <div class="footer">
          <p>${WEBSITE_NAME} 自動通知系統</p>
          <p>${new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}</p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  // 發送郵件
  try {
    MailApp.sendEmail({
      to: ADMIN_EMAIL,
      replyTo: email,
      subject: subject,
      htmlBody: htmlBody
    });
    
    Logger.log('聯絡訊息已發送，來自：' + email);
    return createResponse(true, '訊息已送出，我們會盡快回覆您');
  } catch (error) {
    Logger.log('發送郵件失敗：' + error.message);
    return createResponse(false, '發送訊息失敗：' + error.message);
  }
}

// ==================== 建立回應 ====================
function createResponse(success, message) {
  return ContentService
    .createTextOutput(JSON.stringify({
      success: success,
      message: message
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ==================== GET 請求處理 ====================
function doGet(e) {
    const action = e.parameter.action;
    
    // 提供公開配置（不包含敏感信息）
    if (action === 'getPublicConfig') {
        return ContentService
            .createTextOutput(JSON.stringify({
                success: true,
                config: {
                    website: CONFIG.website,
                    supabase: CONFIG.supabase // Supabase anon key 是公開的，可以暴露
                }
            }))
            .setMimeType(ContentService.MimeType.JSON);
    }
    
    // 驗證管理員密碼
    if (action === 'verifyAdmin') {
        const password = e.parameter.password;
        const isValid = password === CONFIG.admin.password;
        return ContentService
            .createTextOutput(JSON.stringify({
                success: true,
                valid: isValid
            }))
            .setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService
        .createTextOutput('光遇網站郵件通知系統已啟用。')
        .setMimeType(ContentService.MimeType.TEXT);
}

// ==================== 測試函數 ====================
function testReportEmail() {
  const testData = {
    type: 'report',
    contentType: 'post',
    contentId: 'test-123',
    contentTitle: '測試文章標題',
    reportReason: '這是一個測試檢舉',
    reportCount: 3,
    userIp: '127.0.0.1'
  };
  
  handleReport(testData);
  Logger.log('測試檢舉郵件已發送');
}

function testContactEmail() {
  const testData = {
    type: 'contact',
    email: 'test@example.com',
    message: '這是一個測試聯絡訊息\n\n包含多行文字。'
  };
  
  handleContact(testData);
  Logger.log('測試聯絡郵件已發送');
}

// ==================== GET 請求處理 ====================
function doGet(e) {
  try {
    const action = e.parameter.action;
    
    switch (action) {
      case 'getPublicConfig':
        // 返回公開配置（Supabase資訊）
        return ContentService
          .createTextOutput(JSON.stringify({
            success: true,
            config: {
              supabase: CONFIG.supabase
            }
          }))
          .setMimeType(ContentService.MimeType.JSON);
          
      case 'verifyAdmin':
        // 驗證管理員密碼
        const password = e.parameter.password;
        return verifyAdminPassword(password);
        
      case 'unlock':
        // 解鎖登入
        const token = e.parameter.token;
        const unlocked = unlockWithToken(token);
        
        if (unlocked) {
          return HtmlService.createHtmlOutput(`
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>解鎖成功</title>
              <style>
                body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: #f0f8ff; }
                .container { max-width: 500px; margin: 0 auto; background: white; padding: 40px; border-radius: 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
                .success { color: #4CAF50; font-size: 48px; margin-bottom: 20px; }
                h1 { color: #333; }
                p { color: #666; line-height: 1.6; }
                .btn { display: inline-block; margin-top: 20px; padding: 12px 30px; background: #6fa3d6; color: white; text-decoration: none; border-radius: 5px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="success">✅</div>
                <h1>解鎖成功！</h1>
                <p>管理員登入已成功解鎖。</p>
                <p>您現在可以返回後台頁面重新登入。</p>
                <a href="${WEBSITE_URL}/admin.html" class="btn">返回後台</a>
              </div>
            </body>
            </html>
          `);
        } else {
          return HtmlService.createHtmlOutput(`
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>解鎖失敗</title>
              <style>
                body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: #f0f8ff; }
                .container { max-width: 500px; margin: 0 auto; background: white; padding: 40px; border-radius: 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
                .error { color: #f44336; font-size: 48px; margin-bottom: 20px; }
                h1 { color: #333; }
                p { color: #666; line-height: 1.6; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="error">❌</div>
                <h1>解鎖失敗</h1>
                <p>無效的解鎖代碼或連結已過期。</p>
                <p>請稍後再試或聯繫管理員。</p>
              </div>
            </body>
            </html>
          `);
        }
        
      default:
        return ContentService
          .createTextOutput(JSON.stringify({
            success: false,
            message: '未知的請求類型'
          }))
          .setMimeType(ContentService.MimeType.JSON);
    }
  } catch (error) {
    Logger.log('Error in doGet: ' + error.message);
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        message: '處理請求時發生錯誤：' + error.message
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ==================== 驗證管理員密碼 ====================
function verifyAdminPassword(password) {
  // 檢查是否被鎖定
  if (isLoginLocked()) {
    const props = PropertiesService.getScriptProperties();
    const lockUntil = parseInt(props.getProperty('lockUntil'));
    const remainingMinutes = Math.ceil((lockUntil - new Date().getTime()) / 60000);
    
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        locked: true,
        message: `登入已鎖定，請 ${remainingMinutes} 分鐘後再試或檢查您的郵件解鎖連結。`,
        remainingMinutes: remainingMinutes
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  
  // 驗證密碼
  const isValid = (password === CONFIG.admin.password);
  
  if (isValid) {
    // 登入成功，重置失敗次數
    resetLoginAttempts();
    
    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        valid: true
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } else {
    // 密碼錯誤，增加失敗次數
    const attempts = incrementLoginAttempts();
    
    if (attempts >= MAX_LOGIN_ATTEMPTS) {
      // 達到最大嘗試次數，鎖定登入
      lockLogin();
      
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          valid: false,
          locked: true,
          message: `達到最大嘗試次數，登入已被鎖定 30 分鐘。解鎖連結已發送至管理員郵箱。`
        }))
        .setMimeType(ContentService.MimeType.JSON);
    } else {
      const remainingAttempts = MAX_LOGIN_ATTEMPTS - attempts;
      
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          valid: false,
          locked: false,
          attempts: attempts,
          remainingAttempts: remainingAttempts,
          message: `密碼錯誤！還有 ${remainingAttempts} 次嘗試機會。`
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  }
}
