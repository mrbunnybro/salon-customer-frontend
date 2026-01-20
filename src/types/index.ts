export type UserRole = 'OWNER' | 'STAFF' | 'CUSTOMER';

export type AppointmentStatus =
  | 'PENDING'
  | 'BOOKED'
  | 'ON_PROCESSING'
  | 'PAYMENT_PENDING'
  | 'COMPLETE'
  | 'CANCELED';

export interface User {
  id: string;
  email: string | null;
  phone: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  customerProfile?: Customer;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  userId: string;
  user: User;
  notes: string | null;
  appointments?: Appointment[];
  createdAt: string;
  updatedAt: string;
}

export interface Staff {
  id: string;
  userId: string;
  user: User;
  bio: string | null;
  workingHours: WorkingHours[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkingHours {
  id: string;
  staffId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export interface Service {
  id: string;
  name: string;
  description: string | null;
  duration: number;
  price: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentService {
  id: string;
  appointmentId: string;
  serviceId: string;
  service: Service;
  price: number;
}

export interface Appointment {
  id: string;
  customerId: string;
  staffId: string;
  customer: Customer;
  staff: Staff;
  date: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  totalAmount: number | null;
  notes: string | null;
  expiresAt: string | null;
  services: AppointmentService[];
  createdAt: string;
  updatedAt: string;
}

export interface StaffAvailability {
  staff: Staff;
  isWorking: boolean;
  workingHours: WorkingHours | null;
  bookedSlots: { startTime: string; endTime: string; status: AppointmentStatus }[];
}

export interface AuthPayload {
  user: User;
  token: string;
}

export type NotificationType =
  | 'BOOKING_CONFIRMATION'
  | 'APPOINTMENT_REMINDER'
  | 'CANCELLATION'
  | 'STATUS_UPDATE'
  | 'PROMOTION';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}
