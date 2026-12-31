import express from 'express';
import path from 'path';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const WORKER_API_TARGET = process.env.WORKER_API_URL || 'https://mute-bread-fd08.analyst-0f9.workers.dev';
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

app.use(cors());

// Direct Cloudinary file/photo upload endpoint
app.post('/api/upload', upload.single('file'), async (req: any, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || 'dhbtn1ecx';
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET || 'crm_preset';

    const formData = new FormData();
    const blob = new Blob([file.buffer], { type: file.mimetype });
    formData.append('file', blob, file.originalname);
    formData.append('upload_preset', uploadPreset);

    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`;
    const cloudRes = await fetch(cloudinaryUrl, {
      method: 'POST',
      body: formData,
    });

    if (!cloudRes.ok) {
      const errText = await cloudRes.text();
      console.error('Cloudinary upload error:', errText);
      return res.status(500).json({ error: 'Cloudinary upload failed: ' + errText });
    }

    const data: any = await cloudRes.json();
    return res.json({
      id: data.public_id || `cloud-${Date.now()}`,
      name: file.originalname,
      webViewLink: data.secure_url || data.url,
      url: data.secure_url || data.url,
    });
  } catch (err: any) {
    console.error('Upload error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// In-memory response cache for GET requests to prevent worker rate/resource limits
const apiCache = new Map<string, { timestamp: number; status: number; contentType: string; data: any }>();
const CACHE_TTL_MS = 60000; // 60 seconds

export function invalidateApiCache(prefix = '/api/') {
  for (const key of apiCache.keys()) {
    if (key.startsWith(prefix)) {
      apiCache.delete(key);
    }
  }
}

// Forward all /api requests directly to Cloudflare Worker + D1 Database
app.all('/api/*', async (req, res) => {
  try {
    const isGet = req.method === 'GET' || req.method === 'HEAD';
    const authHeader = req.headers['authorization'] || '';
    const cacheKey = `${req.originalUrl}::${authHeader}`;

    // Cache hit for GET requests
    if (isGet && !req.query.force) {
      const cached = apiCache.get(cacheKey);
      if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
        res.status(cached.status);
        res.setHeader('content-type', cached.contentType);
        return typeof cached.data === 'object' ? res.json(cached.data) : res.send(cached.data);
      }
    } else if (!isGet) {
      // Invalidate cache on mutations (POST, PUT, PATCH, DELETE)
      invalidateApiCache();
    }

    const targetUrl = `${WORKER_API_TARGET}${req.originalUrl}`;
    const headers: Record<string, string> = {};
    
    for (const [k, v] of Object.entries(req.headers)) {
      if (k.toLowerCase() === 'host' || k.toLowerCase() === 'content-length') continue;
      if (typeof v === 'string') headers[k] = v;
    }

    const fetchOptions: RequestInit = {
      method: req.method,
      headers,
    };

    if (!isGet) {
      if (req.body && Object.keys(req.body).length > 0) {
        fetchOptions.body = JSON.stringify(req.body);
        headers['content-type'] = 'application/json';
      }
    }

    const response = await fetch(targetUrl, fetchOptions);
    const contentType = response.headers.get('content-type') || 'application/json';
    
    res.status(response.status);
    res.setHeader('content-type', contentType);

    if (contentType.includes('application/json')) {
      const data = await response.json();
      if (isGet && response.status === 200) {
        apiCache.set(cacheKey, { timestamp: Date.now(), status: 200, contentType, data });
      }
      res.json(data);
    } else {
      const text = await response.text();
      if (isGet && response.status === 200) {
        apiCache.set(cacheKey, { timestamp: Date.now(), status: 200, contentType, data: text });
      }
      res.send(text);
    }
  } catch (err: any) {
    console.error(`[D1 Proxy Error] ${req.method} ${req.originalUrl}:`, err.message);
    res.status(502).json({ error: 'Failed to connect to Cloudflare D1 database: ' + err.message });
  }
});


// Vite middleware for development
if (process.env.NODE_ENV !== "production") {
  console.log('--- STARTING VITE DEV SERVER (DIRECT CLOUDFLARE D1 DATABASE) ---');
  const viteMod = 'vite';
  import(viteMod).then(vite => {
    vite.createServer({
      server: { middlewareMode: true },
      appType: "spa",
    }).then(viteServer => {
      app.use(viteServer.middlewares);
      console.log('--- VITE DEV SERVER READY (D1 DATABASE CONNECTED) ---');
      
      // SPA fallback for dev to support React Router refresh on nested paths
      app.use('*', async (req, res, next) => {
        if (req.originalUrl.startsWith('/api')) return next();
        try {
          const fs = await import('fs');
          let template = await fs.promises.readFile(path.resolve('index.html'), 'utf-8');
          template = await viteServer.transformIndexHtml(req.originalUrl, template);
          res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
        } catch (e) {
          viteServer.ssrFixStacktrace(e as Error);
          next(e);
        }
      });
    }).catch(err => {
      console.error('Failed to start Vite server:', err);
    });
  }).catch(err => {
    console.error('Failed to import vite:', err);
  });
} else {
  const distPath = path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

export default app;

if (!process.env.VERCEL) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\n======================================================`);
    console.log(`🚀 CRM Server running on http://localhost:${PORT}`);
    console.log(`🗄️  100% DIRECT CLOUDFLARE D1 DATABASE CRUD ENABLED`);
    console.log(`🚫 GOOGLE SHEETS COMPLETELY DISCONNECTED`);
    console.log(`======================================================\n`);
  });
}
