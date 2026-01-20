'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { graphqlRequest } from '@/lib/api';
import { GET_MY_APPOINTMENTS, CANCEL_APPOINTMENT } from '@/lib/queries';
import { Appointment } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Scissors,
  Calendar,
  Clock,
  User,
  Plus,
  LogOut,
  Bell,
  X,
  Star,
} from 'lucide-react';
import { format, isPast, parseISO } from 'date-fns';
import { toast, Toaster } from 'sonner';

export default function HomePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, checkAuth, logout } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAppointments();
    }
  }, [isAuthenticated]);

  const fetchAppointments = async () => {
    try {
      const data = await graphqlRequest<{ myAppointments: Appointment[] }>(GET_MY_APPOINTMENTS);
      setAppointments(data.myAppointments);
    } catch (error) {
      console.error('Failed to fetch appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this appointment?')) {
      return;
    }

    try {
      await graphqlRequest(CANCEL_APPOINTMENT, { id });
      toast.success('Appointment cancelled');
      fetchAppointments();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to cancel appointment');
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      BOOKED: 'bg-blue-100 text-blue-800',
      ON_PROCESSING: 'bg-purple-100 text-purple-800',
      PAYMENT_PENDING: 'bg-orange-100 text-orange-800',
      COMPLETE: 'bg-green-100 text-green-800',
      CANCELED: 'bg-red-100 text-red-800',
    };
    return (
      <Badge className={variants[status] || 'bg-gray-100 text-gray-800'}>
        {status.replace('_', ' ')}
      </Badge>
    );
  };

  const upcomingAppointments = appointments.filter(
    (apt) => !isPast(parseISO(`${apt.date}T${apt.endTime}`)) && apt.status !== 'CANCELED' && apt.status !== 'COMPLETE'
  );

  const pastAppointments = appointments.filter(
    (apt) => isPast(parseISO(`${apt.date}T${apt.endTime}`)) || apt.status === 'CANCELED' || apt.status === 'COMPLETE'
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 to-purple-50">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
          <p className="text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      <Toaster position="top-center" />

      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-pink-600 rounded-full flex items-center justify-center">
              <Scissors className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-900">Salon Booking</h1>
              <p className="text-sm text-slate-500">Welcome, {user?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => router.push('/reviews')}>
              <Star className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => router.push('/notifications')}>
              <Bell className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => router.push('/profile')}>
              <User className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={logout}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Book New Appointment Button */}
        <Button
          className="w-full py-6 text-lg bg-pink-600 hover:bg-pink-700"
          onClick={() => router.push('/book')}
        >
          <Plus className="h-5 w-5 mr-2" />
          Book New Appointment
        </Button>

        {/* Upcoming Appointments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Calendar className="h-5 w-5 text-pink-600" />
              Upcoming Appointments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600"></div>
              </div>
            ) : upcomingAppointments.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Calendar className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                <p>No upcoming appointments</p>
                <p className="text-sm">Book your next appointment now!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="p-4 border rounded-lg bg-white shadow-sm"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <div className="flex items-center gap-2 text-sm text-slate-600 mb-1">
                          <Calendar className="h-4 w-4" />
                          {format(new Date(apt.date), 'EEEE, MMMM d, yyyy')}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <Clock className="h-4 w-4" />
                          {apt.startTime} - {apt.endTime}
                        </div>
                      </div>
                      {getStatusBadge(apt.status)}
                    </div>

                    <div className="mb-3">
                      <p className="font-medium">
                        {apt.services?.map((s) => s.service?.name).join(', ')}
                      </p>
                      <div className="flex items-center gap-1 text-sm text-slate-500 mt-1">
                        <User className="h-4 w-4" />
                        {apt.staff?.user?.name}
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-pink-600">
                        Rs. {apt.totalAmount?.toLocaleString()}
                      </span>
                      {(apt.status === 'PENDING' || apt.status === 'BOOKED') && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-600 border-red-200 hover:bg-red-50"
                          onClick={() => handleCancelAppointment(apt.id)}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Past Appointments */}
        {pastAppointments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-slate-600">
                <Clock className="h-5 w-5" />
                Past Appointments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pastAppointments.slice(0, 5).map((apt) => (
                  <div
                    key={apt.id}
                    className="p-3 border rounded-lg bg-slate-50"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-sm text-slate-600">
                          {format(new Date(apt.date), 'MMM d, yyyy')} at {apt.startTime}
                        </p>
                        <p className="font-medium text-sm">
                          {apt.services?.map((s) => s.service?.name).join(', ')}
                        </p>
                      </div>
                      {getStatusBadge(apt.status)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
