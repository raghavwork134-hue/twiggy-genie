import express from 'express';
import helmet from 'helmet';
import { randomUUID } from 'node:crypto';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import { env, allowedOrigins } from './config.js';
import { validateToken } from './api-client.js';
import { createTwiggyMcpServer } from './tools.js';

const app = express();
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'twiggy-mcp-server', transport: 'Streamable HTTP', endpoint: '/mcp' }));

app.all('/mcp', async (req, res) => {
  const origin = req.header('origin');
  if (origin && !allowedOrigins.includes(origin)) {
    res.status(403).json({ error: 'Origin not allowed' });
    return;
  }

  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, MCP-Protocol-Version');
    res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id, MCP-Protocol-Version');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  const authorization = req.header('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    res.status(401).set('WWW-Authenticate', 'Bearer').json({ error: 'Bearer token required' });
    return;
  }
  const token = authorization.slice('Bearer '.length).trim();
  if (!token || !(await validateToken(token))) {
    res.status(401).set('WWW-Authenticate', 'Bearer error="invalid_token"').json({ error: 'Invalid or expired bearer token' });
    return;
  }

  if (req.method === 'GET' || req.method === 'DELETE') {
    res.status(405).set('Allow', 'POST').json({ error: 'This stateless MCP endpoint accepts POST requests only' });
    return;
  }
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({ error: 'A valid JSON-RPC request body is required' });
    return;
  }

  const mcp = createTwiggyMcpServer(token);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on('close', () => { void transport.close(); void mcp.close(); });
  try {
    await mcp.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('MCP request failed', error);
    if (!res.headersSent) res.status(500).json({ error: 'MCP request failed' });
  }
});

app.listen(env.PORT, () => {
  console.log(`Twiggy MCP server listening on http://localhost:${env.PORT}/mcp`);
});
