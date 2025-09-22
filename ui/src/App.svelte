<script lang="ts">
 import { onMount } from 'svelte';
  import { BrowserProvider } from 'ethers';

  // Состояние приложения
  let isConnected = false;
  let userAddress = '';
  let token = '';
  let files: any[] = [];
  let selectedFile: File | null = null;
  let uploadStatus = '';
  let error = '';

  // Подключение кошелька
  async function connectWallet() {
    try {
      error = '';
      // @ts-ignore
      if (!window.ethereum) {
        throw new Error('MetaMask not found');
      }

      // @ts-ignore
      const provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.send('eth_requestAccounts', []);
      userAddress = accounts[0];
      isConnected = true;
    } catch (err) {
      error = 'Failed to connect wallet: ' + (err as Error).message;
      console.error('Wallet connection error:', err);
    }
  }

  // Аутентификация через подпись сообщения
  async function login() {
    try {
      error = '';
      // @ts-ignore
      if (!window.ethereum) {
        throw new Error('MetaMask not found');
      }

      // @ts-ignore
      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      
      // Создаем сообщение для подписи
      const message = `Sign to login: ${Date.now()}`;
      
      // Подписываем сообщение
      const signature = await signer.signMessage(message);
      
      // Отправляем запрос на сервер
      const response = await fetch('./auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address: userAddress,
          signature,
          message
        })
      });

      if (!response.ok) {
        throw new Error('Login failed');
      }

      const data = await response.json();
      token = data.token;
      
      // Загружаем список файлов
      await loadFiles();
    } catch (err) {
      error = 'Login failed: ' + (err as Error).message;
      console.error('Login error:', err);
    }
  }

  // Загрузка списка файлов
  async function loadFiles() {
    try {
      error = '';
      const response = await fetch('./files', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to load files');
      }

      files = await response.json();
    } catch (err) {
      error = 'Failed to load files: ' + (err as Error).message;
      console.error('Load files error:', err);
    }
  }

  // Обработка выбора файла
  function handleFileSelect(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      selectedFile = input.files[0];
    }
  }

  // Загрузка файла
  async function uploadFile() {
    try {
      error = '';
      if (!selectedFile) {
        throw new Error('No file selected');
      }

      uploadStatus = 'Uploading...';
      
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch('./files/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      uploadStatus = 'Upload successful!';
      selectedFile = null;
      
      // Обновляем список файлов
      await loadFiles();
    } catch (err) {
      uploadStatus = '';
      error = 'Upload failed: ' + (err as Error).message;
      console.error('Upload error:', err);
    }
  }

  // Скачивание файла
  async function downloadFile(cid: string, filename: string) {
    try {
      error = '';
      const response = await fetch(`./files/${cid}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to download file');
      }

      // Создаем ссылку для скачивания
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      error = 'Download failed: ' + (err as Error).message;
      console.error('Download error:', err);
    }
  }

  // Удаление файла
  async function deleteFile(cid: string) {
    try {
      error = '';
      const response = await fetch(`./files/${cid}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete file');
      }

      // Обновляем список файлов
      await loadFiles();
    } catch (err) {
      error = 'Delete failed: ' + (err as Error).message;
      console.error('Delete error:', err);
    }
  }

  // Инициализация приложения
  onMount(() => {
    // @ts-ignore
    if (window.ethereum && window.ethereum.selectedAddress) {
      // @ts-ignore
      userAddress = window.ethereum.selectedAddress;
      isConnected = true;
    }
  });
</script>

<main>
  <div class="container">
    <h1>TAC IPFS File Manager</h1>
    
    {#if error}
      <div class="error">
        {error}
      </div>
    {/if}
    
    {#if !isConnected}
      <div class="section">
        <h2>Connect Wallet</h2>
        <button on:click={connectWallet}>Connect MetaMask</button>
      </div>
    {:else if !token}
      <div class="section">
        <h2>Welcome, {userAddress.substring(0, 6)}...{userAddress.substring(userAddress.length - 4)}</h2>
        <button on:click={login}>Login with Signature</button>
      </div>
    {:else}
      <div class="section">
        <h2>Upload File</h2>
        <div class="upload-area">
          <input type="file" on:change={handleFileSelect} />
          <button on:click={uploadFile} disabled={!selectedFile || uploadStatus === 'Uploading...'}>
            {uploadStatus === 'Uploading...' ? 'Uploading...' : 'Upload'}
          </button>
          {#if uploadStatus && uploadStatus !== 'Uploading...'}
            <div class="status">{uploadStatus}</div>
          {/if}
        </div>
      </div>
      
      <div class="section">
        <h2>Your Files</h2>
        {#if files.length === 0}
          <p>No files uploaded yet.</p>
        {:else}
          <div class="files-list">
            {#each files as file}
              <div class="file-item">
                <div class="file-info">
                  <div class="filename">{file.filename}</div>
                  <div class="size">{Math.round(file.size / 1024)} KB</div>
                  <div class="cid">{file.cid}</div>
                </div>
                <div class="file-actions">
                  <button on:click={() => downloadFile(file.cid, file.filename)}>Download</button>
                  <button on:click={() => deleteFile(file.cid)}>Delete</button>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  </div>
</main>

<style>
  .container {
    max-width: 800px;
    margin: 0 auto;
    padding: 20px;
    font-family: Arial, sans-serif;
  }
  
  h1 {
    text-align: center;
    color: #333;
  }
  
  .section {
    margin-bottom: 30px;
    padding: 20px;
    border: 1px solid #ddd;
    border-radius: 5px;
  }
  
  h2 {
    margin-top: 0;
    color: #555;
  }
  
  button {
    padding: 10px 20px;
    background-color: #007bff;
    color: white;
    border: none;
    border-radius: 3px;
    cursor: pointer;
  }
  
  button:disabled {
    background-color: #ccc;
    cursor: not-allowed;
  }
  
  button:hover:not(:disabled) {
    background-color: #0056b3;
  }
  
  .upload-area {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  
  input[type="file"] {
    padding: 10px;
    border: 1px solid #ddd;
    border-radius: 3px;
  }
  
  .status {
    color: #28a745;
    font-weight: bold;
  }
  
  .error {
    padding: 15px;
    background-color: #f8d7da;
    color: #721c24;
    border: 1px solid #f5c6cb;
    border-radius: 5px;
    margin-bottom: 20px;
  }
  
  .files-list {
    display: flex;
    flex-direction: column;
    gap: 15px;
 }
  
  .file-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 15px;
    border: 1px solid #ddd;
    border-radius: 5px;
  }
  
  .file-info {
    flex: 1;
  }
  
  .filename {
    font-weight: bold;
    margin-bottom: 5px;
  }
  
  .size {
    color: #666;
    font-size: 0.9em;
    margin-bottom: 5px;
  }
  
  .cid {
    font-family: monospace;
    font-size: 0.8em;
    color: #999;
  }
  
  .file-actions {
    display: flex;
    gap: 10px;
  }
</style>