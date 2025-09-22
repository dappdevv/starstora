# Пример файла конфигурации .env

Этот файл содержит примеры переменных окружения, необходимых для работы приложения. Скопируйте этот файл в `.env` и заполните актуальными значениями.

## Supabase

```env
# Пароль для базы данных Supabase
SUPABASE_DB_PASSWORD=your_strong_password

# Анонимный ключ для доступа к Supabase API
SUPABASE_ANON_KEY=your_anon_key_from_supabase
```

## IPFS Cluster

```env
# Секретный ключ для IPFS Cluster (32 байта в формате base64)
CLUSTER_SECRET=your_32_byte_base64_secret_here
```

## IPNS

```env
# Имя ключа для публикации UI в IPNS
IPNS_KEY_NAME=tac-mvp-ui
```

## Аутентификация через кошелек

```env
# Секрет для генерации JWT сессий
JWT_SECRET=your_jwt_secret_for_sessions