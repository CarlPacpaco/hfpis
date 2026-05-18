import { useState, useEffect } from 'react';
import { Server, Wifi, Search, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuthStore } from '@/stores/authStore';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

type NetworkMode = 'Standalone' | 'Hub' | 'Node';

export function NetworkManager() {
  const [mode, setMode] = useState<NetworkMode>('Standalone');
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const user = useAuthStore(s => s.operator);

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await window.electronAPI.getNetworkStatus();
      if (res.success && res.data) {
        setStatus(res.data);
        if (!saving) setMode(res.data.mode);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMode = async () => {
    if (user?.role !== 'Admin') return alert('Only Admins can change network topology.');
    setSaving(true);
    try {
      await window.electronAPI.setNetworkMode(mode);
      await fetchStatus();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleConnect = async (hubName: string) => {
    try {
      await window.electronAPI.connectToHub(hubName);
      await fetchStatus();
    } catch (e: any) {
      alert(e.message);
    }
  };

  if (loading && !status) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Server className="w-5 h-5 text-primary" /> Local Network Topology
          </CardTitle>
          <CardDescription>
            Configure how this computer communicates with other clinic workstations.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-xs space-y-2">
            <label className="text-sm font-semibold">Operating Mode</label>
            <Select value={mode} onValueChange={(v: NetworkMode) => setMode(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select mode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Standalone">Standalone (Isolated)</SelectItem>
                <SelectItem value="Hub">Hub (Primary Database Server)</SelectItem>
                <SelectItem value="Node">Node (Client Workstation)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground pt-1">
              {mode === 'Standalone' && 'Operates independently. Does not sync with other computers.'}
              {mode === 'Hub' && 'Hosts the database. Other computers will connect to this machine.'}
              {mode === 'Node' && 'Connects to a Hub. Data is synced to the primary server.'}
            </p>
          </div>
          
          <Button onClick={handleSaveMode} disabled={saving || mode === status?.mode}>
            {saving ? 'Applying...' : 'Apply Topology'}
          </Button>

          {status?.mode === 'Hub' && (
            <div className="mt-4 p-4 bg-primary/10 rounded-lg flex items-center gap-3 border border-primary/20">
              {status.isHubRunning ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : <AlertCircle className="w-5 h-5 text-yellow-500" />}
              <div>
                <p className="text-sm font-bold">{status.isHubRunning ? 'Hub Active & Broadcasting' : 'Hub Starting...'}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Other workstations on the local network can now auto-discover this machine.</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {status?.mode === 'Node' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Wifi className="w-5 h-5 text-blue-500" /> Discovered Hubs
            </CardTitle>
            <CardDescription>
              Searching for active HFPIS Hubs on the local network...
            </CardDescription>
          </CardHeader>
          <CardContent>
            {status.discoveredHubs?.length === 0 ? (
              <div className="py-8 text-center border border-dashed rounded-lg flex flex-col items-center">
                <Search className="w-8 h-8 text-muted-foreground animate-pulse mb-2" />
                <p className="text-sm text-muted-foreground">Scanning via Bonjour (mDNS)...</p>
              </div>
            ) : (
              <div className="space-y-3">
                {status.discoveredHubs.map((hub: any) => (
                  <div key={hub.name} className="flex items-center justify-between p-3 border rounded-lg bg-card">
                    <div>
                      <p className="font-semibold text-sm">{hub.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{hub.addresses[0]}:{hub.port}</p>
                    </div>
                    <Button 
                      variant={status.activeHub?.name === hub.name ? 'secondary' : 'default'}
                      onClick={() => handleConnect(hub.name)}
                    >
                      {status.activeHub?.name === hub.name ? 'Connected' : 'Connect'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
