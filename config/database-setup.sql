-- ==========================================
-- 光遇教學網站 - Supabase 資料庫設定 SQL
-- ==========================================
-- 請在 Supabase SQL Editor 中執行此檔案

-- ==========================================
-- 1. 建立表格 (Tables)
-- ==========================================

-- 建立 posts 表格 (文章/攻略)
CREATE TABLE IF NOT EXISTS posts (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    slug TEXT UNIQUE,
    category TEXT NOT NULL,
    cover_image_url TEXT,
    author_id UUID,
    author_name TEXT,
    is_anonymous BOOLEAN DEFAULT false,
    likes_count INTEGER DEFAULT 0,
    report_count INTEGER DEFAULT 0,
    is_hidden BOOLEAN DEFAULT false,
    display_start_time TIMESTAMPTZ,
    display_end_time TIMESTAMPTZ,
    is_published BOOLEAN DEFAULT true
);

-- 建立 community_content 表格 (社群創作)
CREATE TABLE IF NOT EXISTS community_content (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    title TEXT NOT NULL,
    description TEXT,
    content_type TEXT NOT NULL,
    file_url TEXT,
    submitter_id UUID,
    author_name TEXT,
    is_anonymous BOOLEAN DEFAULT false,
    status TEXT DEFAULT 'approved',
    likes_count INTEGER DEFAULT 0,
    report_count INTEGER DEFAULT 0,
    is_hidden BOOLEAN DEFAULT false,
    display_start_time TIMESTAMPTZ,
    display_end_time TIMESTAMPTZ
);

-- 建立 creators 表格 (推薦創作者)
CREATE TABLE IF NOT EXISTS creators (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    creator_type TEXT NOT NULL,
    description TEXT,
    channel_url TEXT,
    avatar_url TEXT
);

-- 建立 images 表格 (圖片儲存)
CREATE TABLE IF NOT EXISTS images (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    community_content_id UUID REFERENCES community_content(id) ON DELETE CASCADE,
    image_data TEXT NOT NULL,  -- Base64 編碼的圖片
    image_order INTEGER DEFAULT 0,
    thumbnail_data TEXT,  -- 縮圖
    file_size INTEGER,
    mime_type TEXT
);

-- 建立 likes 表格 (點讚記錄)
CREATE TABLE IF NOT EXISTS likes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    community_content_id UUID REFERENCES community_content(id) ON DELETE CASCADE,
    user_ip TEXT NOT NULL,
    user_fingerprint TEXT,
    UNIQUE(post_id, user_ip),
    UNIQUE(community_content_id, user_ip)
);

-- 建立 admin_sessions 表格 (管理員登入記錄)
CREATE TABLE IF NOT EXISTS admin_sessions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    session_token TEXT UNIQUE NOT NULL,
    ip_address TEXT
);

-- 建立 rate_limits 表格 (限流記錄)
CREATE TABLE IF NOT EXISTS rate_limits (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    ip_address TEXT NOT NULL,
    action_type TEXT NOT NULL,
    request_count INTEGER DEFAULT 1,
    window_start TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(ip_address, action_type)
);

-- 建立 reports 表格 (檢舉記錄)
CREATE TABLE IF NOT EXISTS reports (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    community_content_id UUID REFERENCES community_content(id) ON DELETE CASCADE,
    user_ip TEXT NOT NULL,
    reason TEXT,
    status TEXT DEFAULT 'pending',
    UNIQUE(post_id, user_ip),
    UNIQUE(community_content_id, user_ip)
);

-- 建立 contact_messages 表格 (聯絡訊息)
CREATE TABLE IF NOT EXISTS contact_messages (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'unread'
);

-- 建立 daily_tasks 表格 (每日任務簡評)
CREATE TABLE IF NOT EXISTS daily_tasks (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    content TEXT NOT NULL,
    author_name TEXT,
    is_anonymous BOOLEAN DEFAULT false,
    expires_at TIMESTAMPTZ NOT NULL,
    likes_count INTEGER DEFAULT 0,
    report_count INTEGER DEFAULT 0,
    is_hidden BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true
);

