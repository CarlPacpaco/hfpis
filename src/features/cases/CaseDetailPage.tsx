import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Edit, ArrowLeft, Printer, FileText, Stethoscope } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export function CaseDetailPage() {
  const { id: patientId, caseId } = useParams<{ id: string; caseId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<{ case: MedicalCase & { doctor_name?: string }; vitals: Vitals[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (caseId) loadCase(caseId);
  }, [caseId]);

  const loadCase = async (cid: string) => {
    try {
      const res = await window.electronAPI.getMedicalCase(cid);
      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex-1 flex justify-center py-12"><LoadingSpinner size="lg" /></div>;
  if (!data) return <div className="flex-1 flex justify-center py-12">Case not found.</div>;

  const { case: medCase, vitals } = data;
  const currentVitals = vitals[0];

  return (
    <div className="flex-1 flex flex-col bg-muted/10 overflow-hidden">
      <div className="bg-card border-b px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/patient/${patientId}`)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h2 className="text-xl font-bold tracking-tight">Medical Record</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-mono text-muted-foreground">{medCase.id}</span>
              <span className="text-xs text-muted-foreground">&bull;</span>
              <span className="text-xs text-muted-foreground">Created {new Date(medCase.created_at).toLocaleString()}</span>
              {medCase.doctor_name && (
                <>
                  <span className="text-xs text-muted-foreground">&bull;</span>
                  <span className="text-xs font-semibold text-primary">Dr. {medCase.doctor_name}</span>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="w-4 h-4 mr-2" /> Print
          </Button>
          <Button onClick={() => navigate(`/patient/${patientId}/case/${caseId}/edit`)}>
            <Edit className="w-4 h-4 mr-2" /> Edit Record
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b bg-muted/20">
              <CardTitle className="text-sm font-semibold flex items-center tracking-wide uppercase text-muted-foreground">
                <FileText className="w-4 h-4 mr-2 text-primary" /> Clinical Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Chief Complaint</h3>
                <p className="text-base font-medium">{medCase.chief_complaint || 'None recorded'}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4 border-t pt-4">
                <div>
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Diagnosis</h3>
                  <p className="text-base font-semibold text-primary">{medCase.diagnosis || 'Pending'}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">ICD-10 Code</h3>
                  <p className="text-sm font-mono bg-muted inline-block px-2 py-1 rounded">{medCase.icd10_code || 'N/A'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {currentVitals && (
            <Card>
              <CardHeader className="pb-3 border-b bg-muted/20">
                <CardTitle className="text-sm font-semibold flex items-center tracking-wide uppercase text-muted-foreground">
                  <Stethoscope className="w-4 h-4 mr-2 text-primary" /> Vitals
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-muted-foreground">BP</span>
                    <p className="font-mono text-lg">{currentVitals.bp_systolic || '-'}/{currentVitals.bp_diastolic || '-'}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-muted-foreground">HR</span>
                    <p className="font-mono text-lg">{currentVitals.heart_rate || '-'} <span className="text-xs">bpm</span></p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-muted-foreground">Temp</span>
                    <p className="font-mono text-lg">{currentVitals.temperature || '-'} <span className="text-xs">°C</span></p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-muted-foreground">Weight</span>
                    <p className="font-mono text-lg">{currentVitals.weight || '-'} <span className="text-xs">kg</span></p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-muted-foreground">Height</span>
                    <p className="font-mono text-lg">{currentVitals.height || '-'} <span className="text-xs">cm</span></p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-3 border-b bg-muted/20">
              <CardTitle className="text-sm font-semibold flex items-center tracking-wide uppercase text-muted-foreground">
                <FileText className="w-4 h-4 mr-2 text-primary" /> Notes
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="prose prose-sm max-w-none text-foreground whitespace-pre-wrap">
                {medCase.notes || 'No notes provided.'}
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
