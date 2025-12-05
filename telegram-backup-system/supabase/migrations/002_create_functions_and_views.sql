-- Міграція для створення додаткових функцій та представлень
-- Файл: 002_create_functions_and_views.sql

-- Функція для м'якого видалення файлів
CREATE OR REPLACE FUNCTION soft_delete_file(file_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE files 
    SET is_deleted = TRUE, deleted_at = NOW() 
    WHERE id = file_id AND user_id = auth.uid();
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Функція для відновлення видалених файлів
CREATE OR REPLACE FUNCTION restore_file(file_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE files 
    SET is_deleted = FALSE, deleted_at = NULL 
    WHERE id = file_id AND user_id = auth.uid();
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Представлення для активних файлів (не видалених)
CREATE VIEW active_files AS
SELECT 
    id,
    user_id,
    filename,
    original_filename,
    size_bytes,
    mime_type,
    telegram_file_id,
    checksum,
    created_at,
    updated_at
FROM files 
WHERE is_deleted = FALSE;

-- Функція для отримання статистики користувача
CREATE OR REPLACE FUNCTION get_user_storage_stats(user_uuid UUID DEFAULT auth.uid())
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'total_files', COUNT(*),
        'total_size_bytes', COALESCE(SUM(size_bytes), 0),
        'total_size_mb', ROUND(COALESCE(SUM(size_bytes), 0) / 1048576.0, 2),
        'total_size_gb', ROUND(COALESCE(SUM(size_bytes), 0) / 1073741824.0, 3),
        'deleted_files', COUNT(*) FILTER (WHERE is_deleted = TRUE),
        'active_files', COUNT(*) FILTER (WHERE is_deleted = FALSE)
    ) INTO result
    FROM files
    WHERE user_id = user_uuid;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Функція для пошуку файлів
CREATE OR REPLACE FUNCTION search_files(search_term TEXT, limit_count INTEGER DEFAULT 50)
RETURNS TABLE (
    id UUID,
    filename TEXT,
    original_filename TEXT,
    size_bytes BIGINT,
    mime_type TEXT,
    created_at TIMESTAMPTZ,
    relevance REAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        f.id,
        f.filename,
        f.original_filename,
        f.size_bytes,
        f.mime_type,
        f.created_at,
        ts_rank(to_tsvector('ukrainian', f.filename || ' ' || f.original_filename), 
                plainto_tsquery('ukrainian', search_term)) as relevance
    FROM files f
    WHERE f.user_id = auth.uid() 
      AND f.is_deleted = FALSE
      AND (f.filename ILIKE '%' || search_term || '%' 
           OR f.original_filename ILIKE '%' || search_term || '%'
           OR to_tsvector('ukrainian', f.filename || ' ' || f.original_filename) @@ plainto_tsquery('ukrainian', search_term))
    ORDER BY relevance DESC, f.created_at DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;