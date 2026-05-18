import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Download, Filter, Search, ChevronLeft, ChevronRight, Activity, ShieldAlert } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/badge';

const ACTIONS = [
  'LOGIN', 'LOGOUT', 
  'CREATE_PATIENT', 'UPDATE_PATIENT', 'ARCHIVE_PATIENT',
  'CREATE_CASE', 'UPDATE_CASE', 
  'CREATE_APPOINTMENT', 'UPDATE_APPOINTMENT_STATUS',
  'CREATE_VITALS', 'UPDATE_VITALS',
  'UPLOAD_ATTACHMENT', 'DELETE_ATTACHMENT'
];

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Filters
  const [page, setPage] = useState(1);
  const limit = 20;
  const [username, setUsername] = useState('');
  const [action, setAction] = useState<string>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchLogs();
  }, [page, action, startDate, endDate]); // Trigger fetch on filter changes (debounced search handled via submit)

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const filters: AuditLogFilters = {
        page,
        limit,
        action: action === 'all' ? undefined : action,
        username: username || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined
      };
      
      const res = await window.electronAPI.getAuditLogs(filters);
      if (res.success && res.data) {
        setLogs(res.data.logs);
        setTotal(res.data.total);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const filters: AuditLogFilters = {
        action: action === 'all' ? undefined : action,
        username: username || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined
      };
      const res = await window.electronAPI.exportAuditLogs(filters);
      if (res.success && res.data) {
        alert('Audit logs exported successfully to ' + res.data);
      } else if (res.error !== 'Cancelled') {
        alert('Export failed: ' + res.error);
      }
    } catch (err) {
      console.error(err);
      alert('Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const formatMetadata = (meta?: string) => {
    if (!meta || meta === '{}') return '-';
    try {
      const parsed = JSON.parse(meta);
      return Object.entries(parsed).map(([k, v]) => `${k}: ${v}`).join(' | ');
    } catch {
      return meta;
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="flex-1 p-6 bg-background overflow-hidden flex flex-col">
      <div className="flex items-center justify-between mb-6 shrink-0">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center">
            <ShieldAlert className="w-6 h-6 mr-2 text-primary" /> Security Audit Logs
          </h2>
          <p className="text-sm text-muted-foreground">Immutable record of all sensitive system operations.</p>
        </div>
        
        <Button variant="outline" onClick={handleExport} disabled={exporting || total === 0}>
          {exporting ? <LoadingSpinner className="mr-2" /> : <Download className="h-4 w-4 mr-2" />} 
          Export CSV
        </Button>
      </div>

      <Card className="shrink-0 mb-6">
        <CardContent className="p-4">
          <form onSubmit={handleSearch} className="flex flex-wrap gap-4 items-end">
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase text-muted-foreground">User Search</label>
              <div className="relative w-48">
                <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Username..." 
                  className="pl-8 h-9" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1 w-48">
              <label className="text-xs font-semibold uppercase text-muted-foreground">Action Type</label>
              <Select value={action} onValueChange={(v) => { setAction(v); setPage(1); }}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="All Actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  {ACTIONS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase text-muted-foreground">From Date</label>
              <Input type="date" className="h-9 w-36" value={startDate} onChange={(e) => { setStartDate(e.target.value); setPage(1); }} />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase text-muted-foreground">To Date</label>
              <Input type="date" className="h-9 w-36" value={endDate} onChange={(e) => { setEndDate(e.target.value); setPage(1); }} />
            </div>

            <Button type="submit" className="h-9">Search</Button>
          </form>
        </CardContent>
      </Card>

      <Card className="flex-1 flex flex-col overflow-hidden">
        <CardHeader className="bg-secondary/20 pb-4 shrink-0 border-b flex-row justify-between items-center">
          <CardTitle className="text-lg">System Events</CardTitle>
          <span className="text-sm font-medium text-muted-foreground">{total} Records Found</span>
        </CardHeader>
        <CardContent className="p-0 flex-1 overflow-auto">
          {loading ? (
            <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
          ) : logs.length === 0 ? (
            <div className="py-12">
              <EmptyState title="No logs found" description="No audit events match your current filter." />
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/50 sticky top-0">
                <TableRow>
                  <TableHead className="w-[180px]">Timestamp</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss')}
                    </TableCell>
                    <TableCell className="font-medium text-sm">
                      {log.username || 'System'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[10px] tracking-wider bg-primary/5">
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {log.target_table && <span className="text-muted-foreground uppercase mr-1">{log.target_table}:</span>}
                      <span className="font-mono">{log.target_id || '-'}</span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-xs truncate" title={formatMetadata(log.metadata)}>
                      {formatMetadata(log.metadata)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
        <div className="border-t p-4 flex items-center justify-between bg-card shrink-0">
          <div className="text-sm text-muted-foreground">
            Showing {((page - 1) * limit) + 1} to {Math.min(page * limit, total)} of {total} records
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium w-24 text-center">Page {page} of {Math.max(1, totalPages)}</span>
            <Button variant="outline" size="icon" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
