import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Edit, Calendar as CalendarIcon, Activity, FileText, File, ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { AttachmentManager } from '@/features/attachments/AttachmentManager';

export function PatientProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<{ patient: Patient; cases: MedicalCase[], appointments: Appointment[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) loadProfile(id);
  }, [id]);

  const loadProfile = async (patientId: string) => {
    try {
      const [profRes, aptRes] = await Promise.all([
        window.electronAPI.getPatientProfile(patientId),
        window.electronAPI.getPatientAppointments(patientId)
      ]);
      if (profRes.success && profRes.data) {
        setData({ ...profRes.data, appointments: aptRes.data || [] });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex-1 flex items-center justify-center"><LoadingSpinner size="lg" /></div>;
  }

  if (!data || !data.patient) {
    return <EmptyState title="Patient Not Found" description="The requested patient ID does not exist or has been archived." />;
  }

  const { patient, cases } = data;

  const calculateAge = (dob: string) => {
    const diff = Date.now() - new Date(dob).getTime();
    const ageDate = new Date(diff);
    return Math.abs(ageDate.getUTCFullYear() - 1970);
  };

  return (
    <div className="flex-1 flex flex-col bg-background overflow-hidden">
      {/* Header Profile Card */}
      <div className="border-b bg-card px-6 py-6 shrink-0">
        <div className="flex items-start justify-between max-w-6xl mx-auto">
          <div className="flex gap-6 items-center">
            <Button variant="ghost" size="icon" onClick={() => navigate('/patients')} className="self-start mt-1">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            
            <div className="bg-white p-2 rounded-lg border shadow-sm shrink-0">
              <QRCodeSVG value={patient.id} size={80} level="M" />
            </div>
            
            <div className="space-y-2">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">{patient.full_name}</h1>
                <p className="text-sm text-muted-foreground font-mono">ID: {patient.id}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{patient.sex}</Badge>
                <Badge variant="secondary">{calculateAge(patient.dob)} yrs ({patient.dob})</Badge>
                {patient.blood_type && <Badge variant="destructive">{patient.blood_type}</Badge>}
              </div>
            </div>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate(`/patient/${patient.id}/edit`)}>
              <Edit className="mr-2 h-4 w-4" /> Edit Profile
            </Button>
            <Button onClick={() => navigate(`/patient/${patient.id}/new-case`)}>
              <FileText className="mr-2 h-4 w-4" /> New Case
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content Tabs */}
      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-6xl mx-auto h-full">
          <Tabs defaultValue="overview" className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-5 h-12 mb-6 shrink-0">
              <TabsTrigger value="overview" className="h-full">Overview</TabsTrigger>
              <TabsTrigger value="cases" className="h-full"><Activity className="w-4 h-4 mr-2"/> Cases</TabsTrigger>
              <TabsTrigger value="vitals" className="h-full"><Activity className="w-4 h-4 mr-2"/> Vitals Trends</TabsTrigger>
              <TabsTrigger value="attachments" className="h-full"><File className="w-4 h-4 mr-2"/> Files</TabsTrigger>
              <TabsTrigger value="appointments" className="h-full"><CalendarIcon className="w-4 h-4 mr-2"/> Appointments</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6 m-0">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Demographics & Contact</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Civil Status</p>
                    <p className="text-sm font-medium">{patient.civil_status || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">PhilHealth ID</p>
                    <p className="text-sm font-medium">{patient.philhealth_id || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Contact Number</p>
                    <p className="text-sm font-medium">{patient.contact_number || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Address</p>
                    <p className="text-sm font-medium">{patient.address || '-'}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Emergency Contact</p>
                    <p className="text-sm font-medium">{patient.emergency_contact_name || '-'} ({patient.emergency_contact_number || '-'})</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Medical Alerts</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Known Allergies</p>
                    <p className="text-sm text-destructive font-semibold">{patient.known_allergies || 'None recorded'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Current Medications</p>
                    <p className="text-sm font-medium">{patient.current_medications || 'None recorded'}</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="cases" className="m-0 flex-1 h-full">
              <Card className="h-full flex flex-col">
                <CardHeader className="shrink-0 border-b pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Medical Cases</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="p-0 flex-1 overflow-auto">
                  {cases.length === 0 ? (
                    <div className="p-6">
                      <EmptyState 
                        title="No medical cases" 
                        description="Start by creating an initial case or intake note."
                        actionLabel="Create Case"
                        onAction={() => navigate(`/patient/${patient.id}/new-case`)}
                      />
                    </div>
                  ) : (
                    <div className="divide-y">
                      {cases.map(c => (
                        <div key={c.id} className="p-4 hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => navigate(`/patient/${patient.id}/case/${c.id}`)}>
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h3 className="font-semibold text-primary">{c.chief_complaint}</h3>
                              <p className="text-sm font-medium text-foreground">{c.diagnosis || 'Pending Diagnosis'}</p>
                            </div>
                            <span className="text-xs text-muted-foreground tabular-nums bg-secondary px-2 py-1 rounded">
                              {new Date(c.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          {c.notes && (
                            <p className="text-sm text-muted-foreground line-clamp-2 mt-2 border-l-2 border-border pl-3">
                              {c.notes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Empty states for other tabs to be implemented in their respective modules */}
            <TabsContent value="vitals" className="m-0">
               <EmptyState title="Vitals Trends" description="Vitals module will be integrated here." />
            </TabsContent>
            <TabsContent value="attachments" className="m-0 h-full flex flex-col">
               <AttachmentManager patientId={patient.id} />
            </TabsContent>
            <TabsContent value="appointments" className="m-0 flex-1 h-full">
              <Card className="h-full flex flex-col">
                <CardHeader className="shrink-0 border-b pb-4">
                  <CardTitle className="text-lg">Patient Appointments</CardTitle>
                </CardHeader>
                <CardContent className="p-0 flex-1 overflow-auto">
                  {data.appointments.length === 0 ? (
                    <div className="p-6">
                      <EmptyState 
                        title="No appointments" 
                        description="This patient has no scheduling history."
                        actionLabel="Schedule Appointment"
                        onAction={() => navigate('/schedule')}
                      />
                    </div>
                  ) : (
                    <div className="divide-y">
                      {data.appointments.map(apt => (
                        <div key={apt.id} className="p-4 hover:bg-muted/30 transition-colors">
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-foreground">
                                {new Date(apt.scheduled_at).toLocaleDateString()} at {new Date(apt.scheduled_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                              </h3>
                              <StatusBadge status={apt.status} />
                            </div>
                          </div>
                          {apt.notes && (
                            <p className="text-sm text-muted-foreground mt-2 border-l-2 border-border pl-3">
                              {apt.notes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

          </Tabs>
        </div>
      </div>
    </div>
  );
}