-- 建立 task_likes 表格 (任務簡評點讚記錄)
CREATE TABLE IF NOT EXISTS task_likes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    task_id UUID REFERENCES daily_tasks(id) ON DELETE CASCADE,
    user_ip TEXT NOT NULL,
    user_fingerprint TEXT,
    UNIQUE(task_id, user_ip)
);

-- 建立 task_reports 表格 (任務簡評檢舉記錄)
CREATE TABLE IF NOT EXISTS task_reports (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    task_id UUID REFERENCES daily_tasks(id) ON DELETE CASCADE,
    user_ip TEXT NOT NULL,
    reason TEXT,
    status TEXT DEFAULT 'pending',
    UNIQUE(task_id, user_ip)
);

-- 建立 season_config 表格 (季節配置)
CREATE TABLE IF NOT EXISTS season_config (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    season_name TEXT NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN DEFAULT true
);

-- 建立 daily_config 表格 (每日任務時間配置)
CREATE TABLE IF NOT EXISTS daily_config (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    config_key TEXT UNIQUE NOT NULL, -- 配置項名稱，如 'task_reset_hour'
    config_value TEXT NOT NULL, -- 配置值，如 '15' (代表下午3點)
    description TEXT, -- 配置說明
    is_active BOOLEAN DEFAULT true
);

-- ==========================================
-- 2. 啟用 Row Level Security (RLS)
-- ==========================================

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE creators ENABLE ROW LEVEL SECURITY;
ALTER TABLE images ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE season_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_config ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 3. 設定 RLS 政策 (Policies)
-- ==========================================

-- posts 表格政策
-- 允許所有人讀取
DROP POLICY IF EXISTS "Enable read access for all users" ON posts;
CREATE POLICY "Enable read access for all users" ON posts
FOR SELECT USING (true);

-- 允許所有人新增
DROP POLICY IF EXISTS "Enable insert for all users" ON posts;
CREATE POLICY "Enable insert for all users" ON posts
FOR INSERT WITH CHECK (true);

-- 允許所有人更新
DROP POLICY IF EXISTS "Enable update for all users" ON posts;
CREATE POLICY "Enable update for all users" ON posts
FOR UPDATE USING (true);

-- 允許所有人刪除
DROP POLICY IF EXISTS "Enable delete for all users" ON posts;
CREATE POLICY "Enable delete for all users" ON posts
FOR DELETE USING (true);

-- community_content 表格政策
-- 允許所有人讀取
DROP POLICY IF EXISTS "Enable read access for all users" ON community_content;
CREATE POLICY "Enable read access for all users" ON community_content
FOR SELECT USING (true);

-- 允許所有人新增
DROP POLICY IF EXISTS "Enable insert for all users" ON community_content;
CREATE POLICY "Enable insert for all users" ON community_content
FOR INSERT WITH CHECK (true);

-- 允許所有人更新
DROP POLICY IF EXISTS "Enable update for all users" ON community_content;
CREATE POLICY "Enable update for all users" ON community_content
FOR UPDATE USING (true);

-- 允許所有人刪除
DROP POLICY IF EXISTS "Enable delete for all users" ON community_content;
CREATE POLICY "Enable delete for all users" ON community_content
FOR DELETE USING (true);

-- creators 表格政策
-- 允許所有人讀取
DROP POLICY IF EXISTS "Enable read access for all users" ON creators;
CREATE POLICY "Enable read access for all users" ON creators
FOR SELECT USING (true);

-- 允許所有人新增
DROP POLICY IF EXISTS "Enable insert for all users" ON creators;
CREATE POLICY "Enable insert for all users" ON creators
FOR INSERT WITH CHECK (true);

-- 允許所有人更新
DROP POLICY IF EXISTS "Enable update for all users" ON creators;
CREATE POLICY "Enable update for all users" ON creators
FOR UPDATE USING (true);

-- 允許所有人刪除
DROP POLICY IF EXISTS "Enable delete for all users" ON creators;
CREATE POLICY "Enable delete for all users" ON creators
FOR DELETE USING (true);

