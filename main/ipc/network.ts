import { ipcMain } from 'electron';
import { withAuth } from './utils';
import { z } from 'zod';
import { startHubServer, stopHubServer, isHubRunning } from '../network/hub';
import { startDiscovery, stopDiscovery, DiscoveredHub } from '../network/node';

let currentMode: 'Standalone' | 'Hub' | 'Node' = 'Standalone';
let discoveredHubs: DiscoveredHub[] = [];
let activeHub: DiscoveredHub | null = null;

export function registerNetworkHandlers() {
  ipcMain.handle('get-network-mode', async () => {
    return { success: true, data: currentMode };
  });

  ipcMain.handle(
    'set-network-mode',
    withAuth(['Admin'], z.enum(['Standalone', 'Hub', 'Node']), async (_, mode) => {
      currentMode = mode;
      
      // Cleanup previous states
      stopHubServer();
      stopDiscovery();
      discoveredHubs = [];
      activeHub = null;

      if (mode === 'Hub') {
        startHubServer();
      } else if (mode === 'Node') {
        startDiscovery((hub) => {
          // Prevent duplicates
          if (!discoveredHubs.find(h => h.name === hub.name)) {
            discoveredHubs.push(hub);
          }
        });
      }

      return { success: true, data: mode };
    })
  );

  ipcMain.handle('get-network-status', async () => {
    return {
      success: true,
      data: {
        mode: currentMode,
        isHubRunning: isHubRunning(),
        discoveredHubs,
        activeHub
      }
    };
  });

  ipcMain.handle(
    'connect-to-hub',
    withAuth(['Admin'], z.string(), async (_, hubName) => {
      const target = discoveredHubs.find(h => h.name === hubName);
      if (!target) {
        throw new Error('Hub not found or vanished from network.');
      }
      activeHub = target;
      // In a real implementation, we would now test the connection and swap the IPC proxy mode
      return { success: true, data: activeHub };
    })
  );
}
