const axios = require('axios');
const FormData = require('form-data');

class TelegramService {
    constructor() {
        this.botToken = process.env.TELEGRAM_BOT_TOKEN;
        this.channelId = process.env.TELEGRAM_CHANNEL_ID;
        this.baseURL = `https://api.telegram.org/bot${this.botToken}`;
        
        if (!this.botToken || !this.channelId) {
            throw new Error('Telegram Bot Token та Channel ID повинні бути налаштовані');
        }
    }

    /**
     * Завантаження файлу до Telegram каналу
     */
    async uploadFile(fileBuffer, filename, mimeType, caption = '') {
        try {
            const formData = new FormData();
            formData.append('chat_id', this.channelId);
            formData.append('document', fileBuffer, {
                filename: filename,
                contentType: mimeType
            });
            
            if (caption) {
                formData.append('caption', caption);
            }

            const response = await axios.post(
                `${this.baseURL}/sendDocument`,
                formData,
                {
                    headers: {
                        ...formData.getHeaders(),
                    },
                    timeout: 300000, // 5 хвилин таймаут для великих файлів
                    maxContentLength: 2 * 1024 * 1024 * 1024, // 2GB
                    maxBodyLength: 2 * 1024 * 1024 * 1024
                }
            );

            if (response.data.ok) {
                const document = response.data.result.document;
                return {
                    file_id: document.file_id,
                    file_unique_id: document.file_unique_id,
                    file_size: document.file_size,
                    file_name: document.file_name,
                    mime_type: document.mime_type
                };
            } else {
                throw new Error(`Telegram API помилка: ${response.data.description}`);
            }
        } catch (error) {
            if (error.response) {
                throw new Error(`Telegram API помилка: ${error.response.data.description || error.message}`);
            }
            throw new Error(`Помилка завантаження до Telegram: ${error.message}`);
        }
    }

    /**
     * Отримання інформації про файл
     */
    async getFile(fileId) {
        try {
            const response = await axios.get(`${this.baseURL}/getFile`, {
                params: { file_id: fileId }
            });

            if (response.data.ok) {
                const file = response.data.result;
                return {
                    file_id: file.file_id,
                    file_unique_id: file.file_unique_id,
                    file_size: file.file_size,
                    file_path: file.file_path
                };
            } else {
                throw new Error(`Telegram API помилка: ${response.data.description}`);
            }
        } catch (error) {
            if (error.response) {
                throw new Error(`Telegram API помилка: ${error.response.data.description || error.message}`);
            }
            throw new Error(`Помилка отримання файлу з Telegram: ${error.message}`);
        }
    }

    /**
     * Отримання прямого посилання на завантаження файлу
     */
    async getFileDownloadUrl(fileId) {
        try {
            const fileInfo = await this.getFile(fileId);
            return `https://api.telegram.org/file/bot${this.botToken}/${fileInfo.file_path}`;
        } catch (error) {
            throw new Error(`Помилка отримання посилання на файл: ${error.message}`);
        }
    }

    /**
     * Завантаження файлу як потоку
     */
    async downloadFileStream(fileId) {
        try {
            const downloadUrl = await this.getFileDownloadUrl(fileId);
            const response = await axios({
                method: 'GET',
                url: downloadUrl,
                responseType: 'stream',
                timeout: 300000
            });

            return response.data;
        } catch (error) {
            throw new Error(`Помилка завантаження файлу: ${error.message}`);
        }
    }

    /**
     * Перевірка валідності file_id
     */
    async validateFileId(fileId) {
        try {
            await this.getFile(fileId);
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Отримання інформації про бота
     */
    async getBotInfo() {
        try {
            const response = await axios.get(`${this.baseURL}/getMe`);
            return response.data.result;
        } catch (error) {
            throw new Error(`Помилка отримання інформації про бота: ${error.message}`);
        }
    }
}

module.exports = new TelegramService();