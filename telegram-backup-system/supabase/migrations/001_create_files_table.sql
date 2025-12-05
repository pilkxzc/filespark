-- Міграція для створення таблиці файлів
-- Файл: 001_create_files_table.sql

-- Створення таблиці для зберігання метаданих файлів
CREATE TABLE files (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    filename TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
    mime_type TEXT NOT NULL,
    telegram_file_id TEXT NOT NULL UNIQUE,
    encryption_salt TEXT NOT NULL,
    checksum TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    is_deleted BOOLEAN DEFAULT FALSE,
    deleted_at TIMESTAMPTZ
);

-- Індекси для оптимізації запитів
CREATE INDEX idx_files_user_id ON files(user_id);
CREATE INDEX idx_files_created_at ON files(created_at DESC);
CREATE INDEX idx_files_filename ON files(filename);
CREATE INDEX idx_files_is_deleted ON files(is_deleted) WHERE is_deleted = FALSE;
CREATE INDEX idx_files_telegram_id ON files(telegram_file_id);

-- RLS (Row Level Security) для забезпечення безпеки
ALTER TABLE files ENABLE ROW LEVEL SECURITY;

-- Політика: користувачі можуть бачити тільки свої файли
CREATE POLICY "Users can view own files" ON files
    FOR SELECT USING (auth.uid() = user_id);

-- Політика: користувачі можуть створювати файли тільки для себе
CREATE POLICY "Users can create own files" ON files
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Політика: користувачі можуть оновлювати тільки свої файли
CREATE POLICY "Users can update own files" ON files
    FOR UPDATE USING (auth.uid() = user_id);

-- Політика: користувачі можуть видаляти тільки свої файли
CREATE POLICY "Users can delete own files" ON files
    FOR DELETE USING (auth.uid() = user_id);

-- Функція для автоматичного оновлення updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Тригер для автоматичного оновлення updated_at
CREATE TRIGGER update_files_updated_at BEFORE UPDATE
    ON files FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();