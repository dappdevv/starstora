# Этап разработки
FROM node:18-alpine AS dev

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем файлы конфигурации
COPY package*.json ./

# Устанавливаем зависимости
RUN npm ci

# Копируем исходный код
COPY . .

# Открываем порт для разработки
EXPOSE 8080

# Запускаем Vite dev сервер
CMD ["npm", "run", "dev"]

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

# Устанавливаем jq для обработки JSON
USER root
RUN apk add --no-cache jq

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

# Этап production
FROM caddy:2-alpine AS prod

# Копируем собранные файлы из этапа сборки
COPY --from=build /app/dist /usr/share/caddy

# Открываем порт для production
EXPOSE 80

# Запускаем Caddy сервер
CMD ["caddy", "file-server", "--root", "/usr/share/caddy", "--listen", ":80"]