import React, { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, File, X, Lock, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { fileApi } from '../services/api';
import { clientEncryption } from '../utils/encryption';

const FileUpload = ({ onUploadComplete }) => {
    const [files, setFiles] = useState([]);
    const [uploadProgress, setUploadProgress] = useState({});
    const [uploading, setUploading] = useState(false);
    const [password, setPassword] = useState('');
    const [showPasswordInput, setShowPasswordInput] = useState(false);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: handleFileDrop,
        maxSize: 2 * 1024 * 1024 * 1024, // 2GB
        multiple: true,
    });

    function handleFileDrop(acceptedFiles) {
        const newFiles = acceptedFiles.map(file => ({
            id: Math.random().toString(36).substring(7),
            file,
            status: 'waiting', // waiting, encrypting, uploading, completed, error
            error: null
        }));
        
        setFiles(prev => [...prev, ...newFiles]);
        
        if (newFiles.length > 0 && !showPasswordInput) {
            setShowPasswordInput(true);
        }
    }

    const removeFile = (fileId) => {
        setFiles(prev => prev.filter(f => f.id !== fileId));
        if (files.length === 1) {
            setShowPasswordInput(false);
        }
    };

    const generatePassword = () => {
        const newPassword = clientEncryption.generateSecurePassword(24);
        setPassword(newPassword);
        
        // Копіюємо в буфер обміну
        navigator.clipboard.writeText(newPassword);
        toast.success('Пароль згенеровано та скопійовано в буфер обміну!');
    };

    const uploadFiles = async () => {
        if (!password) {
            toast.error('Введіть пароль для шифрування файлів');
            return;
        }

        if (files.length === 0) {
            toast.error('Оберіть файли для завантаження');
            return;
        }

        setUploading(true);
        const failedUploads = [];

        for (const fileItem of files) {
            try {
                // Оновлюємо статус на "шифрування"
                setFiles(prev => prev.map(f => 
                    f.id === fileItem.id 
                        ? { ...f, status: 'encrypting' }
                        : f
                ));

                // Читаємо файл
                const fileBuffer = await readFileAsArrayBuffer(fileItem.file);
                
                // Шифруємо файл
                const encryptionResult = await clientEncryption.encryptFile(fileBuffer, password);
                
                // Обчислюємо чексуму оригінального файлу
                const checksum = await clientEncryption.calculateChecksum(fileBuffer);

                // Оновлюємо статус на "завантаження"
                setFiles(prev => prev.map(f => 
                    f.id === fileItem.id 
                        ? { ...f, status: 'uploading' }
                        : f
                ));

                // Створюємо Blob з зашифрованих даних
                const encryptedBlob = new Blob([encryptionResult.encryptedData], {
                    type: 'application/octet-stream'
                });

                // Підготовлюємо дані для завантаження
                const uploadData = {
                    encryptedData: encryptedBlob,
                    filename: fileItem.file.name,
                    originalFilename: fileItem.file.name,
                    mimeType: fileItem.file.type || 'application/octet-stream',
                    originalSize: fileItem.file.size,
                    encryptedSize: encryptionResult.encryptedSize,
                    salt: encryptionResult.salt,
                    checksum: checksum
                };

                // Завантажуємо файл
                await fileApi.uploadFile(uploadData, (progress) => {
                    setUploadProgress(prev => ({
                        ...prev,
                        [fileItem.id]: progress
                    }));
                });

                // Позначаємо як завершено
                setFiles(prev => prev.map(f => 
                    f.id === fileItem.id 
                        ? { ...f, status: 'completed' }
                        : f
                ));

                toast.success(`Файл "${fileItem.file.name}" успішно завантажено!`);

            } catch (error) {
                console.error('Помилка завантаження файлу:', error);
                
                setFiles(prev => prev.map(f => 
                    f.id === fileItem.id 
                        ? { ...f, status: 'error', error: error.message }
                        : f
                ));

                failedUploads.push(fileItem.file.name);
                toast.error(`Помилка завантаження "${fileItem.file.name}": ${error.message}`);
            }
        }

        setUploading(false);
        
        if (failedUploads.length === 0) {
            // Всі файли завантажились успішно
            toast.success('Всі файли успішно завантажено!');
            setFiles([]);
            setPassword('');
            setShowPasswordInput(false);
            
            if (onUploadComplete) {
                onUploadComplete();
            }
        } else {
            toast.error(`Не вдалось завантажити ${failedUploads.length} файл(ів)`);
        }
    };

    const readFileAsArrayBuffer = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsArrayBuffer(file);
        });
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'waiting':
                return <File className="w-5 h-5 text-gray-500" />;
            case 'encrypting':
                return <Lock className="w-5 h-5 text-blue-500 animate-pulse" />;
            case 'uploading':
                return <Upload className="w-5 h-5 text-green-500 animate-pulse" />;
            case 'completed':
                return <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs">✓</span>
                </div>;
            case 'error':
                return <AlertCircle className="w-5 h-5 text-red-500" />;
            default:
                return <File className="w-5 h-5 text-gray-500" />;
        }
    };

    const getStatusText = (status, error) => {
        switch (status) {
            case 'waiting':
                return 'Очікує завантаження';
            case 'encrypting':
                return 'Шифрування...';
            case 'uploading':
                return 'Завантаження...';
            case 'completed':
                return 'Завантажено';
            case 'error':
                return `Помилка: ${error}`;
            default:
                return 'Невідомий статус';
        }
    };

    return (
        <div className="space-y-6">
            {/* Drag & Drop область */}
            <div
                {...getRootProps()}
                className={`
                    border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
                    ${isDragActive 
                        ? 'border-blue-400 bg-blue-50' 
                        : 'border-gray-300 hover:border-gray-400'
                    }
                `}
            >
                <input {...getInputProps()} />
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                
                {isDragActive ? (
                    <p className="text-blue-600">Перетягніть файли сюди...</p>
                ) : (
                    <div>
                        <p className="text-gray-600 mb-2">
                            Перетягніть файли сюди або клікніть для вибору
                        </p>
                        <p className="text-sm text-gray-500">
                            Максимальний розмір файлу: 2 ГБ
                        </p>
                    </div>
                )}
            </div>

            {/* Список файлів */}
            {files.length > 0 && (
                <div className="space-y-2">
                    <h3 className="text-lg font-semibold">Обрані файли:</h3>
                    
                    {files.map((fileItem) => (
                        <div key={fileItem.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center space-x-3 flex-1">
                                {getStatusIcon(fileItem.status)}
                                
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-gray-900 truncate">
                                        {fileItem.file.name}
                                    </p>
                                    <div className="flex items-center space-x-4">
                                        <p className="text-sm text-gray-500">
                                            {formatFileSize(fileItem.file.size)}
                                        </p>
                                        <p className="text-sm text-gray-500">
                                            {getStatusText(fileItem.status, fileItem.error)}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Прогрес завантаження */}
                            {fileItem.status === 'uploading' && uploadProgress[fileItem.id] && (
                                <div className="w-24 mr-3">
                                    <div className="bg-gray-200 rounded-full h-2">
                                        <div 
                                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                            style={{ width: `${uploadProgress[fileItem.id]}%` }}
                                        />
                                    </div>
                                    <p className="text-xs text-gray-500 text-center mt-1">
                                        {uploadProgress[fileItem.id]}%
                                    </p>
                                </div>
                            )}

                            {/* Кнопка видалення */}
                            {fileItem.status !== 'uploading' && (
                                <button
                                    onClick={() => removeFile(fileItem.id)}
                                    className="text-gray-400 hover:text-red-500"
                                    disabled={uploading}
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Поле для пароля */}
            {showPasswordInput && (
                <div className="space-y-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-center space-x-2">
                        <Lock className="w-5 h-5 text-yellow-600" />
                        <h4 className="text-lg font-semibold text-yellow-800">
                            Шифрування файлів
                        </h4>
                    </div>
                    
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">
                            Пароль для шифрування:
                        </label>
                        <div className="flex space-x-2">
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Введіть безпечний пароль"
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                disabled={uploading}
                            />
                            <button
                                onClick={generatePassword}
                                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                                disabled={uploading}
                            >
                                Генерувати
                            </button>
                        </div>
                        <p className="text-sm text-yellow-700">
                            ⚠️ Запам'ятайте цей пароль! Без нього ви не зможете розшифрувати файли.
                        </p>
                    </div>
                </div>
            )}

            {/* Кнопка завантаження */}
            {files.length > 0 && (
                <button
                    onClick={uploadFiles}
                    disabled={uploading || !password}
                    className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {uploading ? 'Завантажуємо...' : `Завантажити ${files.length} файл(ів)`}
                </button>
            )}
        </div>
    );
};

export default FileUpload;