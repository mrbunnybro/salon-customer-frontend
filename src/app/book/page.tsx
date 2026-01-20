'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { graphqlRequest } from '@/lib/api';
import {
  GET_SERVICES,
  GET_STAFF,
  GET_STAFF_AVAILABILITY,
  CREATE_PENDING_APPOINTMENT,
  CONFIRM_APPOINTMENT,
} from '@/lib/queries';
import { Service, Staff, StaffAvailability } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Scissors,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  User,
  Calendar,
  CheckCircle,
} from 'lucide-react';
import { format, addDays, isSameDay } from 'date-fns';
import { toast, Toaster } from 'sonner';

type BookingStep = 'services' | 'staff' | 'datetime' | 'confirm';

export default function BookingPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, checkAuth } = useAuth();

  // Data states
  const [services, setServices] = useState<Service[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [availability, setAvailability] = useState<StaffAvailability | null>(null);

  // Selection states
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string>('');

  // UI states
  const [step, setStep] = useState<BookingStep>('services');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pendingAppointmentId, setPendingAppointmentId] = useState<string | null>(null);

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
      fetchInitialData();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (selectedStaff && selectedDate) {
      fetchAvailability();
    }
  }, [selectedStaff, selectedDate]);

  const fetchInitialData = async () => {
    try {
      const [servicesData, staffData] = await Promise.all([
        graphqlRequest<{ services: Service[] }>(GET_SERVICES),
        graphqlRequest<{ staff: Staff[] }>(GET_STAFF),
      ]);
      setServices(servicesData.services);
      setStaffList(staffData.staff);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailability = async () => {
    if (!selectedStaff) return;

    try {
      const data = await graphqlRequest<{ staffAvailability: StaffAvailability }>(
        GET_STAFF_AVAILABILITY,
        {
          staffId: selectedStaff.id,
          date: format(selectedDate, 'yyyy-MM-dd'),
        }
      );
      setAvailability(data.staffAvailability);
    } catch (error) {
      console.error('Failed to fetch availability:', error);
    }
  };

  const toggleService = (service: Service) => {
    setSelectedServices((prev) =>
      prev.find((s) => s.id === service.id)
        ? prev.filter((s) => s.id !== service.id)
        : [...prev, service]
    );
  };

  const getTotalDuration = () => {
    return selectedServices.reduce((sum, s) => sum + s.duration, 0);
  };

  const getTotalPrice = () => {
    return selectedServices.reduce((sum, s) => sum + s.price, 0);
  };

  const calculateEndTime = (startTime: string) => {
    const [hours, minutes] = startTime.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + getTotalDuration();
    const endHours = Math.floor(totalMinutes / 60);
    const endMins = totalMinutes % 60;
    return `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;
  };

  const getAvailableTimeSlots = () => {
    if (!availability?.isWorking || !availability.workingHours) return [];

    const slots: string[] = [];
    const [startH, startM] = availability.workingHours.startTime.split(':').map(Number);
    const [endH, endM] = availability.workingHours.endTime.split(':').map(Number);
    const duration = getTotalDuration();

    let currentTime = startH * 60 + startM;
    const endTime = endH * 60 + endM;

    while (currentTime + duration <= endTime) {
      const timeStr = `${Math.floor(currentTime / 60).toString().padStart(2, '0')}:${(currentTime % 60).toString().padStart(2, '0')}`;
      const slotEnd = `${Math.floor((currentTime + duration) / 60).toString().padStart(2, '0')}:${((currentTime + duration) % 60).toString().padStart(2, '0')}`;

      // Check if slot conflicts with booked appointments
      const isBooked = availability.bookedSlots?.some((slot) => {
        const bookedStart = slot.startTime;
        const bookedEnd = slot.endTime;
        return (
          (timeStr >= bookedStart && timeStr < bookedEnd) ||
          (slotEnd > bookedStart && slotEnd <= bookedEnd) ||
          (timeStr <= bookedStart && slotEnd >= bookedEnd)
        );
      });

      if (!isBooked) {
        slots.push(timeStr);
      }

      currentTime += 30; // 30-minute intervals
    }

    return slots;
  };

  const handleCreateAppointment = async () => {
    if (!selectedStaff || !selectedTime || !user?.customerProfile?.id) return;

    setSubmitting(true);
    try {
      const data = await graphqlRequest<{ createPendingAppointment: { id: string } }>(
        CREATE_PENDING_APPOINTMENT,
        {
          input: {
            customerId: user.customerProfile.id,
            staffId: selectedStaff.id,
            date: format(selectedDate, 'yyyy-MM-dd'),
            startTime: selectedTime,
            endTime: calculateEndTime(selectedTime),
            serviceIds: selectedServices.map((s) => s.id),
          },
        }
      );
      setPendingAppointmentId(data.createPendingAppointment.id);
      setStep('confirm');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create appointment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmAppointment = async () => {
    if (!pendingAppointmentId) return;

    setSubmitting(true);
    try {
      await graphqlRequest(CONFIRM_APPOINTMENT, { id: pendingAppointmentId });
      toast.success('Appointment booked successfully!');
      router.push('/');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to confirm appointment');
    } finally {
      setSubmitting(false);
    }
  };

  const nextDays = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i));

  if (isLoading || loading) {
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
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-pink-600 rounded-full flex items-center justify-center">
              <Scissors className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-lg font-semibold text-slate-900">Book Appointment</h1>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="max-w-4xl mx-auto px-4 pb-4">
          <div className="flex justify-between">
            {['services', 'staff', 'datetime', 'confirm'].map((s, i) => (
              <div key={s} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    step === s
                      ? 'bg-pink-600 text-white'
                      : ['services', 'staff', 'datetime', 'confirm'].indexOf(step) > i
                      ? 'bg-green-500 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {['services', 'staff', 'datetime', 'confirm'].indexOf(step) > i ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    i + 1
                  )}
                </div>
                {i < 3 && (
                  <div
                    className={`w-16 sm:w-24 h-1 ${
                      ['services', 'staff', 'datetime', 'confirm'].indexOf(step) > i
                        ? 'bg-green-500'
                        : 'bg-slate-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* Step 1: Select Services */}
        {step === 'services' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Select Services</h2>
            <div className="grid gap-3">
              {services.map((service) => {
                const isSelected = selectedServices.find((s) => s.id === service.id);
                return (
                  <Card
                    key={service.id}
                    className={`cursor-pointer transition-all ${
                      isSelected ? 'ring-2 ring-pink-600 bg-pink-50' : 'hover:shadow-md'
                    }`}
                    onClick={() => toggleService(service)}
                  >
                    <CardContent className="p-4 flex justify-between items-center">
                      <div>
                        <h3 className="font-medium">{service.name}</h3>
                        {service.description && (
                          <p className="text-sm text-slate-500">{service.description}</p>
                        )}
                        <div className="flex items-center gap-2 mt-1 text-sm text-slate-600">
                          <Clock className="h-4 w-4" />
                          {service.duration} min
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-pink-600">Rs. {service.price}</p>
                        {isSelected && (
                          <CheckCircle className="h-5 w-5 text-pink-600 ml-auto mt-1" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {selectedServices.length > 0 && (
              <Card className="bg-pink-50 border-pink-200">
                <CardContent className="p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm text-slate-600">
                        {selectedServices.length} service(s) selected
                      </p>
                      <p className="text-sm text-slate-600">
                        Total duration: {getTotalDuration()} min
                      </p>
                    </div>
                    <p className="text-xl font-bold text-pink-600">
                      Rs. {getTotalPrice().toLocaleString()}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            <Button
              className="w-full bg-pink-600 hover:bg-pink-700"
              disabled={selectedServices.length === 0}
              onClick={() => setStep('staff')}
            >
              Continue
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        )}

        {/* Step 2: Select Staff */}
        {step === 'staff' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Select Stylist</h2>
              <Button variant="ghost" onClick={() => setStep('services')}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </div>

            <div className="grid gap-3">
              {staffList.map((staff) => (
                <Card
                  key={staff.id}
                  className={`cursor-pointer transition-all ${
                    selectedStaff?.id === staff.id
                      ? 'ring-2 ring-pink-600 bg-pink-50'
                      : 'hover:shadow-md'
                  }`}
                  onClick={() => setSelectedStaff(staff)}
                >
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="h-12 w-12 bg-pink-100 rounded-full flex items-center justify-center">
                      <User className="h-6 w-6 text-pink-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium">{staff.user?.name}</h3>
                      {staff.bio && (
                        <p className="text-sm text-slate-500">{staff.bio}</p>
                      )}
                    </div>
                    {selectedStaff?.id === staff.id && (
                      <CheckCircle className="h-5 w-5 text-pink-600" />
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            <Button
              className="w-full bg-pink-600 hover:bg-pink-700"
              disabled={!selectedStaff}
              onClick={() => setStep('datetime')}
            >
              Continue
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        )}

        {/* Step 3: Select Date & Time */}
        {step === 'datetime' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Select Date & Time</h2>
              <Button variant="ghost" onClick={() => setStep('staff')}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </div>

            {/* Date Selection */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Select Date
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {nextDays.map((date) => (
                    <button
                      key={date.toISOString()}
                      className={`flex-shrink-0 p-3 rounded-lg text-center min-w-[70px] transition-all ${
                        isSameDay(date, selectedDate)
                          ? 'bg-pink-600 text-white'
                          : 'bg-slate-100 hover:bg-slate-200'
                      }`}
                      onClick={() => {
                        setSelectedDate(date);
                        setSelectedTime('');
                      }}
                    >
                      <div className="text-xs font-medium">
                        {format(date, 'EEE')}
                      </div>
                      <div className="text-lg font-bold">{format(date, 'd')}</div>
                      <div className="text-xs">{format(date, 'MMM')}</div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Time Selection */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Select Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!availability?.isWorking ? (
                  <p className="text-center py-4 text-slate-500">
                    {selectedStaff?.user?.name} is not working on this day
                  </p>
                ) : getAvailableTimeSlots().length === 0 ? (
                  <p className="text-center py-4 text-slate-500">
                    No available time slots for this day
                  </p>
                ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {getAvailableTimeSlots().map((time) => (
                      <button
                        key={time}
                        className={`p-2 rounded-lg text-sm font-medium transition-all ${
                          selectedTime === time
                            ? 'bg-pink-600 text-white'
                            : 'bg-slate-100 hover:bg-slate-200'
                        }`}
                        onClick={() => setSelectedTime(time)}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Button
              className="w-full bg-pink-600 hover:bg-pink-700"
              disabled={!selectedTime || submitting}
              onClick={handleCreateAppointment}
            >
              {submitting ? 'Processing...' : 'Review Booking'}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        )}

        {/* Step 4: Confirm */}
        {step === 'confirm' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-center">Confirm Your Booking</h2>

            <Card>
              <CardContent className="p-6 space-y-4">
                <div className="text-center mb-4">
                  <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                  </div>
                  <p className="text-slate-600">Your appointment is ready to be confirmed</p>
                </div>

                <div className="space-y-3 border-t pt-4">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Date</span>
                    <span className="font-medium">
                      {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Time</span>
                    <span className="font-medium">
                      {selectedTime} - {calculateEndTime(selectedTime)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Stylist</span>
                    <span className="font-medium">{selectedStaff?.user?.name}</span>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <p className="text-sm text-slate-600 mb-2">Services:</p>
                  {selectedServices.map((service) => (
                    <div key={service.id} className="flex justify-between text-sm mb-1">
                      <span>{service.name}</span>
                      <span>Rs. {service.price}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4 flex justify-between items-center">
                  <span className="font-semibold">Total</span>
                  <span className="text-2xl font-bold text-pink-600">
                    Rs. {getTotalPrice().toLocaleString()}
                  </span>
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setPendingAppointmentId(null);
                  setStep('datetime');
                }}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <Button
                className="flex-1 bg-pink-600 hover:bg-pink-700"
                disabled={submitting}
                onClick={handleConfirmAppointment}
              >
                {submitting ? 'Confirming...' : 'Confirm Booking'}
                <Check className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
