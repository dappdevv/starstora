Отлично! Вот **детальный план разработки MVP** — минимального, но полностью рабочего проекта, который соответствует всем вашим требованиям:

---

# 🚀 План разработки MVP: REST API + IPFS Cluster + Supabase Auth + Svelte UI

> **Цель MVP**: Простое, быстрое и надежное развертывание на VPS через Docker.  
> **Стек**: Node.js (Express/Hono) + IPFS Cluster + Supabase + Svelte (SPA) + Ethers.js Auth.  
> **Ключевая фича**: Один конфиг-файл `.env` — и всё работает.

---

## 🎯 Этап 0: Определение MVP Scope (1 день)

### Что входит в MVP:
✅ REST API для управления файлами в IPFS Cluster:  
- `POST /upload` — загрузить файл  
- `GET /files` — список файлов пользователя  
- `GET /file/:cid` — получить файл по CID  
- `DELETE /file/:cid` — удалить файл  

✅ Аутентификация через **подпись кошелька Ethers.js + Supabase Auth**.  
✅ UI: Простое SPA на **Svelte**, статично, все пути относительные — работает в IPFS.  
✅ Все компоненты в **одном docker-compose.yml**.  
✅ Один файл конфигурации — `.env` — содержит все переменные.  
✅ При первом запуске — UI SPA автоматически добавляется в IPFS Cluster и публикуется через IPNS.

---

## 📁 Этап 1: Структура проекта и подготовка (1 день)

```
tac-ipfs-mvp/
├── .env.example           # Шаблон конфига
├── docker-compose.yml     # Один файл для запуска всего
├── api/                   # REST API сервер
│   ├── src/
│   │   ├── index.ts       # Express/Hono сервер
│   │   ├── auth.ts        # Middleware Supabase + Ethers
│   │   └── routes/
│   └── Dockerfile
├── ui/                    # Svelte SPA
│   ├── src/
│   │   ├── App.svelte
│   │   └── lib/
│   ├── Dockerfile         # Сборка и авто-деплой в IPFS
│   └── vite.config.js     # base: './' — для IPFS!
├── scripts/
│   └── publish-ui-to-ipfs.sh  # Скрипт публикации UI в IPFS → IPNS
└── README.md
```

---

## 🐳 Этап 2: Docker Compose и Единый .env (2 дня)

### `docker-compose.yml`
```yaml
version: '3.8'

services:
  # 1. Supabase (локальная база + Auth)
  supabase:
    image: supabase/postgres:15.1.0.89
    ports:
      - "5432:5432"
    environment:
      POSTGRES_PASSWORD: ${SUPABASE_DB_PASSWORD}
      POSTGRES_DB: postgres

  kong:
    image: supabase/kong:2.8.1
    depends_on:
      - supabase
    ports:
      - "8000:8000"  # API Gateway
    environment:
      KONG_DATABASE: postgres
      KONG_PG_HOST: supabase
      KONG_DECLARATIVE_CONFIG: /etc/kong/kong.yml

  # 2. IPFS Cluster
  ipfs-cluster:
    image: ipfscluster/ipfs-cluster:latest
    ports:
      - "9094:9094"   # Cluster HTTP API
      - "9096:9096"   # Cluster IPFS Proxy
    volumes:
      - ./cluster-data:/data
    environment:
      - CLUSTER_SECRET=${CLUSTER_SECRET}

  # 3. REST API Server (Node.js)
  api-server:
    build: ./api
    ports:
      - "3000:3000"
    depends_on:
      - supabase
      - ipfs-cluster
    environment:
      - SUPABASE_URL=http://kong:8000
      - SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}
      - CLUSTER_API_URL=http://ipfs-cluster:9094
      - IPNS_KEY_NAME=${IPNS_KEY_NAME}

  # 4. Svelte UI (сборка + авто-деплой в IPFS)
  ui-builder:
    build: ./ui
    depends_on:
      - api-server
      - ipfs-cluster
    environment:
      - CLUSTER_API_URL=http://ipfs-cluster:9094
      - IPNS_KEY_NAME=${IPNS_KEY_NAME}
```

