-- V4.0 資料庫更新腳本
-- 執行此腳本以添加任務簡評點讚和檢舉功能

-- 1. 檢查並添加 is_hidden 欄位（如果不存在）
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'daily_tasks' AND column_name = 'is_hidden'
    ) THEN
        ALTER TABLE daily_tasks ADD COLUMN is_hidden BOOLEAN DEFAULT false;
    END IF;
END $$;

-- 2. 建立 task_likes 表格（如果不存在）
CREATE TABLE IF NOT EXISTS task_likes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    task_id UUID REFERENCES daily_tasks(id) ON DELETE CASCADE,
    user_ip TEXT NOT NULL,
    user_fingerprint TEXT,
    UNIQUE(task_id, user_ip)
);

-- 3. 建立 task_reports 表格（如果不存在）
CREATE TABLE IF NOT EXISTS task_reports (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    task_id UUID REFERENCES daily_tasks(id) ON DELETE CASCADE,
    user_ip TEXT NOT NULL,
    reason TEXT,
    status TEXT DEFAULT 'pending',
    UNIQUE(task_id, user_ip)
);

-- 4. 啟用 RLS（如果尚未啟用）
ALTER TABLE task_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_reports ENABLE ROW LEVEL SECURITY;

-- 5. 建立 RLS 政策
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

-- 6. 建立索引以提升效能
CREATE INDEX IF NOT EXISTS idx_daily_tasks_likes ON daily_tasks(likes_count DESC);
CREATE INDEX IF NOT EXISTS idx_task_likes_task_id ON task_likes(task_id);
CREATE INDEX IF NOT EXISTS idx_task_likes_ip ON task_likes(user_ip);
CREATE INDEX IF NOT EXISTS idx_task_reports_task_id ON task_reports(task_id);
CREATE INDEX IF NOT EXISTS idx_task_reports_status ON task_reports(status);

-- 7. 插入或更新卡片內容配置
INSERT INTO daily_config (config_key, config_value, description) VALUES
('season_name', '', '當前季節名稱'),
('season_start_date', '', '季節開始日期'),
('season_end_date', '', '季節結束日期'),
('big_candle_text', '每日隨機刷新', '大蠟燭堆卡片內容')
ON CONFLICT (config_key) DO UPDATE 
SET description = EXCLUDED.description;

-- 完成提示
DO $$ 
BEGIN
    RAISE NOTICE '✅ V4.0 資料庫更新完成！';
    RAISE NOTICE '📊 已添加：task_likes 和 task_reports 表';
    RAISE NOTICE '🔒 已設置：RLS 政策';
    RAISE NOTICE '⚡已建立：性能索引';
    RAISE NOTICE '⚙️ 已更新：卡片內容配置';
END $$;
