import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, ArrowLeft, Activity, FileText, Stethoscope, AlertTriangle } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export function ClinicalEntryPage() {
  const { id: patientId, caseId } = useParams<{ id: string; caseId?: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');

  const { register, watch, reset, getValues } = useForm({
    defaultValues: {
      chief_complaint: '',
      diagnosis: '',
      icd10_code: '',
      notes: '',
      bp_systolic: '',
      bp_diastolic: '',
      temperature: '',
      heart_rate: '',
      weight: '',
      height: '',
      vitals_id: ''
    }
  });

  // Watch values for autosave
  const formData = watch();

  useEffect(() => {
    initializeCase();
  }, [caseId]);

  const initializeCase = async () => {
    if (!patientId) return;

    if (!caseId) {
      // Create blank case to enable autosave immediately
      const res = await window.electronAPI.createMedicalCase({ patient_id: patientId });
      if (res.success && res.data) {
        navigate(`/patient/${patientId}/case/${res.data}`, { replace: true });
      }
      return;
    }

    // Load existing case
    try {
      const res = await window.electronAPI.getMedicalCase(caseId);
      if (res.success && res.data) {
        const c = res.data.case;
        const v = res.data.vitals && res.data.vitals.length > 0 ? res.data.vitals[0] : null;

        reset({
          chief_complaint: c.chief_complaint || '',
          diagnosis: c.diagnosis || '',
          icd10_code: c.icd10_code || '',
          notes: c.notes || '',
          vitals_id: v?.id || '',
          bp_systolic: v?.bp_systolic?.toString() || '',
          bp_diastolic: v?.bp_diastolic?.toString() || '',
          temperature: v?.temperature?.toString() || '',
          heart_rate: v?.heart_rate?.toString() || '',
          weight: v?.weight?.toString() || '',
          height: v?.height?.toString() || '',
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Debounced Autosave
  useEffect(() => {
    if (loading || !caseId) return;

    const timeoutId = setTimeout(() => {
      saveCase(getValues());
    }, 1500);

    return () => clearTimeout(timeoutId);
  }, [formData]); // Re-run when form data changes

  const saveCase = async (data: any) => {
    if (!caseId || !patientId) return;
    setSaveStatus('saving');

    try {
      await Promise.all([
        window.electronAPI.updateMedicalCase({
          id: caseId,
          chief_complaint: data.chief_complaint,
          diagnosis: data.diagnosis,
          icd10_code: data.icd10_code,
          notes: data.notes,
        }),
        (data.bp_systolic || data.temperature || data.weight || data.heart_rate) ? 
        window.electronAPI.saveVitals({
          id: data.vitals_id || undefined,
          case_id: caseId,
          patient_id: patientId,
          bp_systolic: data.bp_systolic ? parseInt(data.bp_systolic) : null,
          bp_diastolic: data.bp_diastolic ? parseInt(data.bp_diastolic) : null,
          temperature: data.temperature ? parseFloat(data.temperature) : null,
          heart_rate: data.heart_rate ? parseInt(data.heart_rate) : null,
          weight: data.weight ? parseFloat(data.weight) : null,
          height: data.height ? parseFloat(data.height) : null,
        }) : Promise.resolve()
      ]);
      setSaveStatus('saved');
    } catch (err) {
      console.error(err);
      setSaveStatus('error');
    }
  };

  if (loading) return <div className="flex-1 flex justify-center py-12"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="flex-1 flex flex-col bg-muted/10 overflow-hidden">
      <div className="bg-card border-b px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/patient/${patientId}`)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h2 className="text-xl font-bold tracking-tight">Clinical Workspace</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-mono text-muted-foreground">{caseId}</span>
              {saveStatus === 'saving' && <span className="text-xs text-amber-600 flex items-center"><Activity className="w-3 h-3 mr-1 animate-pulse" /> Autosaving...</span>}
              {saveStatus === 'saved' && <span className="text-xs text-emerald-600 flex items-center"><Save className="w-3 h-3 mr-1" /> All changes saved</span>}
              {saveStatus === 'error' && <span className="text-xs text-red-600 flex items-center"><AlertTriangle className="w-3 h-3 mr-1" /> Error saving</span>}
            </div>
          </div>
        </div>
        <Button variant="outline" onClick={() => saveCase(getValues())}>
          <Save className="w-4 h-4 mr-2" /> Force Save
        </Button>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader className="pb-3 border-b bg-muted/20">
                <CardTitle className="text-sm font-semibold flex items-center tracking-wide uppercase text-muted-foreground">
                  <AlertTriangle className="w-4 h-4 mr-2 text-primary" /> Subjective & Assessment
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div>
                  <label className="text-xs font-semibold mb-1 block">Chief Complaint</label>
                  <Input {...register('chief_complaint')} placeholder="Brief description of symptoms..." className="font-medium bg-background" />
                </div>
                <div className="grid grid-cols-4 gap-4">
                  <div className="col-span-3">
                    <label className="text-xs font-semibold mb-1 block">Working Diagnosis</label>
                    <Input {...register('diagnosis')} placeholder="Clinical diagnosis..." className="bg-background" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold mb-1 block">ICD-10 Code</label>
                    <Input {...register('icd10_code')} placeholder="e.g. J01.9" className="font-mono text-sm bg-background uppercase" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="flex-1">
              <CardHeader className="pb-3 border-b bg-muted/20">
                <CardTitle className="text-sm font-semibold flex items-center tracking-wide uppercase text-muted-foreground">
                  <FileText className="w-4 h-4 mr-2 text-primary" /> Clinical Notes & Plan
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Textarea 
                  {...register('notes')} 
                  placeholder="Enter detailed clinical notes, objective findings, and treatment plan here..." 
                  className="min-h-[400px] border-0 rounded-none focus-visible:ring-0 resize-none p-4 bg-background leading-relaxed" 
                />
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader className="pb-3 border-b bg-muted/20">
                <CardTitle className="text-sm font-semibold flex items-center tracking-wide uppercase text-muted-foreground">
                  <Stethoscope className="w-4 h-4 mr-2 text-primary" /> Vitals
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold mb-1 block text-muted-foreground">BP Systolic</label>
                    <div className="relative">
                      <Input {...register('bp_systolic')} type="number" className="pr-8 tabular-nums bg-background" />
                      <span className="absolute right-2 top-2 text-xs text-muted-foreground">mmHg</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold mb-1 block text-muted-foreground">BP Diastolic</label>
                    <div className="relative">
                      <Input {...register('bp_diastolic')} type="number" className="pr-8 tabular-nums bg-background" />
                      <span className="absolute right-2 top-2 text-xs text-muted-foreground">mmHg</span>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold mb-1 block text-muted-foreground">Heart Rate</label>
                    <div className="relative">
                      <Input {...register('heart_rate')} type="number" className="pr-8 tabular-nums bg-background" />
                      <span className="absolute right-2 top-2 text-xs text-muted-foreground">bpm</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold mb-1 block text-muted-foreground">Temperature</label>
                    <div className="relative">
                      <Input {...register('temperature')} type="number" step="0.1" className="pr-8 tabular-nums bg-background" />
                      <span className="absolute right-2 top-2 text-xs text-muted-foreground">°C</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold mb-1 block text-muted-foreground">Weight</label>
                    <div className="relative">
                      <Input {...register('weight')} type="number" step="0.1" className="pr-6 tabular-nums bg-background" />
                      <span className="absolute right-2 top-2 text-xs text-muted-foreground">kg</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold mb-1 block text-muted-foreground">Height</label>
                    <div className="relative">
                      <Input {...register('height')} type="number" step="0.1" className="pr-6 tabular-nums bg-background" />
                      <span className="absolute right-2 top-2 text-xs text-muted-foreground">cm</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          
        </div>
      </div>
    </div>
  );
}
