
// Type definitions for Google Identity Services
declare const google: any;
declare const gapi: any;

let tokenClient: any;
let accessToken: string | null = null;
let tokenExpiresAt: number = 0;
let isInitialized = false;
let initPromise: Promise<void> | null = null;

// Helper to check if globals exist
const areGlobalsLoaded = () => {
  return (typeof window !== 'undefined' && (window as any).google && (window as any).google.accounts && (window as any).gapi);
};

// Helpers to load scripts if not already present
const loadScript = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
        resolve(); 
        return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
    document.body.appendChild(script);
  });
};

const waitForGlobals = (): Promise<void> => {
    return new Promise((resolve, reject) => {
        if (areGlobalsLoaded()) {
            resolve();
            return;
        }
        
        let attempts = 0;
        const interval = setInterval(() => {
            attempts++;
            if (areGlobalsLoaded()) {
                clearInterval(interval);
                resolve();
            }
            if (attempts > 100) { // 10 seconds
                clearInterval(interval);
                reject(new Error("Timeout waiting for Google API globals."));
            }
        }, 100);
    });
}

export const initGoogleDrive = (clientId: string, apiKey: string, onInitComplete?: () => void) => {
  if (!clientId || !apiKey) {
    console.warn("Google Drive Init skipped: Missing Client ID or API Key");
    return;
  }

  // If already initialized, just callback
  if (isInitialized) {
      if (onInitComplete) onInitComplete();
      return;
  }

  // If initialization is in progress, attach callback to promise
  if (initPromise) {
      initPromise.then(() => {
          if (onInitComplete) onInitComplete();
      }).catch(err => console.error("Re-init failed", err));
      return;
  }

  initPromise = (async () => {
      try {
        console.log("Initializing Google Drive API...");
        
        await Promise.all([
            loadScript('https://accounts.google.com/gsi/client'),
            loadScript('https://apis.google.com/js/api.js')
        ]);

        await waitForGlobals();

        await new Promise<void>((resolve, reject) => {
            if (!gapi.client) {
                gapi.load('client', { callback: resolve, onerror: reject });
            } else {
                resolve();
            }
        });

        try {
            await gapi.client.init({
                apiKey: apiKey,
                discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest'],
            });
        } catch (e) {
            console.warn("GAPI init warning:", e);
        }

        tokenClient = google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: 'https://www.googleapis.com/auth/drive.file',
            callback: (tokenResponse: any) => {
                if (tokenResponse && tokenResponse.access_token) {
                    accessToken = tokenResponse.access_token;
                    tokenExpiresAt = Date.now() + (Number(tokenResponse.expires_in) * 1000);
                }
            },
        });

        isInitialized = true;
        console.log("Google Drive API initialized successfully");
        if (onInitComplete) onInitComplete();
      } catch (error) {
        console.error("Failed to initialize Google Drive Integration:", error);
        initPromise = null; // Reset to allow retry
        throw error;
      }
  })();
};

export const requestDriveAccess = async (): Promise<string> => {
  // If initialization is pending, wait for it
  if (initPromise && !isInitialized) {
      try {
          await initPromise;
      } catch (e) {
          throw new Error("Falha na inicialização da API do Google. Verifique sua conexão e chaves.");
      }
  }

  if (!isInitialized || !tokenClient) {
      throw new Error("API do Google Drive não inicializada. Por favor, salve as configurações (Client ID e API Key) primeiro e aguarde o carregamento.");
  }

  // If valid token exists, return it
  if (accessToken && Date.now() < tokenExpiresAt) {
      return accessToken;
  }

  return new Promise((resolve, reject) => {
    try {
        const originalCallback = tokenClient.callback;
        tokenClient.callback = (resp: any) => {
            if (originalCallback) tokenClient.callback = originalCallback;

            if (resp.error) {
                console.error("Auth Error:", resp);
                reject(new Error(`Erro de autenticação: ${JSON.stringify(resp.error)}`));
                return;
            }
            accessToken = resp.access_token;
            tokenExpiresAt = Date.now() + (Number(resp.expires_in) * 1000);
            resolve(accessToken);
        };

        tokenClient.requestAccessToken({ prompt: 'consent' });
    } catch (e) {
        reject(e);
    }
  });
};

export const uploadToDrive = async (fileName: string, content: string) => {
  if (!accessToken) throw new Error("Não autenticado no Google Drive.");

  const fileMetadata = {
    name: fileName,
    mimeType: 'application/json',
  };

  const fileContent = new Blob([content], { type: 'application/json' });
  const form = new FormData();
  
  form.append('metadata', new Blob([JSON.stringify(fileMetadata)], { type: 'application/json' }));
  form.append('file', fileContent);

  const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: new Headers({ 'Authorization': 'Bearer ' + accessToken }),
    body: form,
  });

  if (!response.ok) {
      const errText = await response.text();
      let errMsg = response.statusText;
      try {
          const errObj = JSON.parse(errText);
          if (errObj.error && errObj.error.message) errMsg = errObj.error.message;
      } catch(e) {}
      throw new Error(`Erro no upload (${response.status}): ${errMsg}`);
  }

  return await response.json();
};

export const isDriveAuthenticated = () => {
    return accessToken !== null && Date.now() < tokenExpiresAt;
};

// --- RESTORE FUNCTIONS ---

export interface DriveFile {
    id: string;
    name: string;
    createdTime: string;
    size?: string;
}

export const listFilesFromDrive = async (): Promise<DriveFile[]> => {
    if (!accessToken) throw new Error("Não autenticado no Google Drive.");

    // Query: Not trashed, JSON mimeType, and contains 'backup_arletrica' in name
    // This ensures we only list relevant files created by this app
    const query = "mimeType = 'application/json' and name contains 'backup_arletrica' and trashed = false";
    const fields = "files(id, name, createdTime, size)";
    
    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=${encodeURIComponent(fields)}&orderBy=createdTime desc&pageSize=20`;

    const response = await fetch(url, {
        method: 'GET',
        headers: new Headers({ 'Authorization': 'Bearer ' + accessToken }),
    });

    if (!response.ok) {
        throw new Error(`Erro ao listar arquivos (${response.status})`);
    }

    const data = await response.json();
    return data.files || [];
}

export const downloadFromDrive = async (fileId: string): Promise<string> => {
    if (!accessToken) throw new Error("Não autenticado no Google Drive.");

    const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;

    const response = await fetch(url, {
        method: 'GET',
        headers: new Headers({ 'Authorization': 'Bearer ' + accessToken }),
    });

    if (!response.ok) {
        throw new Error(`Erro ao baixar arquivo (${response.status})`);
    }

    return await response.text();
}
