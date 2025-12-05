const express = require('express');
const router = express.Router();
const telegramService = require('../services/telegramService');

/**
 * GET /api/telegram/info
 * Отримання інформації про Telegram бота
 */
router.get('/info', async (req, res) => {
    try {
        const botInfo = await telegramService.getBotInfo();
        
        res.json({
            success: true,
            bot: {
                id: botInfo.id,
                first_name: botInfo.first_name,
                username: botInfo.username,
                can_read_all_group_messages: botInfo.can_read_all_group_messages,
                supports_inline_queries: botInfo.supports_inline_queries
            }
        });

    } catch (error) {
        console.error('Помилка отримання інформації про бота:', error);
        res.status(500).json({
            error: 'Помилка підключення до Telegram',
            message: error.message
        });
    }
});

/**
 * POST /api/telegram/validate-file
 * Перевірка валідності file_id в Telegram
 */
router.post('/validate-file', async (req, res) => {
    try {
        const { file_id } = req.body;

        if (!file_id) {
            return res.status(400).json({
                error: 'file_id є обов\'язковим'
            });
        }

        const isValid = await telegramService.validateFileId(file_id);

        res.json({
            success: true,
            valid: isValid,
            file_id
        });

    } catch (error) {
        console.error('Помилка валідації file_id:', error);
        res.status(500).json({
            error: 'Помилка валідації файлу',
            message: error.message
        });
    }
});

module.exports = router;