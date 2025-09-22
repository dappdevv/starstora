# Svelte UI

Простое SPA приложение на Svelte для взаимодействия с API сервером. Все пути относительные для корректной работы в IPFS.

## Структура

```
ui/
├── src/
│   ├── App.svelte     # Корневой компонент
│   ├── main.js        # Точка входа
│   └── lib/           # Переиспользуемые компоненты
├── Dockerfile         # Сборка и авто-деплой в IPFS
└── vite.config.js     # Конфигурация Vite
```

## Технологии

- Svelte
- Vite
- JavaScript/TypeScript