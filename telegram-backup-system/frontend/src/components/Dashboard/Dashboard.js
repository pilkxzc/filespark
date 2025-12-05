import React, { useState } from 'react';
import { Tab } from '@headlessui/react';
import { Upload, Files, Settings } from 'lucide-react';
import FileUpload from '../FileUpload';
import FileManager from '../FileManager';

function classNames(...classes) {
    return classes.filter(Boolean).join(' ');
}

const Dashboard = () => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [refreshKey, setRefreshKey] = useState(0);

    const tabs = [
        {
            name: 'Завантажити файли',
            icon: Upload,
            component: FileUpload
        },
        {
            name: 'Мої файли',
            icon: Files,
            component: FileManager
        }
    ];

    const handleUploadComplete = () => {
        // Переключаємося на вкладку "Мої файли" після завантаження
        setSelectedIndex(1);
        // Оновлюємо список файлів
        setRefreshKey(prev => prev + 1);
    };

    return (
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">
                    Telegram Backup System
                </h1>
                <p className="mt-2 text-gray-600">
                    Безпечне зберігання ваших файлів з end-to-end шифруванням
                </p>
            </div>

            <Tab.Group selectedIndex={selectedIndex} onChange={setSelectedIndex}>
                <Tab.List className="flex space-x-1 rounded-xl bg-blue-900/20 p-1 mb-6">
                    {tabs.map((tab, index) => (
                        <Tab
                            key={tab.name}
                            className={({ selected }) =>
                                classNames(
                                    'w-full rounded-lg py-2.5 px-3 text-sm font-medium leading-5',
                                    'ring-white ring-opacity-60 ring-offset-2 ring-offset-blue-400 focus:outline-none focus:ring-2',
                                    selected
                                        ? 'bg-white text-blue-700 shadow'
                                        : 'text-blue-100 hover:bg-white/[0.12] hover:text-white'
                                )
                            }
                        >
                            <div className="flex items-center justify-center space-x-2">
                                <tab.icon className="w-5 h-5" />
                                <span>{tab.name}</span>
                            </div>
                        </Tab>
                    ))}
                </Tab.List>

                <Tab.Panels>
                    <Tab.Panel className="rounded-xl bg-white p-6 shadow-lg">
                        <FileUpload onUploadComplete={handleUploadComplete} />
                    </Tab.Panel>

                    <Tab.Panel className="rounded-xl bg-white p-6 shadow-lg">
                        <FileManager key={refreshKey} />
                    </Tab.Panel>
                </Tab.Panels>
            </Tab.Group>
        </div>
    );
};

export default Dashboard;