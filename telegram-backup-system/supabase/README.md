# Supabase Configuration

## Налаштування

1. Створіть новий проект у [Supabase](https://supabase.com/)
2. Скопіюйте URL та анонімний ключ
3. Встановіть Supabase CLI:
```bash
npm install -g @supabase/cli
```

4. Ініціалізуйте проект:
```bash
supabase init
```

5. Підключіться до вашого проекту:
```bash
supabase link --project-ref YOUR_PROJECT_REF
```

6. Запустіть міграції:
```bash
supabase db push
```

## Змінні Середовища

Створіть `.env` файли з наступними змінними:

### Backend (.env)
```
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_CHANNEL_ID=your_private_channel_id
JWT_SECRET=your_jwt_secret
NODE_ENV=development
PORT=3001
```

### Frontend (.env)
```
REACT_APP_SUPABASE_URL=your_supabase_url
REACT_APP_SUPABASE_ANON_KEY=your_supabase_anon_key
REACT_APP_API_URL=http://localhost:3001
```

## RLS Політики

Row Level Security (RLS) налаштовано для забезпечення того, що:
- Користувачі можуть бачити тільки свої файли
- Користувачі можуть модифікувати тільки свої файли
- Анонімні користувачі не мають доступу до файлів

## API Функції

- `soft_delete_file(file_id)` - м'яке видалення файлу
- `restore_file(file_id)` - відновлення видаленого файлу  
- `get_user_storage_stats()` - статистика використання сховища
- `search_files(search_term, limit)` - пошук файлів з повнотекстовим пошуком