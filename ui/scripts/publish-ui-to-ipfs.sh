#!/bin/sh

# Скрипт для публикации Svelte UI в IPFS Cluster и IPNS

echo "Publishing UI to IPFS Cluster..."

# Проверяем, что директория с собранными файлами существует
if [ ! -d "/ui-dist" ]; then
  echo "Error: /ui-dist directory not found"
  exit 1
fi

# Проверяем наличие необходимых переменных окружения
if [ -z "$CLUSTER_API_URL" ]; then
  echo "Error: CLUSTER_API_URL environment variable is not set"
  exit 1
fi

if [ -z "$IPNS_KEY_NAME" ]; then
  echo "Error: IPNS_KEY_NAME environment variable is not set"
  exit 1
fi

# Проверяем наличие утилиты curl
if ! command -v curl >/dev/null 2>&1; then
  echo "Error: curl is not installed"
  exit 1
fi

# Добавляем файлы в IPFS Cluster
echo "Adding files to IPFS Cluster..."
# Используем простой способ добавления файлов без jq
RESPONSE=$(curl -s -X POST -H "Content-Type: multipart/form-data" -F "file=@/ui-dist/index.html" "$CLUSTER_API_URL/add")

# Проверяем, что ответ не пустой
if [ -z "$RESPONSE" ]; then
  echo "Error: Empty response from IPFS Cluster"
  exit 1
fi

# Извлекаем CID из ответа (предполагаем, что он в формате JSON)
CID=$(echo "$RESPONSE" | grep -o '"cid":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$CID" ]; then
  echo "Error: Failed to extract CID from IPFS Cluster response"
  echo "Response: $RESPONSE"
  exit 1
fi

echo "Files added to IPFS with CID: $CID"

# Публикуем в IPNS
echo "Publishing to IPNS..."
IPNS_RESPONSE=$(curl -s -X POST "$CLUSTER_API_URL/ipns/publish?arg=$CID&key=$IPNS_KEY_NAME")

# Проверяем результат публикации в IPNS
if [ $? -ne 0 ]; then
  echo "Error: Failed to publish to IPNS"
  echo "Response: $IPNS_RESPONSE"
  exit 1
fi

echo "UI published to IPNS: /ipns/$IPNS_KEY_NAME"
echo "Access the UI at: http://localhost:8080/ipns/$IPNS_KEY_NAME"

# Завершаем работу
exit 0