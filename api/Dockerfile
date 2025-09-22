# Используем официальный образ Node.js как базовый
FROM node:18-alpine

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем файлы конфигурации
COPY package*.json ./

# Устанавливаем зависимости, включая dev-зависимости для типов
RUN npm ci

# Копируем исходный код
COPY src ./src

# Копируем конфигурацию TypeScript
COPY tsconfig.json ./

# Собираем проект
RUN npm run build

# Удаляем dev-зависимости для уменьшения размера образа
RUN npm prune --production

# Открываем порт
EXPOSE 3000

# Запускаем приложение
CMD ["npm", "start"]