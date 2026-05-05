require('dotenv').config();
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');

const app = express();

app.use(helmet());
app.use(cors({ origin: '*' }));
app.use(morgan('dev'));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 500 }));

// Health check — before everything, no auth needed
app.get('/health', (_req, res) => res.json({ status: 'ok', gateway: true }));

// JWT guard — decode token and set x-user-* headers for downstream services
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey';

app.use((req, res, next) => {
  // Public routes — no token required
  if (req.method === 'POST' && (
    req.path === '/api/users/auth/login' ||
    req.path === '/api/users/auth/register'
  )) {
    return next();
  }

  const auth = req.headers['authorization'];
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing token' });
  }

  try {
    const decoded = jwt.verify(auth.split(' ')[1], JWT_SECRET);
    // Set x-user headers so downstream services know who the user is
    req.headers['x-user-id'] = String(decoded.id);
    req.headers['x-user-role'] = String(decoded.role);
    req.headers['x-user-name'] = String(decoded.name || '');
    req.headers['x-user-email'] = String(decoded.email || '');
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
});

// -------------------------------------------------------------------
// Proxy setup — http-proxy-middleware v2 API
//
// createProxyMiddleware(pathFilter, options)
//   - pathFilter as 1st argument means the middleware is mounted at /
//   - Express does NOT strip any path prefix
//   - Full path like /api/users/auth/login is forwarded as-is
// -------------------------------------------------------------------
const USER_URL   = process.env.USER_SERVICE_URL         || 'http://localhost:4001';
const TICKET_URL = process.env.TICKET_SERVICE_URL       || 'http://localhost:4002';
const NOTIF_URL  = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:4003';

function proxy(pathPrefix, target) {
  return createProxyMiddleware(pathPrefix, {
    target,
    changeOrigin: true,
    logLevel: 'warn',
    // Forward the Authorization header to downstream services
    onProxyReq: (proxyReq, req) => {
      if (req.headers['authorization']) {
        proxyReq.setHeader('Authorization', req.headers['authorization']);
      }
      // Forward decoded user info headers
      if (req.headers['x-user-id']) {
        proxyReq.setHeader('x-user-id', req.headers['x-user-id']);
        proxyReq.setHeader('x-user-role', req.headers['x-user-role']);
        proxyReq.setHeader('x-user-name', req.headers['x-user-name'] || '');
        proxyReq.setHeader('x-user-email', req.headers['x-user-email'] || '');
      }
    },
    onError: (err, req, res) => {
      console.error(`[Gateway] proxy error → ${target}${req.url}:`, err.message);
      if (!res.headersSent) {
        res.status(502).json({ error: `Service unavailable: ${pathPrefix}` });
      }
    },
  });
}

app.use(proxy('/api/users',         USER_URL));
app.use(proxy('/api/tickets',       TICKET_URL));
app.use(proxy('/api/notifications', NOTIF_URL));

app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`API Gateway running on port ${PORT}`));
