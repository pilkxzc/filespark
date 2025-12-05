import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { LogOut, User, Shield } from 'lucide-react';
import { toast } from 'react-hot-toast';

const Layout = ({ children }) => {
    const { user, signOut } = useAuth();

    const handleSignOut = async () => {
        try {
            await signOut();
            toast.success('Ви вийшли з системи');
        } catch (error) {
            toast.error('Помилка виходу з системи');
        }
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white shadow-sm border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center py-4">
                        {/* Logo */}
                        <div className="flex items-center space-x-2">
                            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                                <Shield className="w-5 h-5 text-white" />
                            </div>
                            <h1 className="text-xl font-bold text-gray-900">
                                Telegram Backup
                            </h1>
                        </div>

                        {/* User menu */}
                        <div className="flex items-center space-x-4">
                            <div className="flex items-center space-x-2">
                                <User className="w-5 h-5 text-gray-400" />
                                <span className="text-sm text-gray-700">
                                    {user?.email}
                                </span>
                            </div>
                            
                            <button
                                onClick={handleSignOut}
                                className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            >
                                <LogOut className="w-4 h-4" />
                                <span>Вийти</span>
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main content */}
            <main>
                {children}
            </main>

            {/* Footer */}
            <footer className="bg-white border-t border-gray-200 mt-12">
                <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
                    <div className="text-center text-sm text-gray-500">
                        <p>
                            © 2024 Telegram Backup System. 
                            Всі файли шифруються локально перед завантаженням.
                        </p>
                        <p className="mt-1">
                            🔒 End-to-End шифрування • 📱 Telegram Storage • ⚡ Швидкий доступ
                        </p>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default Layout;