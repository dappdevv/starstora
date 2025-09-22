import { Request, Response, NextFunction } from 'express';
import { ethers } from 'ethers';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

// Создаем клиент Supabase
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';
const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

// Middleware для проверки аутентификации
export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Получаем токен из заголовка Authorization
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid authorization header' });
    }
    
    const token = authHeader.substring(7); // Убираем "Bearer "
    
    // Проверяем токен
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as { address: string };
    
    // Проверяем, что пользователь существует в Supabase
    const { data: user, error } = await supabase.auth.admin.getUserById(decoded.address);
    if (error || !user) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    
    // Добавляем информацию о пользователе в запрос
    (req as any).user = { address: decoded.address };
    
    next();
  } catch (error) {
    console.error('Auth error:', error);
    return res.status(401).json({ error: 'Invalid token' });
  }
};