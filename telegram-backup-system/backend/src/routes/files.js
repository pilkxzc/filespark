const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

const telegramService = require('../services/telegramService');
const encryptionService = require('../services/encryptionService');
const { supabase } = require('../config/supabase');

// Налаштування multer для обробки файлів в пам'яті
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 2 * 1024 * 1024 * 1024, // 2GB максимум
    },
    fileFilter: (req, file, cb) => {
        // Дозволяємо всі типи файлів
        cb(null, true);
    }
});

/**
 * POST /api/files/upload
 * Завантаження зашифрованого файлу до Telegram
 */
router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        const userId = req.user.id;
        const file = req.file;
        
        if (!file) {
            return res.status(400).json({
                error: 'Файл не надано'
            });
        }

        const {
            originalFilename,
            mimeType,
            originalSize,
            encryptedSize,
            salt,
            checksum
        } = req.body;

        // Перевіряємо обов'язкові поля
        if (!originalFilename || !mimeType || !originalSize || !salt) {
            return res.status(400).json({
                error: 'Відсутні обов\'язкові метадані файлу'
            });
        }

        // Генеруємо унікальне ім'я файлу для Telegram
        const uniqueId = uuidv4();
        const telegramFilename = `${uniqueId}_${originalFilename}`;

        console.log(`📤 Починаємо завантаження файлу: ${originalFilename} (${originalSize} bytes)`);

        // Завантажуємо зашифрований файл до Telegram
        const telegramResult = await telegramService.uploadFile(
            file.buffer,
            telegramFilename,
            'application/octet-stream', // Завжди як бінарні дані, бо файл зашифрований
            `Encrypted file: ${originalFilename}`
        );

        console.log(`✅ Файл завантажено до Telegram: ${telegramResult.file_id}`);

        // Зберігаємо метадані в Supabase
        const { data: fileRecord, error: dbError } = await supabase
            .from('files')
            .insert({
                user_id: userId,
                filename: originalFilename,
                original_filename: originalFilename,
                size_bytes: parseInt(originalSize),
                mime_type: mimeType,
                telegram_file_id: telegramResult.file_id,
                encryption_salt: salt,
                checksum: checksum,
                created_at: new Date().toISOString()
            })
            .select()
            .single();

        if (dbError) {
            console.error('❌ Помилка збереження в базу даних:', dbError);
            return res.status(500).json({
                error: 'Помилка збереження метаданих файлу',
                details: dbError.message
            });
        }

        console.log(`💾 Метадані збережено в базу даних: ${fileRecord.id}`);

        res.json({
            success: true,
            file: {
                id: fileRecord.id,
                filename: fileRecord.filename,
                size: fileRecord.size_bytes,
                mimeType: fileRecord.mime_type,
                uploadedAt: fileRecord.created_at,
                telegramFileId: telegramResult.file_id
            },
            message: 'Файл успішно завантажено та зашифровано'
        });

    } catch (error) {
        console.error('❌ Помилка завантаження файлу:', error);
        
        res.status(500).json({
            error: 'Помилка завантаження файлу',
            message: error.message
        });
    }
});

/**
 * GET /api/files
 * Отримання списку файлів користувача
 */
router.get('/', async (req, res) => {
    try {
        const userId = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const search = req.query.search || '';
        const showDeleted = req.query.showDeleted === 'true';

        const offset = (page - 1) * limit;

        let query = supabase
            .from('files')
            .select('*', { count: 'exact' })
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);

        // Фільтр по видаленим файлам
        if (!showDeleted) {
            query = query.eq('is_deleted', false);
        }

        // Пошук по назві файлу
        if (search) {
            query = query.or(`filename.ilike.%${search}%,original_filename.ilike.%${search}%`);
        }

        const { data: files, error, count } = await query;

        if (error) {
            console.error('❌ Помилка отримання файлів:', error);
            return res.status(500).json({
                error: 'Помилка отримання файлів',
                details: error.message
            });
        }

        const totalPages = Math.ceil(count / limit);

        res.json({
            success: true,
            files: files || [],
            pagination: {
                page,
                limit,
                total: count,
                totalPages,
                hasNext: page < totalPages,
                hasPrev: page > 1
            }
        });

    } catch (error) {
        console.error('❌ Помилка отримання списку файлів:', error);
        res.status(500).json({
            error: 'Помилка отримання списку файлів',
            message: error.message
        });
    }
});

/**
 * GET /api/files/:id
 * Отримання інформації про конкретний файл
 */
router.get('/:id', async (req, res) => {
    try {
        const userId = req.user.id;
        const fileId = req.params.id;

        const { data: file, error } = await supabase
            .from('files')
            .select('*')
            .eq('id', fileId)
            .eq('user_id', userId)
            .single();

        if (error || !file) {
            return res.status(404).json({
                error: 'Файл не знайдено'
            });
        }

        res.json({
            success: true,
            file
        });

    } catch (error) {
        console.error('❌ Помилка отримання інформації про файл:', error);
        res.status(500).json({
            error: 'Помилка отримання інформації про файл',
            message: error.message
        });
    }
});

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

module.exports = router;