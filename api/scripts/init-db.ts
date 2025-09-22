import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Конфигурация Supabase
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY || '';

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase configuration. Please set SUPABASE_URL and SUPABASE_SERVICE_KEY environment variables.');
  process.exit(1);
}

// Создаем клиент Supabase с сервисным ключом
const supabase: SupabaseClient = createClient(supabaseUrl, supabaseServiceKey);

async function initDatabase() {
  try {
    console.log('Initializing database...');
    
    // Создаем таблицу uploads
    const { error: tableError } = await supabase.rpc('create_table', {
      table_name: 'uploads',
      columns: [
        { name: 'id', type: 'uuid', is_primary_key: true, default_value: 'gen_random_uuid()' },
        { name: 'cid', type: 'text', is_nullable: false },
        { name: 'filename', type: 'text', is_nullable: false },
        { name: 'size', type: 'bigint', is_nullable: false },
        { name: 'owner', type: 'text', is_nullable: false },
        { name: 'created_at', type: 'timestamp with time zone', is_nullable: false, default_value: 'now()' }
      ]
    });
    
    if (tableError) {
      console.error('Error creating uploads table:', tableError);
    } else {
      console.log('Uploads table created successfully');
    }
    
    // Создаем индекс для owner
    const { error: indexError } = await supabase.rpc('create_index', {
      table_name: 'uploads',
      index_name: 'idx_uploads_owner',
      columns: ['owner']
    });
    
    if (indexError) {
      console.error('Error creating index:', indexError);
    } else {
      console.log('Index on owner column created successfully');
    }
    
    console.log('Database initialization completed');
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  }
}

// Запускаем инициализацию
initDatabase();