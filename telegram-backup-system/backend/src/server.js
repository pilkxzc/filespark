const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const fileRoutes = require('./routes/files');
const telegramRoutes = require('./routes/telegram');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { authenticate } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(compression());
app.use(morgan('combined'));

// CORS налаштування
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    optionsSuccessStatus: 200
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 хвилин
    max: 100, // Максимум 100 запитів на IP за вікно
    message: 'Забагато запитів з цього IP, спробуйте пізніше.'
});
app.use(limiter);

// File upload rate limiting (більш обмежений)
const uploadLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 година
    max: 10, // Максимум 10 завантажень на IP за годину
    message: 'Ліміт завантажень перевищено, спробуйте пізніше.'
});

// Парсинг JSON та form-data
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        version: process.env.npm_package_version || '1.0.0'
    });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/files', authenticate, fileRoutes);
app.use('/api/telegram', authenticate, uploadLimiter, telegramRoutes);

// Статичні файли (якщо потрібно)
app.use('/uploads', express.static('uploads'));

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM отримано, закриваю HTTP сервер...');
    server.close(() => {
        console.log('HTTP сервер закрито.');
        process.exit(0);
    });
});

const server = app.listen(PORT, () => {
    console.log(`🚀 Сервер запущено на порті ${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📱 Telegram Bot: ${process.env.TELEGRAM_BOT_TOKEN ? '✅ Налаштовано' : '❌ Не налаштовано'}`);
    console.log(`🗄️ Supabase: ${process.env.SUPABASE_URL ? '✅ Підключено' : '❌ Не підключено'}`);
});

module.exports = app;