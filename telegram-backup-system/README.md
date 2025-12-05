# Telegram Backup System 🚀

Повноцінний веб-сайт для резервного копіювання файлів з використанням Telegram як сховища та Supabase для управління користувачами.

## 🏗️ Архітектура

### Ключові Компоненти:
- **Frontend**: React з клієнтським шифруванням
- **Backend**: Node.js API сервер
- **Storage**: Telegram Bot API (до 2 ГБ на файл)
- **Database**: Supabase (PostgreSQL + Auth)
- **Encryption**: End-to-End шифрування (AES-256)

## 📋 Процеси

### 1. Завантаження Файлу ⬆️

1. **Клієнтське шифрування**: Файл шифрується в браузері користувача
2. **Відправка на бекенд**: Зашифрований файл передається на наш сервер
3. **Telegram upload**: Бекенд завантажує файл у приватний Telegram канал
4. **Збереження метаданих**: File ID та метадані зберігаються в Supabase

### 2. Скачування Файлу ⬇️

1. **Запит метаданих**: Отримання Telegram file_id з Supabase
2. **Запит до Telegram**: Отримання прямого посилання на файл
3. **Стрімінг**: Потокова передача зашифрованого файлу
4. **Розшифрування**: Файл розшифровується в браузері

### 3. Керування Файлами

- **Перегляд**: Швидкі SQL запити до Supabase
- **Перейменування**: Оновлення метаданих без зміни файлу
- **Видалення**: М'яке видалення з можливістю відновлення

## 🗄️ Схема База Даних

### Таблиця `files`
```sql
- id: UUID (Primary Key)
- user_id: UUID (Foreign Key до auth.users)
- filename: TEXT
- size_bytes: BIGINT
- mime_type: TEXT
- telegram_file_id: TEXT (ключовий ідентифікатор)
- encryption_salt: TEXT
- created_at: TIMESTAMPTZ
- is_deleted: BOOLEAN
```

## 🚀 Запуск Проекту

### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm start
```

## 🔒 Безпека

- End-to-End шифрування файлів
- Безпечне зберігання ключів шифрування
- Аутентифікація через Supabase
- Приватні Telegram канали для сховища

## 📁 Структура Проекту

```
telegram-backup-system/
├── backend/              # Node.js API сервер
├── frontend/             # React додаток
├── supabase/            # База даних та міграції
└── docs/                # Документація
```