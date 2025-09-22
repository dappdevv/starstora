import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { authRouter } from './routes/auth';
import { filesRouter } from './routes/files';
import { authMiddleware } from './middleware/auth';

// Загружаем переменные окружения
dotenv.config();

// Создаем Express приложение
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet()); // Добавляем заголовки безопасности
app.use(cors()); // Разрешаем CORS
app.use(express.json({ limit: '50mb' })); // Парсим JSON тело запроса
app.use(express.urlencoded({ extended: true, limit: '50mb' })); // Парсим URL-encoded тело запроса

// Маршруты
app.use('/auth', authRouter); // Маршруты аутентификации
app.use('/files', authMiddleware, filesRouter); // Защищенные маршруты для работы с файлами

// Базовый маршрут
app.get('/', (req, res) => {
  res.json({ message: 'TAC IPFS API Server' });
});

// Обработка 404
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Глобальная обработка ошибок
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

export default app;