import { useState } from 'react';
import { DownloadCloud, UploadCloud, AlertTriangle, Key } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/stores/authStore';

export function BackupManager() {
  const [backupKey, setBackupKey] = useState<string | null>(null);
  const [restoreKey, setRestoreKey] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Only Admin can perform backups
  const user = useAuthStore(s => s.operator);
  if (user?.role !== 'Admin') {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Access Denied</AlertTitle>
        <AlertDescription>
          Only system administrators can access backup and recovery controls.
        </AlertDescription>
      </Alert>
    );
  }

  const handleBackup = async () => {
    setIsProcessing(true);
    setBackupKey(null);
    try {
      const res = await window.electronAPI.backupCreate({ userId: user.id });
      if (res.success && res.data) {
        setBackupKey(res.data.backupKey);
      } else if (res.error !== 'Cancelled') {
        alert('Backup failed: ' + res.error);
      }
    } catch (err) {
      alert('An error occurred during backup.');
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestore = async () => {
    if (!restoreKey) {
      alert('Please enter the Recovery Key associated with the backup file.');
      return;
    }
    
    if (!confirm('WARNING: Restoring a backup will instantly overwrite the current live database. Any data entered since the backup will be permanently lost. Are you absolutely sure you want to proceed?')) {
      return;
    }

    setIsProcessing(true);
    try {
      const res = await window.electronAPI.backupRestore({ userId: user.id, backupKey: restoreKey });
      if (res.success) {
        // App will automatically restart in Node process
        alert('Restore staged successfully. The system will now reboot.');
      } else if (res.error !== 'Cancelled') {
        alert('Restore failed: ' + res.error);
      }
    } catch (err) {
      alert('An error occurred during restore.');
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <DownloadCloud className="w-5 h-5 text-primary" /> Create Backup
          </CardTitle>
          <CardDescription>
            Export an encrypted SQLite database copy for safekeeping.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            The database is encrypted using military-grade SQLCipher. To restore the database on a different machine, you MUST have the <strong>Recovery Key</strong> generated during this export.
          </p>
          <Button onClick={handleBackup} disabled={isProcessing}>
            {isProcessing ? 'Processing...' : 'Export Database'}
          </Button>

          {backupKey && (
            <Alert className="mt-4 border-green-500 bg-green-500/10">
              <Key className="h-4 w-4 text-green-500" />
              <AlertTitle className="text-green-700 dark:text-green-400">Save This Recovery Key</AlertTitle>
              <AlertDescription className="mt-2">
                <p className="mb-2">You must print or securely save this key. If the system crashes, this key is the only way to decrypt your backup file.</p>
                <code className="block p-3 rounded bg-black/10 dark:bg-black/50 font-mono text-sm break-all select-all">
                  {backupKey}
                </code>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2 text-destructive">
            <UploadCloud className="w-5 h-5" /> Restore Database
          </CardTitle>
          <CardDescription>
            Overwrite the current database with a previous backup.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>High Risk Operation</AlertTitle>
            <AlertDescription>
              Restoring a backup permanently overwrites the active database. The application will immediately force restart upon successful extraction.
            </AlertDescription>
          </Alert>

          <div className="space-y-2 max-w-md">
            <label className="text-sm font-semibold">Recovery Key</label>
            <Input 
              type="password" 
              placeholder="Paste the Recovery Key here..." 
              value={restoreKey}
              onChange={(e) => setRestoreKey(e.target.value)}
              disabled={isProcessing}
            />
            <p className="text-xs text-muted-foreground">This is required to decrypt the selected `.db` file.</p>
          </div>

          <Button variant="destructive" onClick={handleRestore} disabled={isProcessing || !restoreKey}>
            {isProcessing ? 'Processing...' : 'Select File & Restore'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