### `.env.example`
```env
# Supabase
SUPABASE_DB_PASSWORD=your_strong_password
SUPABASE_ANON_KEY=your_anon_key_from_supabase

# IPFS Cluster
CLUSTER_SECRET=your_32_byte_base64_secret_here

# IPNS
IPNS_KEY_NAME=tac-mvp-ui

# Wallet Auth
JWT_SECRET=your_jwt_secret_for_sessions
```

> 💡 При развертывании на VPS — просто копируем `.env.example` → `.env`, заполняем значения — и запускаем `docker-compose up -d`.

---

## 🔐 Этап 3: Аутентификация через Supabase + Ethers.js (3 дня)

### Как это работает:
1. Фронтенд генерирует сообщение: `"Sign to login: ${Date.now()}"`
2. Пользователь подписывает его через `ethers.js`.
3. Отправляет `{ address, signature, message }` на `/auth/login`.
4. Бэкенд проверяет подпись → если валидна, создает сессию в Supabase Auth через `supabase.auth.admin.createUser()` или `signInWithOtp`.

### API Middleware (`api/src/auth.ts`)
```ts
import { ethers } from 'ethers'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!)

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  const { address, signature, message } = req.body

  if (!address || !signature || !message) {
    return res.status(401).json({ error: 'Missing auth data' })
  }

  const recovered = ethers.verifyMessage(message, signature)
  if (recovered.toLowerCase() !== address.toLowerCase()) {
    return res.status(401).json({ error: 'Invalid signature' })
  }

  // Создаем или получаем пользователя в Supabase Auth
  let { data, error } = await supabase.auth.admin.getUserByPhone(address) // или email, если используете email
  if (error || !data?.user) {
    ({ data, error } = await supabase.auth.admin.createUser({
      phone: address, // или email
      user_metadata: { wallet: address }
    }))
  }

  // Генерируем JWT сессию
  const { data: sessionData, error: sessionError } = await supabase.auth.admin.generateLink({
    type: 'magiclink',
    phone: address // или email
  })

  if (sessionError) return res.status(500).json({ error: 'Auth failed' })

  res.json({ token: sessionData.properties?.access_token })
}
```

> ⚠️ Supabase не поддерживает напрямую wallet-auth, поэтому мы используем `phone` или `email` поле для хранения адреса кошелька.

---

## 📤 Этап 4: REST API для файлов (3 дня)

### Эндпоинты (`api/src/routes/files.ts`)

```ts
// POST /upload
app.post('/upload', authMiddleware, async (req, res) => {
  const file = req.file // используем multer или busboy для потоковой загрузки
  const user = req.user // из middleware

  // Загружаем в IPFS Cluster
  const formData = new FormData()
  formData.append('file', file.buffer, file.originalname)

  const clusterRes = await fetch(`${process.env.CLUSTER_API_URL}/add`, {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from('cluster:${CLUSTER_SECRET}').toString('base64')}` },
    body: formData
  })

  const { cid } = await clusterRes.json()

  // Сохраняем в Supabase
  const { error } = await supabase.from('uploads').insert({
    cid,
    size: file.size,
    owner: user.wallet,
    created_at: new Date().toISOString()
  })

  res.json({ cid, url: `/ipfs/${cid}` }) // относительный путь для UI в IPFS!
})

