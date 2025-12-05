const crypto = require('crypto');

class EncryptionService {
    constructor() {
        this.algorithm = 'aes-256-gcm';
        this.keyLength = 32; // 256 бітів
        this.ivLength = 16;  // 128 бітів
        this.tagLength = 16; // 128 бітів
        this.saltLength = 32; // 256 бітів для pbkdf2
    }

    /**
     * Генерація криптографічно стійкого ключа з пароля
     */
    deriveKey(password, salt, iterations = 100000) {
        return crypto.pbkdf2Sync(password, salt, iterations, this.keyLength, 'sha256');
    }

    /**
     * Генерація випадкової солі
     */
    generateSalt() {
        return crypto.randomBytes(this.saltLength);
    }

    /**
     * Генерація випадкового IV
     */
    generateIV() {
        return crypto.randomBytes(this.ivLength);
    }

    /**
     * Шифрування файлу
     * @param {Buffer} fileBuffer - буфер файлу для шифрування
     * @param {string} password - пароль користувача
     * @returns {Object} - об'єкт з зашифрованими даними та метаданими
     */
    encryptFile(fileBuffer, password) {
        try {
            // Генеруємо сіль та IV
            const salt = this.generateSalt();
            const iv = this.generateIV();
            
            // Отримуємо ключ з пароля та солі
            const key = this.deriveKey(password, salt);
            
            // Створюємо шифр
            const cipher = crypto.createCipher(this.algorithm, key, iv);
            
            // Шифруємо дані
            const encrypted = Buffer.concat([
                cipher.update(fileBuffer),
                cipher.final()
            ]);
            
            // Отримуємо authentication tag
            const tag = cipher.getAuthTag();
            
            // Об'єднуємо все разом: salt + iv + tag + encrypted_data
            const encryptedFile = Buffer.concat([salt, iv, tag, encrypted]);
            
            return {
                encryptedData: encryptedFile,
                salt: salt.toString('hex'),
                iv: iv.toString('hex'),
                tag: tag.toString('hex'),
                originalSize: fileBuffer.length,
                encryptedSize: encryptedFile.length
            };
        } catch (error) {
            throw new Error(`Помилка шифрування: ${error.message}`);
        }
    }

    /**
     * Розшифрування файлу
     * @param {Buffer} encryptedBuffer - зашифрований буфер
     * @param {string} password - пароль користувача
     * @returns {Buffer} - розшифрований файл
     */
    decryptFile(encryptedBuffer, password) {
        try {
            // Витягуємо компоненти з зашифрованого файлу
            const salt = encryptedBuffer.slice(0, this.saltLength);
            const iv = encryptedBuffer.slice(this.saltLength, this.saltLength + this.ivLength);
            const tag = encryptedBuffer.slice(this.saltLength + this.ivLength, this.saltLength + this.ivLength + this.tagLength);
            const encryptedData = encryptedBuffer.slice(this.saltLength + this.ivLength + this.tagLength);
            
            // Отримуємо ключ з пароля та солі
            const key = this.deriveKey(password, salt);
            
            // Створюємо дешифр
            const decipher = crypto.createDecipher(this.algorithm, key, iv);
            decipher.setAuthTag(tag);
            
            // Розшифровуємо дані
            const decrypted = Buffer.concat([
                decipher.update(encryptedData),
                decipher.final()
            ]);
            
            return decrypted;
        } catch (error) {
            throw new Error(`Помилка розшифрування: ${error.message}`);
        }
    }

    /**
     * Обчислення чексуми файлу
     */
    calculateChecksum(buffer, algorithm = 'sha256') {
        return crypto.createHash(algorithm).update(buffer).digest('hex');
    }

    /**
     * Генерація безпечного пароля
     */
    generateSecurePassword(length = 32) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
        let password = '';
        
        for (let i = 0; i < length; i++) {
            const randomIndex = crypto.randomInt(0, chars.length);
            password += chars[randomIndex];
        }
        
        return password;
    }

    /**
     * Хешування пароля для зберігання
     */
    hashPassword(password, salt) {
        return crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    }

    /**
     * Валідація пароля
     */
    validatePassword(password, hash, salt) {
        const hashToCompare = this.hashPassword(password, salt);
        return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(hashToCompare, 'hex'));
    }

    /**
     * Генерація ключа шифрування для фронтенду
     */
    generateEncryptionKey() {
        return crypto.randomBytes(32).toString('hex');
    }
}

module.exports = new EncryptionService();