-- images 表格政策
DROP POLICY IF EXISTS "Enable read access for all users" ON images;
CREATE POLICY "Enable read access for all users" ON images
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for all users" ON images;
CREATE POLICY "Enable insert for all users" ON images
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Enable delete for all users" ON images;
CREATE POLICY "Enable delete for all users" ON images
FOR DELETE USING (true);

-- likes 表格政策
DROP POLICY IF EXISTS "Enable read access for all users" ON likes;
CREATE POLICY "Enable read access for all users" ON likes
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for all users" ON likes;
CREATE POLICY "Enable insert for all users" ON likes
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Enable delete for all users" ON likes;
CREATE POLICY "Enable delete for all users" ON likes
FOR DELETE USING (true);

-- admin_sessions 表格政策
DROP POLICY IF EXISTS "Enable read access for all users" ON admin_sessions;
CREATE POLICY "Enable read access for all users" ON admin_sessions
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for all users" ON admin_sessions;
CREATE POLICY "Enable insert for all users" ON admin_sessions
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Enable delete for all users" ON admin_sessions;
CREATE POLICY "Enable delete for all users" ON admin_sessions
FOR DELETE USING (true);

-- rate_limits 表格政策
DROP POLICY IF EXISTS "Enable read access for all users" ON rate_limits;
CREATE POLICY "Enable read access for all users" ON rate_limits
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for all users" ON rate_limits;
CREATE POLICY "Enable insert for all users" ON rate_limits
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Enable update for all users" ON rate_limits;
CREATE POLICY "Enable update for all users" ON rate_limits
FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Enable delete for all users" ON rate_limits;
CREATE POLICY "Enable delete for all users" ON rate_limits
FOR DELETE USING (true);

-- reports 表格政策
DROP POLICY IF EXISTS "Enable read access for all users" ON reports;
CREATE POLICY "Enable read access for all users" ON reports
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for all users" ON reports;
CREATE POLICY "Enable insert for all users" ON reports
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Enable update for all users" ON reports;
CREATE POLICY "Enable update for all users" ON reports
FOR UPDATE USING (true);

-- contact_messages 表格政策
DROP POLICY IF EXISTS "Enable read access for all users" ON contact_messages;
CREATE POLICY "Enable read access for all users" ON contact_messages
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for all users" ON contact_messages;
CREATE POLICY "Enable insert for all users" ON contact_messages
FOR INSERT WITH CHECK (true);

-- daily_tasks 表格政策
DROP POLICY IF EXISTS "Enable read access for all users" ON daily_tasks;
CREATE POLICY "Enable read access for all users" ON daily_tasks
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for all users" ON daily_tasks;
CREATE POLICY "Enable insert for all users" ON daily_tasks
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Enable update for all users" ON daily_tasks;
CREATE POLICY "Enable update for all users" ON daily_tasks
FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Enable delete for all users" ON daily_tasks;
CREATE POLICY "Enable delete for all users" ON daily_tasks
FOR DELETE USING (true);

-- season_config 表格政策
DROP POLICY IF EXISTS "Enable read access for all users" ON season_config;
CREATE POLICY "Enable read access for all users" ON season_config
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for all users" ON season_config;
CREATE POLICY "Enable insert for all users" ON season_config
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Enable update for all users" ON season_config;
CREATE POLICY "Enable update for all users" ON season_config
FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Enable delete for all users" ON season_config;
CREATE POLICY "Enable delete for all users" ON season_config
FOR DELETE USING (true);

-- daily_config 表格政策
DROP POLICY IF EXISTS "Enable read access for all users" ON daily_config;
CREATE POLICY "Enable read access for all users" ON daily_config
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for all users" ON daily_config;
CREATE POLICY "Enable insert for all users" ON daily_config
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Enable update for all users" ON daily_config;
CREATE POLICY "Enable update for all users" ON daily_config
FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Enable delete for all users" ON daily_config;
CREATE POLICY "Enable delete for all users" ON daily_config
FOR DELETE USING (true);

