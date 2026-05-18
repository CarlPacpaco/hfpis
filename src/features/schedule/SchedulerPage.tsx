import { useState, useEffect, useMemo } from 'react';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { Plus } from 'lucide-react';
import { Calendar, dateFnsLocalizer, Views } from 'react-big-calendar';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { enUS } from 'date-fns/locale/en-US';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { AppointmentModel as Appointment, PatientModel as Patient } from '@/types/models';

const locales = { 'en-US': enUS };
const localizer = dateFnsLocalizer({ format, parse, startOfWeek, getDay, locales });

const scheduleSchema = z.object({
  patient_id: z.string().min(1, 'Patient is required'),
  scheduled_at: z.string().min(1, 'Time is required'),
  notes: z.string().optional(),
});

export function SchedulerPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const form = useForm<z.infer<typeof scheduleSchema>>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: { patient_id: '', scheduled_at: '', notes: '' },
  });

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [aptRes, patRes] = await Promise.all([
        window.electronAPI.getAppointments(),
        window.electronAPI.getPatients(),
      ]);
      if (aptRes.success && aptRes.data) setAppointments(aptRes.data);
      if (patRes.success && patRes.data) setPatients(patRes.data);
    } finally {
      setLoading(false);
    }
  };

  const calendarEvents = useMemo(
    () =>
      appointments.map((apt) => ({
        id: apt.id,
        title: apt.patient_name || 'Patient',
        start: new Date(apt.scheduled_at),
        end: new Date(new Date(apt.scheduled_at).getTime() + 60 * 60 * 1000),
        status: apt.status,
      })),
    [appointments],
  );

  const onSubmit = async (data: z.infer<typeof scheduleSchema>) => {
    try {
      const res = await window.electronAPI.createAppointment(data);
      if (res.success) {
        setIsModalOpen(false);
        form.reset();
        loadAllData();
      }
    } catch (err) {
      console.error('Submission error:', err);
    }
  };

  const eventPropGetter = (event: { status?: string }) => {
    const classes: Record<string, string> = {
      Scheduled: 'schedule-event schedule-event--scheduled',
      Completed: 'schedule-event schedule-event--completed',
      Cancelled: 'schedule-event schedule-event--cancelled',
      'No-show': 'schedule-event schedule-event--noshow',
    };

    return { className: classes[event.status || 'Scheduled'] || classes.Scheduled };
  };

  return (
    <div className="flex-1 bg-background p-4 md:p-6">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4 md:gap-6">
        <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 md:flex-row md:items-center md:justify-between md:p-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Clinic Schedule</h2>
            <p className="text-sm text-muted-foreground">Classic monthly calendar view for clinic appointments.</p>
          </div>

          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="w-full md:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                New Appointment
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[460px]">
              <DialogHeader>
                <DialogTitle>New Appointment</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="patient_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Patient</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select patient" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {patients.map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.full_name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="scheduled_at"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date and Time</FormLabel>
                        <FormControl>
                          <Input type="datetime-local" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="Reason, reminders, or special instructions" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="submit" className="w-full">
                    Schedule Appointment
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Month View</CardTitle>
            <CardDescription>Clean monthly grid similar to standard web calendars.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex h-[72vh] min-h-[600px] items-center justify-center">
                <LoadingSpinner />
              </div>
            ) : (
              <div className="schedule-calendar schedule-calendar--classic h-[72vh] min-h-[600px] w-full overflow-hidden rounded-xl border bg-card p-3">
                <Calendar
                  localizer={localizer}
                  events={calendarEvents}
                  defaultView={Views.MONTH}
                  views={[Views.MONTH]}
                  popup
                  eventPropGetter={eventPropGetter}
                  className="h-full"
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
