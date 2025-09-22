# API Сервер

REST API сервер для управления файлами в IPFS Cluster с аутентификацией через Supabase и Ethers.js.

## Структура

```
api/
├── src/
│   ├── index.ts       # Точка входа
│   ├── auth.ts        # Middleware аутентификации
│   └── routes/
│       ├── files.ts   # Маршруты для работы с файлами
│       └── auth.ts    # Маршруты для аутентификации
└── Dockerfile
```

## Технологии

- Node.js
- Express
- TypeScript
- Supabase JS клиент
- Ethers.js