// GET /files
app.get('/files', authMiddleware, async (req, res) => {
  const { data, error } = await supabase
    .from('uploads')
    .select('*')
    .eq('owner', req.user.wallet)

  res.json(data)
})
```

> 💡 В Supabase нужно создать таблицу `uploads (id, cid, size, owner, created_at)`.

---

## 🎨 Этап 5: Svelte UI (SPA) — 100% IPFS-ready (3 дня)

### Ключевые моменты:
- Все пути — **относительные** (`./assets/...`, `./ipfs/...`).
- Vite config: `base: './'`
- Аутентификация через подпись кошелька.
- Загрузка файлов через `fetch` к `/upload`.

### `ui/vite.config.js`
```js
export default defineConfig({
  base: './', // КРИТИЧНО для работы в IPFS!
  plugins: [svelte()]
})
```

### Пример компонента загрузки:
```svelte
<script>
  let file;
  const upload = async () => {
    const formData = new FormData()
    formData.append('file', file)

    const res = await fetch('/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    })

    const { cid } = await res.json()
    alert(`File uploaded: /ipfs/${cid}`) // относительный путь!
  }
</script>

<input type="file" bind:files={file} />
<button on:click={upload}>Upload</button>
```

---

## 🔄 Этап 6: Автоматическая публикация UI в IPFS → IPNS (2 дня)

### `ui/Dockerfile`
```dockerfile
FROM node:18 AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Публикуем сборку в IPFS Cluster и IPNS
FROM curlimages/curl AS publish
COPY --from=build /app/dist /ui-dist
COPY ./scripts/publish-ui-to-ipfs.sh .
RUN chmod +x publish-ui-to-ipfs.sh
CMD ["./publish-ui-to-ipfs.sh"]
```

### `scripts/publish-ui-to-ipfs.sh`
```bash
#!/bin/sh
# Добавляем UI в IPFS Cluster
CID=$(curl -X POST -F "file=@/ui-dist/index.html" http://ipfs-cluster:9094/add | jq -r .cid)

# Публикуем в IPNS
curl -X POST "http://ipfs-cluster:9094/ipns/publish?arg=$CID&key=${IPNS_KEY_NAME}"

echo "✅ UI published to IPNS: /ipns/${IPNS_KEY_NAME}"
echo "🌐 Access at: http://localhost:8080/ipns/${IPNS_KEY_NAME}"
```

> 💡 После запуска контейнера `ui-builder` — UI будет доступен по `/ipns/your-key-name`.

---

## 🚀 Этап 7: Деплой на VPS (1 день)

1. Клонируем репозиторий на VPS.
2. Копируем `.env.example` → `.env`, заполняем.
3. Запускаем:
   ```bash
   docker-compose up -d
   ```
4. Через 30 сек — UI доступен по:
   ```
   http://your-vps-ip:8080/ipns/your-ipns-key-name
   ```

---

## 🧪 Этап 8: Тестирование MVP (2 дня)

- Проверить аутентификацию через подпись кошелька.
- Загрузить файл → получить CID.
- Убедиться, что файл доступен по `/ipfs/CID`.
- Проверить, что UI работает в IPFS (все пути относительные).

---

## 📅 Итоговый таймлайн MVP

| Этап | Длительность | Результат |
|------|--------------|-----------|
| 0. Scope | 1 день | Четкое ТЗ MVP |
| 1. Структура | 1 день | Готовая структура проекта |
| 2. Docker + .env | 2 дня | Один файл для запуска всего |
| 3. Auth | 3 дня | Вход через подпись кошелька |
| 4. API файлов | 3 дня | Загрузка, список, удаление |
| 5. Svelte UI | 3 дня | SPA, работает в IPFS |
| 6. Автопубликация UI | 2 дня | UI → IPFS → IPNS автоматически |
| 7. Деплой | 1 день | Запуск на VPS одной командой |
| 8. Тесты | 2 дня | Рабочий MVP |

> **Итого: ~2.5–3 недели** на полностью рабочий MVP.

---

## ✅ Что вы получите:

- ✅ Один `docker-compose.yml` — и всё работает.
- ✅ Один `.env` файл — для всех настроек.
- ✅ Аутентификация через **Ethers.js + Supabase**.
- ✅ REST API для файлов в **IPFS Cluster**.
- ✅ UI на **Svelte**, 100% совместимый с IPFS (относительные пути).
- ✅ UI автоматически публикуется в **IPFS → IPNS** при запуске.
- ✅ Готово к деплою на любой VPS одной командой.

---