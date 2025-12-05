/**
 * GET /api/files/:id/download
 * Завантаження та розшифрування файлу
 */
router.get('/:id/download', async (req, res) => {
    try {
        const userId = req.user.id;
        const fileId = req.params.id;

        // Отримуємо інформацію про файл з бази даних
        const { data: file, error: dbError } = await supabase
            .from('files')
            .select('*')
            .eq('id', fileId)
            .eq('user_id', userId)
            .eq('is_deleted', false)
            .single();

        if (dbError || !file) {
            return res.status(404).json({
                error: 'Файл не знайдено або видалено'
            });
        }

        console.log(`📥 Починаємо завантаження файлу: ${file.filename}`);

        // Отримуємо файл з Telegram як потік
        const fileStream = await telegramService.downloadFileStream(file.telegram_file_id);

        // Встановлюємо заголовки для завантаження файлу
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.original_filename)}"`);
        res.setHeader('X-File-Name', encodeURIComponent(file.original_filename));
        res.setHeader('X-File-Size', file.size_bytes);
        res.setHeader('X-Original-Size', file.size_bytes);
        res.setHeader('X-Encryption-Salt', file.encryption_salt);

        // Передаємо зашифрований файл клієнту як потік
        fileStream.pipe(res);

        fileStream.on('end', () => {
            console.log(`✅ Файл "${file.filename}" успішно завантажено`);
        });

        fileStream.on('error', (error) => {
            console.error('❌ Помилка передачі файлу:', error);
            if (!res.headersSent) {
                res.status(500).json({
                    error: 'Помилка завантаження файлу',
                    message: error.message
                });
            }
        });

    } catch (error) {
        console.error('❌ Помилка завантаження файлу:', error);
        
        if (!res.headersSent) {
            res.status(500).json({
                error: 'Помилка завантаження файлу',
                message: error.message
            });
        }
    }
});

/**
 * PATCH /api/files/:id
 * Перейменування файлу
 */
router.patch('/:id', async (req, res) => {
    try {
        const userId = req.user.id;
        const fileId = req.params.id;
        const { filename } = req.body;

        if (!filename || filename.trim() === '') {
            return res.status(400).json({
                error: 'Назва файлу не може бути пустою'
            });
        }

        const { data: updatedFile, error } = await supabase
            .from('files')
            .update({ 
                filename: filename.trim(),
                updated_at: new Date().toISOString()
            })
            .eq('id', fileId)
            .eq('user_id', userId)
            .eq('is_deleted', false)
            .select()
            .single();

        if (error || !updatedFile) {
            return res.status(404).json({
                error: 'Файл не знайдено або помилка оновлення'
            });
        }

        res.json({
            success: true,
            file: updatedFile,
            message: 'Файл успішно перейменовано'
        });

    } catch (error) {
        console.error('❌ Помилка перейменування файлу:', error);
        res.status(500).json({
            error: 'Помилка перейменування файлу',
            message: error.message
        });
    }
});

/**
 * DELETE /api/files/:id
 * М'яке видалення файлу
 */
router.delete('/:id', async (req, res) => {
    try {
        const userId = req.user.id;
        const fileId = req.params.id;

        const { data: deletedFile, error } = await supabase
            .from('files')
            .update({ 
                is_deleted: true,
                deleted_at: new Date().toISOString()
            })
            .eq('id', fileId)
            .eq('user_id', userId)
            .select()
            .single();

        if (error || !deletedFile) {
            return res.status(404).json({
                error: 'Файл не знайдено'
            });
        }

        res.json({
            success: true,
            message: 'Файл успішно видалено'
        });

    } catch (error) {
        console.error('❌ Помилка видалення файлу:', error);
        res.status(500).json({
            error: 'Помилка видалення файлу',
            message: error.message
        });
    }
});

/**
 * POST /api/files/:id/restore
 * Відновлення видаленого файлу
 */
router.post('/:id/restore', async (req, res) => {
    try {
        const userId = req.user.id;
        const fileId = req.params.id;

        const { data: restoredFile, error } = await supabase
            .from('files')
            .update({ 
                is_deleted: false,
                deleted_at: null
            })
            .eq('id', fileId)
            .eq('user_id', userId)
            .select()
            .single();

        if (error || !restoredFile) {
            return res.status(404).json({
                error: 'Файл не знайдено'
            });
        }

        res.json({
            success: true,
            file: restoredFile,
            message: 'Файл успішно відновлено'
        });

    } catch (error) {
        console.error('❌ Помилка відновлення файлу:', error);
        res.status(500).json({
            error: 'Помилка відновлення файлу',
            message: error.message
        });
    }
});

/**
 * GET /api/files/search
 * Пошук файлів користувача
 */
router.get('/search', async (req, res) => {
    try {
        const userId = req.user.id;
        const query = req.query.q || '';
        const limit = parseInt(req.query.limit) || 50;

        if (!query || query.trim() === '') {
            return res.json({
                success: true,
                files: [],
                message: 'Пустий запит пошуку'
            });
        }

        // Використовуємо функцію пошуку з бази даних
        const { data: files, error } = await supabase
            .rpc('search_files', {
                search_term: query.trim(),
                limit_count: limit
            });

        if (error) {
            console.error('❌ Помилка пошуку файлів:', error);
            return res.status(500).json({
                error: 'Помилка пошуку файлів',
                details: error.message
            });
        }

        res.json({
            success: true,
            files: files || [],
            query: query,
            total: files ? files.length : 0
        });

    } catch (error) {
        console.error('❌ Помилка пошуку файлів:', error);
        res.status(500).json({
            error: 'Помилка пошуку файлів',
            message: error.message
        });
    }
});

/**
 * GET /api/files/stats
 * Статистика використання сховища користувача
 */
router.get('/stats', async (req, res) => {
    try {
        const userId = req.user.id;

        // Використовуємо функцію статистики з бази даних
        const { data: stats, error } = await supabase
            .rpc('get_user_storage_stats', {
                user_uuid: userId
            });

        if (error) {
            console.error('❌ Помилка отримання статистики:', error);
            return res.status(500).json({
                error: 'Помилка отримання статистики',
                details: error.message
            });
        }

        res.json({
            success: true,
            stats: stats || {
                total_files: 0,
                total_size_bytes: 0,
                total_size_mb: 0,
                total_size_gb: 0,
                deleted_files: 0,
                active_files: 0
            }
        });

    } catch (error) {
        console.error('❌ Помилка отримання статистики:', error);
        res.status(500).json({
            error: 'Помилка отримання статистики',
            message: error.message
        });
    }
});