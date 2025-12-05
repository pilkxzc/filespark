import React, { useState } from 'react';
import { Download, Lock, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { fileApi } from '../services/api';
import { clientEncryption } from '../utils/encryption';
import fileDownload from 'js-file-download';

const FileDownload = ({ file, onDownloadComplete }) => {
    const [downloading, setDownloading] = useState(false);
    const [password, setPassword] = useState('');
    const [showPasswordInput, setShowPasswordInput] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState(0);
    const [decrypting, setDecrypting] = useState(false);

    const startDownload = () => {
        setShowPasswordInput(true);
    };

    const cancelDownload = () => {
        setShowPasswordInput(false);
        setPassword('');
        setDownloadProgress(0);
    };

    const downloadAndDecrypt = async () => {
        if (!password) {
            toast.error('Введіть пароль для розшифрування файлу');
            return;
        }

        setDownloading(true);
        setDownloadProgress(0);

        try {
            // Показуємо прогрес завантаження
            toast.loading('Завантажуємо зашифрований файл...', { id: 'download' });

            // Завантажуємо зашифрований файл
            const encryptedBlob = await fileApi.downloadFile(
                file.id,
                password,
                (progress) => setDownloadProgress(progress)
            );

            toast.loading('Розшифровуємо файл...', { id: 'download' });
            setDecrypting(true);

            // Конвертуємо blob в ArrayBuffer
            const encryptedArrayBuffer = await encryptedBlob.arrayBuffer();

            // Розшифровуємо файл
            const decryptedArrayBuffer = await clientEncryption.decryptFile(
                encryptedArrayBuffer,
                password
            );

            // Створюємо blob з розшифрованих даних
            const decryptedBlob = new Blob([decryptedArrayBuffer], {
                type: file.mime_type || 'application/octet-stream'
            });

            // Ініціюємо завантаження файлу
            fileDownload(decryptedBlob, file.original_filename || file.filename);

            toast.success('Файл успішно завантажено та розшифровано!', { id: 'download' });

            // Очищуємо стан
            setPassword('');
            setShowPasswordInput(false);
            
            if (onDownloadComplete) {
                onDownloadComplete();
            }

        } catch (error) {
            console.error('Помилка завантаження файлу:', error);
            
            let errorMessage = 'Помилка завантаження файлу';
            
            if (error.message.includes('decrypt')) {
                errorMessage = 'Неправильний пароль або пошкоджений файл';
            } else if (error.message.includes('network') || error.message.includes('timeout')) {
                errorMessage = 'Помилка мережі. Спробуйте ще раз';
            }
            
            toast.error(errorMessage, { id: 'download' });
        } finally {
            setDownloading(false);
            setDecrypting(false);
            setDownloadProgress(0);
        }
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    return (
        <div className="space-y-4">
            {/* Інформація про файл */}
            <div className="p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-lg mb-2">{file.filename}</h3>
                <div className="text-sm text-gray-600 space-y-1">
                    <p><strong>Розмір:</strong> {formatFileSize(file.size_bytes)}</p>
                    <p><strong>Тип:</strong> {file.mime_type || 'Невідомий'}</p>
                    <p><strong>Завантажено:</strong> {new Date(file.created_at).toLocaleString('uk-UA')}</p>
                </div>
            </div>

            {/* Кнопка завантаження */}
            {!showPasswordInput && (
                <button
                    onClick={startDownload}
                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2"
                >
                    <Download className="w-5 h-5" />
                    <span>Завантажити файл</span>
                </button>
            )}

            {/* Поле для пароля */}
            {showPasswordInput && (
                <div className="space-y-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center space-x-2">
                        <Lock className="w-5 h-5 text-blue-600" />
                        <h4 className="text-lg font-semibold text-blue-800">
                            Розшифрування файлу
                        </h4>
                    </div>
                    
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">
                            Пароль для розшифрування:
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Введіть пароль, який використовувався для шифрування"
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            disabled={downloading}
                            onKeyPress={(e) => e.key === 'Enter' && downloadAndDecrypt()}
                        />
                        <p className="text-sm text-blue-700">
                            💡 Введіть той самий пароль, який ви використовували при завантаженні файлу.
                        </p>
                    </div>

                    {/* Прогрес завантаження */}
                    {downloading && (
                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-600">
                                    {decrypting ? 'Розшифрування...' : 'Завантаження...'}
                                </span>
                                <span className="font-medium">
                                    {decrypting ? '⏳' : `${downloadProgress}%`}
                                </span>
                            </div>
                            
                            {!decrypting && (
                                <div className="bg-gray-200 rounded-full h-2">
                                    <div 
                                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                        style={{ width: `${downloadProgress}%` }}
                                    />
                                </div>
                            )}
                            
                            {decrypting && (
                                <div className="bg-gray-200 rounded-full h-2">
                                    <div className="bg-blue-600 h-2 rounded-full animate-pulse w-full" />
                                </div>
                            )}
                        </div>
                    )}

                    {/* Кнопки дій */}
                    <div className="flex space-x-2">
                        <button
                            onClick={downloadAndDecrypt}
                            disabled={downloading || !password}
                            className="flex-1 bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                        >
                            {downloading ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    <span>
                                        {decrypting ? 'Розшифровуємо...' : 'Завантажуємо...'}
                                    </span>
                                </>
                            ) : (
                                <>
                                    <Download className="w-4 h-4" />
                                    <span>Завантажити</span>
                                </>
                            )}
                        </button>
                        
                        <button
                            onClick={cancelDownload}
                            disabled={downloading}
                            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 disabled:opacity-50"
                        >
                            Скасувати
                        </button>
                    </div>
                </div>
            )}

            {/* Попередження про безпеку */}
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start space-x-2">
                    <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-yellow-800">
                        <p className="font-medium">Важливо:</p>
                        <ul className="list-disc list-inside space-y-1 mt-1">
                            <li>Файл розшифровується локально у вашому браузері</li>
                            <li>Пароль не передається на сервер</li>
                            <li>При неправильному паролі файл не буде розшифровано</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FileDownload;