// Client-side encryption utilities for the browser
class ClientEncryption {
    constructor() {
        this.algorithm = 'AES-GCM';
        this.keyLength = 256;
        this.ivLength = 12; // Рекомендується для GCM
    }

    /**
     * Генерація ключа з пароля користувача
     */
    async deriveKey(password, salt, iterations = 100000) {
        const encoder = new TextEncoder();
        const passwordBuffer = encoder.encode(password);
        
        // Імпортуємо пароль як ключ для PBKDF2
        const baseKey = await crypto.subtle.importKey(
            'raw',
            passwordBuffer,
            'PBKDF2',
            false,
            ['deriveBits', 'deriveKey']
        );

        // Генеруємо ключ
        return await crypto.subtle.deriveKey(
            {
                name: 'PBKDF2',
                salt: salt,
                iterations: iterations,
                hash: 'SHA-256'
            },
            baseKey,
            {
                name: this.algorithm,
                length: this.keyLength
            },
            true,
            ['encrypt', 'decrypt']
        );
    }

    /**
     * Генерація випадкової солі
     */
    generateSalt() {
        return crypto.getRandomValues(new Uint8Array(32));
    }

    /**
     * Генерація випадкового IV
     */
    generateIV() {
        return crypto.getRandomValues(new Uint8Array(this.ivLength));
    }

    /**
     * Шифрування файлу в браузері
     */
    async encryptFile(fileBuffer, password) {
        try {
            const salt = this.generateSalt();
            const iv = this.generateIV();
            
            // Отримуємо ключ
            const key = await this.deriveKey(password, salt);
            
            // Шифруємо дані
            const encryptedBuffer = await crypto.subtle.encrypt(
                {
                    name: this.algorithm,
                    iv: iv
                },
                key,
                fileBuffer
            );

            // Об'єднуємо salt + iv + encrypted_data
            const result = new Uint8Array(salt.length + iv.length + encryptedBuffer.byteLength);
            result.set(salt, 0);
            result.set(iv, salt.length);
            result.set(new Uint8Array(encryptedBuffer), salt.length + iv.length);

            return {
                encryptedData: result,
                salt: this.arrayBufferToHex(salt),
                iv: this.arrayBufferToHex(iv),
                originalSize: fileBuffer.byteLength,
                encryptedSize: result.length
            };
        } catch (error) {
            throw new Error(`Помилка шифрування: ${error.message}`);
        }
    }

    /**
     * Розшифрування файлу в браузері
     */
    async decryptFile(encryptedBuffer, password) {
        try {
            // Витягуємо компоненти
            const salt = encryptedBuffer.slice(0, 32);
            const iv = encryptedBuffer.slice(32, 32 + this.ivLength);
            const encryptedData = encryptedBuffer.slice(32 + this.ivLength);

            // Отримуємо ключ
            const key = await this.deriveKey(password, salt);

            // Розшифровуємо
            const decryptedBuffer = await crypto.subtle.decrypt(
                {
                    name: this.algorithm,
                    iv: iv
                },
                key,
                encryptedData
            );

            return decryptedBuffer;
        } catch (error) {
            throw new Error(`Помилка розшифрування: ${error.message}`);
        }
    }

    /**
     * Обчислення хешу файлу
     */
    async calculateChecksum(buffer) {
        const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
        return this.arrayBufferToHex(new Uint8Array(hashBuffer));
    }

    /**
     * Конвертація ArrayBuffer в hex string
     */
    arrayBufferToHex(buffer) {
        return Array.from(new Uint8Array(buffer))
            .map(byte => byte.toString(16).padStart(2, '0'))
            .join('');
    }

    /**
     * Конвертація hex string в ArrayBuffer
     */
    hexToArrayBuffer(hex) {
        const bytes = new Uint8Array(hex.length / 2);
        for (let i = 0; i < hex.length; i += 2) {
            bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
        }
        return bytes.buffer;
    }

    /**
     * Генерація безпечного пароля
     */
    generateSecurePassword(length = 32) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
        let password = '';
        const randomArray = crypto.getRandomValues(new Uint8Array(length));
        
        for (let i = 0; i < length; i++) {
            password += chars[randomArray[i] % chars.length];
        }
        
        return password;
    }

    /**
     * Перевірка підтримки Web Crypto API
     */
    isSupported() {
        return (
            typeof crypto !== 'undefined' &&
            typeof crypto.subtle !== 'undefined' &&
            typeof crypto.getRandomValues !== 'undefined'
        );
    }
}

// Експортуємо для використання в браузері та Node.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ClientEncryption;
} else if (typeof window !== 'undefined') {
    window.ClientEncryption = ClientEncryption;
}