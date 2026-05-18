import express from 'express';
import cors from 'cors';
import { Bonjour } from 'bonjour-service';
import os from 'os';

let server: any = null;
let bonjourInstance: Bonjour | null = null;
let service: any = null;

export const HUB_PORT = 3456;

export function startHubServer() {
  if (server) return; // Already running

  const app = express();
  app.use(cors());
  app.use(express.json());

  // Ping endpoint for Node discovery and health check
  app.get('/api/ping', (req, res) => {
    res.json({
      status: 'ok',
      hostname: os.hostname(),
      mode: 'HUB',
      timestamp: Date.now()
    });
  });

  // Example proxy endpoint for DB operations
  app.post('/api/rpc', (req, res) => {
    // In a fully built proxy, this receives { action: 'get-patients', payload: {...} }
    // verifies a shared HMAC token, runs the local SQLite query, and returns JSON.
    res.status(501).json({ error: 'RPC proxy not fully implemented in this phase.' });
  });

  server = app.listen(HUB_PORT, '0.0.0.0', () => {
    console.log(`[Hub] Express server listening on port ${HUB_PORT}`);
    
    // Advertise service on local network via mDNS (Bonjour)
    try {
      bonjourInstance = new Bonjour();
      service = bonjourInstance.publish({
        name: `HFPIS-Hub-${os.hostname()}`,
        type: 'http',
        port: HUB_PORT,
        txt: { app: 'hfpis', version: '2.0.0' }
      });
      console.log(`[Hub] Bonjour service advertised as HFPIS-Hub-${os.hostname()}`);
    } catch (err) {
      console.error('[Hub] Failed to start Bonjour discovery:', err);
    }
  });
}

export function stopHubServer() {
  if (service) {
    service.stop();
    service = null;
  }
  if (bonjourInstance) {
    bonjourInstance.destroy();
    bonjourInstance = null;
  }
  if (server) {
    server.close();
    server = null;
    console.log('[Hub] Server stopped.');
  }
}

export function isHubRunning() {
  return server !== null;
}
