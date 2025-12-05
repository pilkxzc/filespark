const jwt = require('jsonwebtoken');
const { supabase } = require('../config/supabase');

const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                error: 'Токен доступу не надано'
            });
        }

        const token = authHeader.substring(7); // Видаляємо 'Bearer ' з початку

        try {
            // Перевіряємо JWT токен з Supabase
            const { data: user, error } = await supabase.auth.getUser(token);
            
            if (error || !user) {
                return res.status(401).json({
                    error: 'Недійсний токен доступу'
                });
            }

            // Додаємо користувача до request об'єкту
            req.user = user.user;
            next();

        } catch (jwtError) {
            console.error('JWT verification error:', jwtError);
            return res.status(401).json({
                error: 'Недійсний токен доступу'
            });
        }

    } catch (error) {
        console.error('Authentication error:', error);
        return res.status(500).json({
            error: 'Помилка аутентифікації',
            message: error.message
        });
    }
};

module.exports = {
    authenticate
};