# Этап сборки
FROM node:18-alpine AS build

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем файлы конфигурации
COPY package*.json ./

# Устанавливаем зависимости
RUN npm ci

# Копируем исходный код
COPY . .

# Собираем проект
RUN npm run build

# Этап публикации в IPFS
FROM curlimages/curl AS publish

# Копируем собранные файлы из предыдущего этапа
COPY --from=build /app/dist /ui-dist

# Копируем скрипт публикации
COPY ./scripts/publish-ui-to-ipfs.sh /publish-ui-to-ipfs.sh

# Даем права на выполнение скрипту
RUN chmod +x /publish-ui-to-ipfs.sh

# Устанавливаем переменные окружения по умолчанию
ENV CLUSTER_API_URL=http://ipfs-cluster:9094
ENV IPNS_KEY_NAME=tac-mvp-ui

# Выполняем скрипт публикации при запуске контейнера
CMD ["/publish-ui-to-ipfs.sh"]