import { Router, Request, Response } from 'express';
import multer from 'multer';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Создаем клиент Supabase
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';
const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

// Настройка multer для загрузки файлов в память
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB limit

const router = Router();

// POST /upload - загрузка файла в IPFS
router.post('/upload', upload.single('file'), async (req: Request, res: Response): Promise<void> => {
  try {
    // Получаем файл из запроса
    const file = req.file;
    if (!file) {
      res.status(40).json({ error: 'No file uploaded' });
      return;
    }
    
    // Получаем адрес пользователя из middleware
    const userAddress = (req as any).user.address;
    
    // Загружаем файл в IPFS Cluster
    const clusterApiUrl = process.env.CLUSTER_API_URL || 'http://localhost:9094';
    const clusterSecret = process.env.CLUSTER_SECRET || '';
    
    // Преобразуем Buffer в Uint8Array
    const uint8Array = new Uint8Array(file.buffer);
    
    // Отправляем файл напрямую без использования FormData
    const clusterResponse = await fetch(`${clusterApiUrl}/add`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${Buffer.from(`cluster:${clusterSecret}`).toString('base64')}`,
        'Content-Type': file.mimetype || 'application/octet-stream'
      },
      body: uint8Array
    });
    
    if (!clusterResponse.ok) {
      const errorText = await clusterResponse.text();
      console.error('IPFS Cluster error:', errorText);
      res.status(500).json({ error: 'Failed to upload file to IPFS Cluster' });
      return;
    }
    
    const clusterResult = await clusterResponse.json();
    const cid = clusterResult.cid;
    
    // Сохраняем информацию о файле в Supabase
    const { data, error } = await supabase
      .from('uploads')
      .insert([
        {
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
      res.status(500).json({ error: 'Failed to save file info to database' });
      return;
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
router.get('/', async (req: Request, res: Response): Promise<void> => {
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
      res.status(500).json({ error: 'Failed to fetch files from database' });
      return;
    }
    
    res.json(data);
  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /:cid - получение файла по CID
router.get('/:cid', async (req: Request, res: Response): Promise<void> => {
  try {
    const cid = req.params.cid;
    if (!cid) {
      res.status(400).json({ error: 'CID is required' });
      return;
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
      res.status(404).json({ error: 'File not found' });
      return;
    }
    
    // Получаем файл из IPFS Cluster
    const clusterApiUrl = process.env.CLUSTER_API_URL || 'http://localhost:9094';
    const clusterResponse = await fetch(`${clusterApiUrl}/cat?arg=${cid}`);
    
    if (!clusterResponse.ok) {
      const errorText = await clusterResponse.text();
      console.error('IPFS Cluster error:', errorText);
      res.status(500).json({ error: 'Failed to fetch file from IPFS Cluster' });
      return;
    }
    
    // Устанавливаем заголовки для файла
    res.setHeader('Content-Type', clusterResponse.headers.get('content-type') || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${data.filename}"`);
    
    // Отправляем файл клиенту
    const buffer = await clusterResponse.arrayBuffer();
    res.send(Buffer.from(buffer));
  } catch (error) {
    console.error('Get file error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /:cid - удаление файла по CID
router.delete('/:cid', async (req: Request, res: Response): Promise<void> => {
  try {
    const cid = req.params.cid;
    if (!cid) {
      res.status(400).json({ error: 'CID is required' });
      return;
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
      res.status(404).json({ error: 'File not found' });
      return;
    }
    
    // Удаляем запись из Supabase
    const { error: deleteError } = await supabase
      .from('uploads')
      .delete()
      .eq('id', data.id);
    
    if (deleteError) {
      console.error('Supabase delete error:', deleteError);
      res.status(500).json({ error: 'Failed to delete file from database' });
      return;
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