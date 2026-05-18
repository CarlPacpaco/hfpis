import { Bonjour, Browser } from 'bonjour-service';

let browser: Browser | null = null;
let bonjourInstance: Bonjour | null = null;

export interface DiscoveredHub {
  name: string;
  host: string;
  port: number;
  addresses: string[];
}

export function startDiscovery(onHubFound: (hub: DiscoveredHub) => void) {
  if (browser) return;

  bonjourInstance = new Bonjour();
  browser = bonjourInstance.find({ type: 'http' });

  browser.on('up', (service: any) => {
    if (service.txt && service.txt.app === 'hfpis') {
      const hub: DiscoveredHub = {
        name: service.name,
        host: service.host,
        port: service.port,
        addresses: service.addresses
      };
      console.log(`[Node] Found HFPIS Hub: ${hub.name} at ${hub.addresses[0]}:${hub.port}`);
      onHubFound(hub);
    }
  });

  console.log('[Node] Started scanning for Hubs on local network...');
}

export function stopDiscovery() {
  if (browser) {
    browser.stop();
    browser = null;
  }
  if (bonjourInstance) {
    bonjourInstance.destroy();
    bonjourInstance = null;
  }
}