-- task_likes 表格政策
DROP POLICY IF EXISTS "Enable read access for all users" ON task_likes;
CREATE POLICY "Enable read access for all users" ON task_likes
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for all users" ON task_likes;
CREATE POLICY "Enable insert for all users" ON task_likes
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Enable delete for all users" ON task_likes;
CREATE POLICY "Enable delete for all users" ON task_likes
FOR DELETE USING (true);

-- task_reports 表格政策
DROP POLICY IF EXISTS "Enable read access for all users" ON task_reports;
CREATE POLICY "Enable read access for all users" ON task_reports
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for all users" ON task_reports;
CREATE POLICY "Enable insert for all users" ON task_reports
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Enable update for all users" ON task_reports;
CREATE POLICY "Enable update for all users" ON task_reports
FOR UPDATE USING (true);

-- ==========================================
-- 4. 插入範例資料 (Optional)
-- ==========================================

-- 插入範例文章
INSERT INTO posts (title, content, slug, category, cover_image_url) VALUES
('歡迎來到光遇教學網站', '這是第一篇文章，歡迎大家使用本網站！

本網站提供：
- 最新的遊戲消息
- 詳細的攻略指南
- 社群創作分享

請盡情探索！', 'welcome-to-sky-tutorial', '官方公告', 'https://images.unsplash.com/photo-1518005020951-eccb494ad742?w=800'),

('新手必看：光遇基礎教學', '# 光遇新手指南

## 1. 遊戲基礎
光遇是一款社交冒險遊戲，玩家將化身為「光之子」，在雲端的國度中探索。

## 2. 基本操作
- 點擊螢幕移動
- 滑動鏡頭旋轉視角
- 點擊跳躍按鈕飛行

## 3. 收集光翼
光翼能增加你的飛行能力，記得多多收集！', 'beginner-guide', '新手專區', 'https://images.unsplash.com/photo-1516339901601-2e1b62dc0c45?w=800'),

('每日任務攻略', '# 每日任務完成攻略

## 今日任務
1. 冥想 - 前往任一地圖的冥想點
2. 收集蠟燭 - 收集 20 根蠟燭
3. 向好友揮手 - 與好友互動一次

## 蠟燭收集路線
建議從晨島開始，依序前往雲野、雨林...', 'daily-quest-guide', '進階技巧', 'https://images.unsplash.com/photo-1511447333015-45b65e60f6d5?w=800');

-- 插入範例社群創作
INSERT INTO community_content (title, description, content_type, file_url, status) VALUES
('小幸運 - 樂譜分享', '簡易版小幸運，適合新手練習', '樂譜', 'https://example.com/sheet1.pdf', 'approved'),
('光遇同人繪畫', '我畫的光之子與季節先祖', '繪畫', 'https://example.com/artwork1.jpg', 'approved'),
('光遇遊玩心得', '我的光遇一年遊玩心得分享', '文章', '', 'approved');

-- 插入範例創作者
INSERT INTO creators (name, creator_type, description, channel_url, avatar_url) VALUES
('燭子', 'YouTuber', '專注於光遇攻略與遊戲心得分享的創作者', 'https://youtube.com/@example1', 'https://via.placeholder.com/120'),
('Fox band', 'YouTuber', '光遇音樂演奏與樂譜教學', 'https://youtube.com/@example2', 'https://via.placeholder.com/120'),
('品客', 'YouTuber', '光遇遊戲實況與趣味影片', 'https://youtube.com/@example3', 'https://via.placeholder.com/120'),
('Sky繪師', '繪師', '專門繪製光遇同人作品的繪師', 'https://twitter.com/example', 'https://via.placeholder.com/120');

-- 插入範例每日任務
INSERT INTO daily_tasks (content, expires_at, is_active) VALUES
('前往雨林完成冥想，收集20根蠟燭', (NOW() + INTERVAL '1 day')::DATE + TIME '15:00:00', true);

-- 插入範例季節配置
INSERT INTO season_config (season_name, start_time, end_time, is_active) VALUES
('預言季節', '2025-11-01 00:00:00+08', '2026-01-31 23:59:59+08', true);

-- 插入每日任務時間配置和前端文字配置
INSERT INTO daily_config (config_key, config_value, description) VALUES
('task_reset_hour', '15', '每日任務重置時間（小時，0-23）'),
('task_reset_minute', '0', '每日任務重置分鐘（0-59）'),
('season_name', '', '當前季節名稱'),
('season_start_date', '', '季節開始日期'),
('season_end_date', '', '季節結束日期'),
('big_candle_text', '每日隨機刷新', '大蠟燭堆顯示文字'),
('daily_tasks_title', '今日任務速查', '每日任務區塊標題'),
('countdown_title', '距離每日重置還有', '倒數計時器標題'),
('countdown_link_text', '點擊查看今日任務詳細攻略', '倒數計時器連結文字'),
('seasonal_candle_title', '季節蠟燭', '季節蠟燭卡片標題'),
('big_candle_title', '大蠟燭堆', '大蠟燭堆卡片標題'),
('source_links', '[{"title":"詳細攻略","url":"https://9-bit.jp/skygold/6593"},{"title":"社群討論","url":"https://discord.com/channels/575762611111592007/575827924343848960"}]', '資料來源連結設定（JSON格式）')
ON CONFLICT (config_key) DO UPDATE SET config_value = EXCLUDED.config_value;

-- ==========================================
-- 5. 建立索引以提升效能
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_display_times ON posts(display_start_time, display_end_time);
CREATE INDEX IF NOT EXISTS idx_community_content_type ON community_content(content_type);
CREATE INDEX IF NOT EXISTS idx_community_content_created_at ON community_content(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_creators_type ON creators(creator_type);
CREATE INDEX IF NOT EXISTS idx_images_post_id ON images(post_id);
CREATE INDEX IF NOT EXISTS idx_images_community_id ON images(community_content_id);
CREATE INDEX IF NOT EXISTS idx_likes_post_id ON likes(post_id);
CREATE INDEX IF NOT EXISTS idx_likes_community_id ON likes(community_content_id);
CREATE INDEX IF NOT EXISTS idx_likes_ip ON likes(user_ip);
CREATE INDEX IF NOT EXISTS idx_rate_limits_ip_action ON rate_limits(ip_address, action_type);
CREATE INDEX IF NOT EXISTS idx_reports_post_id ON reports(post_id);
CREATE INDEX IF NOT EXISTS idx_reports_community_id ON reports(community_content_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON contact_messages(status);
CREATE INDEX IF NOT EXISTS idx_posts_author_name ON posts(author_name);
CREATE INDEX IF NOT EXISTS idx_community_author_name ON community_content(author_name);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_expires ON daily_tasks(expires_at);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_active ON daily_tasks(is_active);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_likes ON daily_tasks(likes_count DESC);
CREATE INDEX IF NOT EXISTS idx_task_likes_task_id ON task_likes(task_id);
CREATE INDEX IF NOT EXISTS idx_task_likes_ip ON task_likes(user_ip);
CREATE INDEX IF NOT EXISTS idx_task_reports_task_id ON task_reports(task_id);
CREATE INDEX IF NOT EXISTS idx_task_reports_status ON task_reports(status);
CREATE INDEX IF NOT EXISTS idx_daily_config_key ON daily_config(config_key);
CREATE INDEX IF NOT EXISTS idx_daily_config_active ON daily_config(is_active);
CREATE INDEX IF NOT EXISTS idx_season_config_active ON season_config(is_active);
CREATE INDEX IF NOT EXISTS idx_season_config_times ON season_config(start_time, end_time);

-- ==========================================
-- 設定完成！
-- ==========================================

-- 執行此檔案後，您的資料庫就設定完成了。
-- 請確認：
-- 1. 所有表格都已建立
-- 2. RLS 已啟用
-- 3. 政策已設定
-- 4. 範例資料已插入（可選）

-- 您現在可以開始使用網站了！
