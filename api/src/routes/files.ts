import { Router, Request, Response } from 'express';
import multer from 'multer';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

// Создаем клиент Supabase
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';
const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

// Настройка multer для загрузки файлов в память
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 100 * 1024 * 1024 } }); // 100MB limit

const router = Router();

// POST /upload - загрузка файла в IPFS
router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    // Получаем файл из запроса
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    // Получаем адрес пользователя из middleware
    const userAddress = (req as any).user.address;
    
    // Загружаем файл в IPFS Cluster
    const clusterApiUrl = process.env.CLUSTER_API_URL || 'http://localhost:9094';
    const clusterSecret = process.env.CLUSTER_SECRET || '';
    
    const formData = new FormData();
    formData.append('file', new Blob([file.buffer]), file.originalname);
    
    const clusterResponse = await fetch(`${clusterApiUrl}/add`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`cluster:${clusterSecret}`)}`
      },
      body: formData
    });
    
    if (!clusterResponse.ok) {
      const errorText = await clusterResponse.text();
      console.error('IPFS Cluster error:', errorText);
      return res.status(500).json({ error: 'Failed to upload file to IPFS Cluster' });
    }
    
    const clusterResult = await clusterResponse.json();
    const cid = clusterResult.cid;
    
    // Сохраняем информацию о файле в Supabase
    const { data, error } = await supabase
      .from('uploads')
      .insert([
        {
          id: uuidv4(),
          cid: cid,
          filename: file.originalname,
          size: file.size,
          owner: userAddress,
          created_at: new Date().toISOString()
        }
      ])
      .select();
    
    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({ error: 'Failed to save file info to database' });
    }
    
    res.json({
      cid: cid,
      filename: file.originalname,
      size: file.size,
      url: `/ipfs/${cid}`
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET / - получение списка файлов пользователя
router.get('/', async (req: Request, res: Response) => {
  try {
    // Получаем адрес пользователя из middleware
    const userAddress = (req as any).user.address;
    
    // Получаем список файлов из Supabase
    const { data, error } = await supabase
      .from('uploads')
      .select('cid, filename, size, created_at')
      .eq('owner', userAddress)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({ error: 'Failed to fetch files from database' });
    }
    
    res.json(data);
  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /:cid - получение файла по CID
router.get('/:cid', async (req: Request, res: Response) => {
  try {
    const cid = req.params.cid;
    if (!cid) {
      return res.status(400).json({ error: 'CID is required' });
    }
    
    // Получаем адрес пользователя из middleware
    const userAddress = (req as any).user.address;
    
    // Проверяем, что файл принадлежит пользователю
    const { data, error } = await supabase
      .from('uploads')
      .select('filename')
      .eq('cid', cid)
      .eq('owner', userAddress)
      .single();
    
    if (error || !data) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Получаем файл из IPFS Cluster
    const clusterApiUrl = process.env.CLUSTER_API_URL || 'http://localhost:9094';
    const clusterResponse = await fetch(`${clusterApiUrl}/cat?arg=${cid}`);
    
    if (!clusterResponse.ok) {
      const errorText = await clusterResponse.text();
      console.error('IPFS Cluster error:', errorText);
      return res.status(500).json({ error: 'Failed to fetch file from IPFS Cluster' });
    }
    
    // Устанавливаем заголовки для файла
    res.setHeader('Content-Type', clusterResponse.headers.get('content-type') || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${data.filename}"`);
    
    // Отправляем файл клиенту
    clusterResponse.body?.pipeTo(res as any);
  } catch (error) {
    console.error('Get file error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /:cid - удаление файла по CID
router.delete('/:cid', async (req: Request, res: Response) => {
  try {
    const cid = req.params.cid;
    if (!cid) {
      return res.status(400).json({ error: 'CID is required' });
    }
    
    // Получаем адрес пользователя из middleware
    const userAddress = (req as any).user.address;
    
    // Проверяем, что файл принадлежит пользователю
    const { data, error } = await supabase
      .from('uploads')
      .select('id')
      .eq('cid', cid)
      .eq('owner', userAddress)
      .single();
    
    if (error || !data) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Удаляем запись из Supabase
    const { error: deleteError } = await supabase
      .from('uploads')
      .delete()
      .eq('id', data.id);
    
    if (deleteError) {
      console.error('Supabase delete error:', deleteError);
      return res.status(500).json({ error: 'Failed to delete file from database' });
    }
    
    // Отправляем команду на удаление из IPFS Cluster
    const clusterApiUrl = process.env.CLUSTER_API_URL || 'http://localhost:9094';
    const clusterResponse = await fetch(`${clusterApiUrl}/rm?arg=${cid}`, {
      method: 'DELETE'
    });
    
    if (!clusterResponse.ok) {
      const errorText = await clusterResponse.text();
      console.error('IPFS Cluster delete error:', errorText);
      // Не возвращаем ошибку, так как запись из БД уже удалена
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as filesRouter };