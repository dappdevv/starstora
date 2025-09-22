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

# Добавляем файлы в IPFS Cluster
echo "Adding files to IPFS Cluster..."
CID=$(curl -s -X POST -F "file=@/ui-dist/index.html" "$CLUSTER_API_URL/add" | jq -r '.cid')

if [ -z "$CID" ] || [ "$CID" = "null" ]; then
  echo "Error: Failed to add files to IPFS Cluster"
  exit 1
fi

echo "Files added to IPFS with CID: $CID"

# Публикуем в IPNS
echo "Publishing to IPNS..."
IPNS_RESPONSE=$(curl -s -X POST "$CLUSTER_API_URL/ipns/publish?arg=$CID&key=$IPNS_KEY_NAME")

if [ $? -ne 0 ]; then
  echo "Error: Failed to publish to IPNS"
  exit 1
fi

echo "UI published to IPNS: /ipns/$IPNS_KEY_NAME"
echo "Access the UI at: http://localhost:8080/ipns/$IPNS_KEY_NAME"

# Завершаем работу
exit 0