import React from 'react';

const LoadingSpinner = ({ size = 'default', text = 'Завантаження...' }) => {
    const sizeClasses = {
        small: 'w-4 h-4',
        default: 'w-8 h-8',
        large: 'w-12 h-12'
    };

    return (
        <div className="flex flex-col items-center justify-center p-4">
            <div className={`border-4 border-blue-600 border-t-transparent rounded-full animate-spin ${sizeClasses[size]}`}></div>
            {text && (
                <p className="mt-2 text-gray-600 text-sm">{text}</p>
            )}
        </div>
    );
};

export default LoadingSpinner;