const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabase');

/**
 * POST /api/auth/register
 * Реєстрація нового користувача
 */
router.post('/register', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                error: 'Email та пароль є обов\'язковими'
            });
        }

        const { data, error } = await supabase.auth.signUp({
            email,
            password,
        });

        if (error) {
            return res.status(400).json({
                error: error.message
            });
        }

        res.json({
            success: true,
            message: 'Користувач успішно зареєстрований. Перевірте email для підтвердження.',
            user: data.user
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            error: 'Помилка реєстрації',
            message: error.message
        });
    }
});

/**
 * POST /api/auth/login
 * Авторизація користувача
 */
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                error: 'Email та пароль є обов\'язковими'
            });
        }

        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            return res.status(401).json({
                error: error.message
            });
        }

        res.json({
            success: true,
            message: 'Успішна авторизація',
            user: data.user,
            session: data.session
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            error: 'Помилка авторизації',
            message: error.message
        });
    }
});

/**
 * GET /api/auth/profile
 * Отримання профілю користувача
 */
router.get('/profile', async (req, res) => {
    try {
        // Цей маршрут захищений middleware authenticate
        res.json({
            success: true,
            user: req.user
        });

    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({
            error: 'Помилка отримання профілю',
            message: error.message
        });
    }
});

/**
 * POST /api/auth/logout
 * Вихід з системи
 */
router.post('/logout', async (req, res) => {
    try {
        const { error } = await supabase.auth.signOut();

        if (error) {
            return res.status(400).json({
                error: error.message
            });
        }

        res.json({
            success: true,
            message: 'Успішний вихід з системи'
        });

    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            error: 'Помилка виходу з системи',
            message: error.message
        });
    }
});

module.exports = router;