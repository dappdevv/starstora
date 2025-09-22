import { Router, Request, Response } from 'express';
import { ethers } from 'ethers';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

// Создаем клиент Supabase
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';
const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

const router = Router();

// POST /login - аутентификация через подпись кошелька Ethereum
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { address, signature, message } = req.body;
    
    // Проверяем обязательные поля
    if (!address || !signature || !message) {
      res.status(400).json({ error: 'Missing required fields: address, signature, message' });
      return;
    }
    
    // Проверяем подпись
    const recoveredAddress = ethers.verifyMessage(message, signature);
    if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
      res.status(401).json({ error: 'Invalid signature' });
      return;
    }
    
    // Создаем или получаем пользователя в Supabase
    let { data: user, error: userError } = await supabase.auth.admin.getUserById(address);
    
    if (userError || !user) {
      // Если пользователя нет, создаем его
      const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
        user_metadata: { address },
        email: `${address}@tac-ipfs.local`, // Используем адрес как уникальный идентификатор
      });
      
      if (createError) {
        console.error('Error creating user:', createError);
        res.status(500).json({ error: 'Failed to create user' });
        return;
      }
      
      user = newUser;
    }
    
    // Генерируем JWT токен
    const token = jwt.sign({ address }, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });
    
    res.json({ token });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as authRouter };