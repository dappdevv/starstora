# TAC IPFS MVP

Минимально простой и рабочий вариант REST API для управления файлами в IPFS Cluster, сервер завёрнут в докер вместе с IPFS Cluster и Supabase, для простого и быстрого запуска на удалённом сервере VPS. Аутентификация через Supabase Auth через кошелёк Ethers.js с помощью подписи сообщения. Перед разворачиванием докер контейнеров необходимо настроить всего один файл конфигурации со всеми необходимыми ENV переменными. UI REST API сервера максимально простой, написан на Svelte статичный SPA, который при развёртывании добавляется в IPFS Cluster и доступен через IPNS. Все пути в приложении относительные для доступности приложения в IPFS.

## Структура проекта

```
tac-ipfs-mvp/
├── .env                    # Файл конфигурации
├── docker-compose.yml      # Один файл для запуска всего
├── api/                    # REST API сервер
│   ├── src/                # Исходный код сервера
│   │   ├── index.ts        # Точка входа
│   │   ├── auth.ts         # Middleware аутентификации
│   │   ├── routes/         # Маршруты API
│   │   └── middleware/     # Промежуточное ПО
│   ├── Dockerfile          # Docker файл для API
│   └── package.json        # Зависимости API
├── ui/                     # Svelte SPA
│   ├── src/                # Исходный код UI
│   │   ├── App.svelte      # Корневой компонент
│   │   └── main.ts         # Точка входа
│   ├── Dockerfile          # Docker файл для UI
│   ├── vite.config.ts      # Конфигурация Vite
│   └── package.json        # Зависимости UI
└── scripts/                # Вспомогательные скрипты
    └── publish-ui-to-ipfs.sh  # Скрипт публикации UI в IPFS
```

## Быстрый старт

1. Скопируйте `.env.example` в `.env` и заполните переменные:
   ```bash
   cp .env.example .env
   ```

2. Отредактируйте `.env` файл, заполнив все необходимые переменные:
   - `SUPABASE_DB_PASSWORD` - пароль для базы данных Supabase
   - `SUPABASE_ANON_KEY` - анонимный ключ для доступа к Supabase API
   - `CLUSTER_SECRET` - секретный ключ для IPFS Cluster (32 байта в формате base64)
   - `IPNS_KEY_NAME` - имя ключа для публикации UI в IPNS
   - `JWT_SECRET` - секрет для генерации JWT сессий

3. Запустите приложение:
   ```bash
   docker-compose up -d
   ```

4. Через 30 секунд UI будет доступен по адресу:
   `http://localhost:8080/ipns/your-ipns-key-name`

## Технический стек

- **Backend**: Node.js (Express) + TypeScript
- **Аутентификация**: Supabase Auth + Ethers.js
- **Хранение файлов**: IPFS Cluster
- **Frontend**: Svelte (SPA)
- **Контейнеризация**: Docker Compose

## Разработка

### API сервер

API сервер реализован на Node.js с использованием Express и TypeScript. Он предоставляет REST API для управления файлами в IPFS Cluster с аутентификацией через Ethereum кошелек.

Основные endpoints:
- `POST /auth/login` - аутентификация через подпись кошелька
- `POST /files/upload` - загрузка файла в IPFS
- `GET /files` - получение списка файлов пользователя
- `GET /files/:cid` - скачивание файла по CID
- `DELETE /files/:cid` - удаление файла по CID

### Svelte UI

Svelte UI - это статическое одностраничное приложение, которое взаимодействует с API сервером. Все пути в приложении относительные для корректной работы в IPFS.

Основные функции:
- Подключение кошелька Ethereum (MetaMask)
- Аутентификация через подпись сообщения
- Загрузка файлов в IPFS
- Просмотр списка файлов
- Скачивание и удаление файлов

### Docker Compose

Docker Compose конфигурация включает все необходимые сервисы:
- Supabase (база данных и аутентификация)
- IPFS Cluster (распределенное хранение файлов)
- API сервер (Node.js приложение)
- UI Builder (сервис для сборки и публикации фронтенда)

## Лицензия

MIT