# REST API для управления файлами в IPFS Cluster

## Обзор

API предоставляет функции для загрузки, получения списка, скачивания и удаления файлов в IPFS Cluster с аутентификацией через Ethereum кошелек.

## Аутентификация

Все endpoints, кроме `/auth/login`, требуют аутентификации. Токен должен передаваться в заголовке `Authorization: Bearer <token>`.

## Endpoints

### POST /upload

Загрузка файла в IPFS Cluster.

**Request:**
- Method: POST
- Headers: 
  - Authorization: Bearer `<token>`
  - Content-Type: multipart/form-data
- Body: файл в поле `file`

**Response:**
```json
{
  "cid": "Qm...",
  "url": "/ipfs/Qm..."
}
```

### GET /files

Получение списка файлов пользователя.

**Request:**
- Method: GET
- Headers: Authorization: Bearer `<token>`

**Response:**
```json
[
  {
    "cid": "Qm...",
    "size": 12345,
    "created_at": "2023-01-01T00:00:00Z"
  }
]
```

### GET /file/:cid

Получение файла по CID.

**Request:**
- Method: GET
- Headers: Authorization: Bearer `<token>`

**Response:**
- Content-Type: соответствует типу файла
- Body: содержимое файла

### DELETE /file/:cid

Удаление файла по CID.

**Request:**
- Method: DELETE
- Headers: Authorization: Bearer `<token>`

**Response:**
```json
{
  "success": true
}
```

## Обработка ошибок

API возвращает стандартные HTTP коды ошибок:
- 400 - Некорректный запрос
- 401 - Неавторизован
- 404 - Файл не найден
- 500 - Внутренняя ошибка сервера

## Форматы данных

Все данные передаются в формате JSON, кроме файлов, которые передаются как multipart/form-data.