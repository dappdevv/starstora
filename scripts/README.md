# Скрипты

В этой директории находятся вспомогательные скрипты для автоматизации различных задач.

## Скрипты

### generate-env.js

Скрипт для быстрой генерации environment variables. Создает файл `.env.generated` случайными значениями всех необходимых переменных.

**Использование:**
```bash
node scripts/generate-env.js
```

После запуска скрипта будет создан файл `.env.generated` с примерно такими значениями:
```
SUPABASE_DB_PASSWORD=generated_password
SUPABASE_ANON_KEY=generated_key
CLUSTER_SECRET=generated_base64_secret
IPNS_KEY_NAME=tac-mvp-ui-generated_suffix
JWT_SECRET=generated_jwt_secret
```

Для использования сгенерированных значений, скопируйте файл в `.env`:
```bash
cp .env.generated .env
```

Затем отредактируйте значения при необходимости.

### publish-ui-to-ipfs.sh

Скрипт для публикации Svelte UI в IPFS Cluster и IPNS. Используется в Docker контейнере `ui-builder` для автоматической публикации UI при сборке.