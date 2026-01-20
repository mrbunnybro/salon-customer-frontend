'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { graphqlRequest } from '@/lib/api';
import {
  GET_MY_NOTIFICATIONS,
  MARK_NOTIFICATION_AS_READ,
  MARK_ALL_NOTIFICATIONS_AS_READ,
} from '@/lib/queries';
import { Notification } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Bell,
  ArrowLeft,
  CheckCheck,
  Calendar,
  Tag,
  AlertCircle,
  Clock,
  XCircle,
} from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { toast, Toaster } from 'sonner';

export default function NotificationsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, checkAuth } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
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
      fetchNotifications();
    }
  }, [isAuthenticated]);

  const fetchNotifications = async () => {
    try {
      const data = await graphqlRequest<{ myNotifications: Notification[] }>(
        GET_MY_NOTIFICATIONS
      );
      setNotifications(data.myNotifications);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await graphqlRequest(MARK_NOTIFICATION_AS_READ, { id });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      toast.error('Failed to mark as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await graphqlRequest(MARK_ALL_NOTIFICATIONS_AS_READ);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success('All notifications marked as read');
    } catch (error) {
      console.error('Failed to mark all as read:', error);
      toast.error('Failed to mark all as read');
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'BOOKING_CONFIRMATION':
        return <Calendar className="h-5 w-5 text-green-600" />;
      case 'APPOINTMENT_REMINDER':
        return <Clock className="h-5 w-5 text-blue-600" />;
      case 'CANCELLATION':
        return <XCircle className="h-5 w-5 text-red-600" />;
      case 'STATUS_UPDATE':
        return <AlertCircle className="h-5 w-5 text-orange-600" />;
      case 'PROMOTION':
        return <Tag className="h-5 w-5 text-purple-600" />;
      default:
        return <Bell className="h-5 w-5 text-gray-600" />;
    }
  };

  const getNotificationBgColor = (type: string, isRead: boolean) => {
    if (isRead) return 'bg-slate-50';

    switch (type) {
      case 'BOOKING_CONFIRMATION':
        return 'bg-green-50 border-l-4 border-l-green-500';
      case 'APPOINTMENT_REMINDER':
        return 'bg-blue-50 border-l-4 border-l-blue-500';
      case 'CANCELLATION':
        return 'bg-red-50 border-l-4 border-l-red-500';
      case 'STATUS_UPDATE':
        return 'bg-orange-50 border-l-4 border-l-orange-500';
      case 'PROMOTION':
        return 'bg-purple-50 border-l-4 border-l-purple-500';
      default:
        return 'bg-gray-50';
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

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
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-lg font-semibold text-slate-900">Notifications</h1>
              {unreadCount > 0 && (
                <p className="text-sm text-slate-500">{unreadCount} unread</p>
              )}
            </div>
          </div>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAllAsRead}
              className="gap-2"
            >
              <CheckCheck className="h-4 w-4" />
              Mark all read
            </Button>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bell className="h-5 w-5 text-pink-600" />
              Your Notifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600"></div>
              </div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Bell className="h-16 w-16 mx-auto mb-4 text-slate-300" />
                <p className="text-lg font-medium">No notifications yet</p>
                <p className="text-sm mt-1">
                  We&apos;ll notify you about your appointments and special offers
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 rounded-lg cursor-pointer transition-all hover:shadow-md ${getNotificationBgColor(
                      notification.type,
                      notification.isRead
                    )}`}
                    onClick={() => {
                      if (!notification.isRead) {
                        handleMarkAsRead(notification.id);
                      }
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 mt-0.5">
                        {getNotificationIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3
                            className={`font-medium ${
                              notification.isRead
                                ? 'text-slate-600'
                                : 'text-slate-900'
                            }`}
                          >
                            {notification.title}
                          </h3>
                          {!notification.isRead && (
                            <span className="flex-shrink-0 h-2 w-2 bg-pink-500 rounded-full"></span>
                          )}
                        </div>
                        <p
                          className={`mt-1 text-sm ${
                            notification.isRead
                              ? 'text-slate-500'
                              : 'text-slate-700'
                          }`}
                        >
                          {notification.message}
                        </p>
                        <p className="mt-2 text-xs text-slate-400">
                          {formatDistanceToNow(parseISO(notification.createdAt), {
                            addSuffix: true,
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
