import React, { useState, useEffect } from 'react';
import { 
    File, 
    Folder, 
    Download, 
    Trash2, 
    Edit3, 
    Search, 
    Filter,
    MoreVertical,
    RestoreFromTrash,
    Calendar,
    HardDrive
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { fileApi } from '../services/api';
import FileDownload from './FileDownload';

const FileManager = () => {
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [showDeleted, setShowDeleted] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [showDownloadModal, setShowDownloadModal] = useState(false);
    const [editingFile, setEditingFile] = useState(null);
    const [newFileName, setNewFileName] = useState('');
    const [stats, setStats] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    useEffect(() => {
        loadFiles();
        loadStats();
    }, [currentPage, showDeleted]);

    useEffect(() => {
        if (searchQuery) {
            searchFiles();
        } else {
            loadFiles();
        }
    }, [searchQuery]);

    const loadFiles = async () => {
        try {
            setLoading(true);
            const response = await fileApi.getFiles(currentPage, 20, '', showDeleted);
            setFiles(response.files);
            setTotalPages(response.pagination.totalPages);
        } catch (error) {
            console.error('Помилка завантаження файлів:', error);
            toast.error('Помилка завантаження файлів');
        } finally {
            setLoading(false);
        }
    };

    const searchFiles = async () => {
        try {
            setLoading(true);
            const response = await fileApi.searchFiles(searchQuery);
            setFiles(response.files);
        } catch (error) {
            console.error('Помилка пошуку файлів:', error);
            toast.error('Помилка пошуку файлів');
        } finally {
            setLoading(false);
        }
    };

    const loadStats = async () => {
        try {
            const response = await fileApi.getStorageStats();
            setStats(response.stats);
        } catch (error) {
            console.error('Помилка завантаження статистики:', error);
        }
    };

    const handleDownload = (file) => {
        setSelectedFile(file);
        setShowDownloadModal(true);
    };

    const handleRename = async (fileId) => {
        if (!newFileName.trim()) {
            toast.error('Назва файлу не може бути пустою');
            return;
        }

        try {
            await fileApi.renameFile(fileId, newFileName.trim());
            toast.success('Файл успішно перейменовано');
            setEditingFile(null);
            setNewFileName('');
            loadFiles();
        } catch (error) {
            console.error('Помилка перейменування:', error);
            toast.error('Помилка перейменування файлу');
        }
    };

    const handleDelete = async (fileId) => {
        if (!window.confirm('Ви впевнені, що хочете видалити цей файл?')) {
            return;
        }

        try {
            await fileApi.deleteFile(fileId);
            toast.success('Файл переміщено в корзину');
            loadFiles();
            loadStats();
        } catch (error) {
            console.error('Помилка видалення:', error);
            toast.error('Помилка видалення файлу');
        }
    };

    const handleRestore = async (fileId) => {
        try {
            await fileApi.restoreFile(fileId);
            toast.success('Файл відновлено');
            loadFiles();
            loadStats();
        } catch (error) {
            console.error('Помилка відновлення:', error);
            toast.error('Помилка відновлення файлу');
        }
    };

    const startEdit = (file) => {
        setEditingFile(file.id);
        setNewFileName(file.filename);
    };

    const cancelEdit = () => {
        setEditingFile(null);
        setNewFileName('');
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleString('uk-UA');
    };

    const getFileIcon = (mimeType) => {
        if (mimeType?.startsWith('image/')) return '🖼️';
        if (mimeType?.startsWith('video/')) return '🎥';
        if (mimeType?.startsWith('audio/')) return '🎵';
        if (mimeType?.includes('pdf')) return '📄';
        if (mimeType?.includes('zip') || mimeType?.includes('rar')) return '📦';
        if (mimeType?.includes('text/')) return '📝';
        return '📎';
    };

    return (
        <div className="space-y-6">
            {/* Статистика */}
            {stats && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-blue-600">Всього файлів</p>
                                <p className="text-2xl font-bold text-blue-800">{stats.active_files}</p>
                            </div>
                            <File className="w-8 h-8 text-blue-500" />
                        </div>
                    </div>
                    
                    <div className="bg-green-50 p-4 rounded-lg">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-green-600">Використано</p>
                                <p className="text-2xl font-bold text-green-800">{stats.total_size_gb} ГБ</p>
                            </div>
                            <HardDrive className="w-8 h-8 text-green-500" />
                        </div>
                    </div>
                    
                    <div className="bg-yellow-50 p-4 rounded-lg">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-yellow-600">В корзині</p>
                                <p className="text-2xl font-bold text-yellow-800">{stats.deleted_files}</p>
                            </div>
                            <Trash2 className="w-8 h-8 text-yellow-500" />
                        </div>
                    </div>
                    
                    <div className="bg-purple-50 p-4 rounded-lg">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-purple-600">Середній розмір</p>
                                <p className="text-2xl font-bold text-purple-800">
                                    {stats.active_files > 0 
                                        ? formatFileSize(stats.total_size_bytes / stats.active_files)
                                        : '0 Bytes'
                                    }
                                </p>
                            </div>
                            <Filter className="w-8 h-8 text-purple-500" />
                        </div>
                    </div>
                </div>
            )}

            {/* Панель управління */}
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                {/* Пошук */}
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Пошук файлів..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                {/* Фільтри */}
                <div className="flex items-center space-x-4">
                    <label className="flex items-center space-x-2">
                        <input
                            type="checkbox"
                            checked={showDeleted}
                            onChange={(e) => setShowDeleted(e.target.checked)}
                            className="rounded"
                        />
                        <span className="text-sm text-gray-600">Показати видалені</span>
                    </label>
                </div>
            </div>

            {/* Список файлів */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center">
                        <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                        <p className="mt-2 text-gray-600">Завантажуємо файли...</p>
                    </div>
                ) : files.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">
                        <Folder className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                        <p>
                            {searchQuery 
                                ? `Файли за запитом "${searchQuery}" не знайдено`
                                : 'У вас поки немає файлів'
                            }
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-200">
                        {files.map((file) => (
                            <div key={file.id} className={`p-4 hover:bg-gray-50 ${file.is_deleted ? 'opacity-60' : ''}`}>
                                <div className="flex items-center justify-between">
                                    {/* Інформація про файл */}
                                    <div className="flex items-center space-x-4 flex-1">
                                        <div className="text-2xl">
                                            {getFileIcon(file.mime_type)}
                                        </div>
                                        
                                        <div className="flex-1 min-w-0">
                                            {editingFile === file.id ? (
                                                <div className="flex items-center space-x-2">
                                                    <input
                                                        type="text"
                                                        value={newFileName}
                                                        onChange={(e) => setNewFileName(e.target.value)}
                                                        className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                        onKeyPress={(e) => {
                                                            if (e.key === 'Enter') {
                                                                handleRename(file.id);
                                                            } else if (e.key === 'Escape') {
                                                                cancelEdit();
                                                            }
                                                        }}
                                                        autoFocus
                                                    />
                                                    <button
                                                        onClick={() => handleRename(file.id)}
                                                        className="px-2 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700"
                                                    >
                                                        Зберегти
                                                    </button>
                                                    <button
                                                        onClick={cancelEdit}
                                                        className="px-2 py-1 bg-gray-500 text-white text-xs rounded hover:bg-gray-600"
                                                    >
                                                        Скасувати
                                                    </button>
                                                </div>
                                            ) : (
                                                <>
                                                    <h3 className="font-medium text-gray-900 truncate">
                                                        {file.filename}
                                                        {file.is_deleted && (
                                                            <span className="ml-2 px-2 py-0.5 bg-red-100 text-red-800 text-xs rounded">
                                                                Видалено
                                                            </span>
                                                        )}
                                                    </h3>
                                                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                                                        <span>{formatFileSize(file.size_bytes)}</span>
                                                        <span className="flex items-center">
                                                            <Calendar className="w-4 h-4 mr-1" />
                                                            {formatDate(file.created_at)}
                                                        </span>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Дії */}
                                    <div className="flex items-center space-x-2">
                                        {!file.is_deleted ? (
                                            <>
                                                <button
                                                    onClick={() => handleDownload(file)}
                                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                                                    title="Завантажити"
                                                >
                                                    <Download className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => startEdit(file)}
                                                    className="p-2 text-gray-600 hover:bg-gray-50 rounded"
                                                    title="Перейменувати"
                                                >
                                                    <Edit3 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(file.id)}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded"
                                                    title="Видалити"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                onClick={() => handleRestore(file.id)}
                                                className="p-2 text-green-600 hover:bg-green-50 rounded"
                                                title="Відновити"
                                            >
                                                <RestoreFromTrash className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Пагінація */}
            {totalPages > 1 && (
                <div className="flex justify-center space-x-2">
                    <button
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        className="px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                    >
                        Попередня
                    </button>
                    
                    <span className="px-3 py-2 text-gray-600">
                        Сторінка {currentPage} з {totalPages}
                    </span>
                    
                    <button
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        className="px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                    >
                        Наступна
                    </button>
                </div>
            )}

            {/* Модальне вікно завантаження */}
            {showDownloadModal && selectedFile && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-semibold">Завантаження файлу</h2>
                                <button
                                    onClick={() => setShowDownloadModal(false)}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    ✕
                                </button>
                            </div>
                            
                            <FileDownload
                                file={selectedFile}
                                onDownloadComplete={() => setShowDownloadModal(false)}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FileManager;