import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';

export function PatientIndexPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const rowsPerPage = 15;

  useEffect(() => {
    loadPatients();
  }, []);

  const loadPatients = async () => {
    try {
      const res = await window.electronAPI.getPatients();
      if (res.success && res.data) {
        setPatients(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = patients.filter(p => 
    p.full_name.toLowerCase().includes(search.toLowerCase()) || 
    p.id.toLowerCase().includes(search.toLowerCase())
  );

  const paginatedPatients = filteredPatients.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const totalPages = Math.ceil(filteredPatients.length / rowsPerPage);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-6 bg-background overflow-hidden flex flex-col h-full">
      <div className="flex items-center justify-between shrink-0">
        <h2 className="text-2xl font-bold tracking-tight">Patient Directory</h2>
        <div className="flex items-center gap-2">
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search name or ID..."
              className="pl-8 bg-card"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <Button onClick={() => navigate('/register')}>
            <UserPlus className="mr-2 h-4 w-4" />
            Register Patient
          </Button>
        </div>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden">
        <CardContent className="p-0 flex-1 overflow-auto">
          {filteredPatients.length === 0 ? (
            <div className="p-6">
              <EmptyState 
                title="No patients found" 
                description={search ? "Adjust your search filters." : "Register the first patient to get started."} 
                actionLabel={search ? "Clear Search" : "Register Patient"}
                onAction={() => search ? setSearch('') : navigate('/register')}
              />
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-secondary/50 sticky top-0 z-10 shadow-sm">
                <TableRow>
                  <TableHead className="w-[120px] h-9 text-xs font-semibold uppercase">ID</TableHead>
                  <TableHead className="h-9 text-xs font-semibold uppercase">Full Name</TableHead>
                  <TableHead className="h-9 text-xs font-semibold uppercase">DOB</TableHead>
                  <TableHead className="h-9 text-xs font-semibold uppercase">Sex</TableHead>
                  <TableHead className="h-9 text-xs font-semibold uppercase">Latest Diagnosis</TableHead>
                  <TableHead className="text-right h-9 text-xs font-semibold uppercase pr-4">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedPatients.map((patient) => (
                  <TableRow key={patient.id} className="hover:bg-muted/50 transition-none cursor-pointer" onClick={() => navigate(`/patient/${patient.id}`)}>
                    <TableCell className="py-2 text-sm tabular-nums font-mono text-muted-foreground">{patient.id.split('-')[1] || patient.id}</TableCell>
                    <TableCell className="py-2 text-sm font-semibold">{patient.full_name}</TableCell>
                    <TableCell className="py-2 text-sm tabular-nums">{patient.dob}</TableCell>
                    <TableCell className="py-2 text-sm">{patient.sex}</TableCell>
                    <TableCell className="py-2 text-sm text-muted-foreground">{patient.latest_diagnosis || 'None'}</TableCell>
                    <TableCell className="py-2 text-right pr-4">
                      <Button variant="ghost" size="sm" className="h-8 text-xs font-semibold">
                        View Record
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t bg-card shrink-0">
            <p className="text-sm text-muted-foreground tabular-nums">
              Showing {(page - 1) * rowsPerPage + 1} to {Math.min(page * rowsPerPage, filteredPatients.length)} of {filteredPatients.length}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
