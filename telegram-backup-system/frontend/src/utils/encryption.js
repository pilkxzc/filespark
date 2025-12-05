// Client-side encryption utilities
class ClientEncryption {
    constructor() {
        this.algorithm = 'AES-GCM';
        this.keyLength = 256;
        this.ivLength = 12;
    }

    async deriveKey(password, salt, iterations = 100000) {
        const encoder = new TextEncoder();
        const passwordBuffer = encoder.encode(password);
        
        const baseKey = await crypto.subtle.importKey(
            'raw',
            passwordBuffer,
            'PBKDF2',
            false,
            ['deriveBits', 'deriveKey']
        );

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

    generateSalt() {
        return crypto.getRandomValues(new Uint8Array(32));
    }

    generateIV() {
        return crypto.getRandomValues(new Uint8Array(this.ivLength));
    }

    async encryptFile(fileBuffer, password) {
        const salt = this.generateSalt();
        const iv = this.generateIV();
        
        const key = await this.deriveKey(password, salt);
        
        const encryptedBuffer = await crypto.subtle.encrypt(
            {
                name: this.algorithm,
                iv: iv
            },
            key,
            fileBuffer
        );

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
    }

    async decryptFile(encryptedBuffer, password) {
        const salt = encryptedBuffer.slice(0, 32);
        const iv = encryptedBuffer.slice(32, 32 + this.ivLength);
        const encryptedData = encryptedBuffer.slice(32 + this.ivLength);

        const key = await this.deriveKey(password, salt);

        const decryptedBuffer = await crypto.subtle.decrypt(
            {
                name: this.algorithm,
                iv: iv
            },
            key,
            encryptedData
        );

        return decryptedBuffer;
    }

    async calculateChecksum(buffer) {
        const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
        return this.arrayBufferToHex(new Uint8Array(hashBuffer));
    }

    arrayBufferToHex(buffer) {
        return Array.from(new Uint8Array(buffer))
            .map(byte => byte.toString(16).padStart(2, '0'))
            .join('');
    }

    hexToArrayBuffer(hex) {
        const bytes = new Uint8Array(hex.length / 2);
        for (let i = 0; i < hex.length; i += 2) {
            bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
        }
        return bytes.buffer;
    }

    generateSecurePassword(length = 32) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
        let password = '';
        const randomArray = crypto.getRandomValues(new Uint8Array(length));
        
        for (let i = 0; i < length; i++) {
            password += chars[randomArray[i] % chars.length];
        }
        
        return password;
    }

    isSupported() {
        return (
            typeof crypto !== 'undefined' &&
            typeof crypto.subtle !== 'undefined' &&
            typeof crypto.getRandomValues !== 'undefined'
        );
    }
}

export const clientEncryption = new ClientEncryption();