'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { graphqlRequest } from '@/lib/api';
import {
  GET_MY_REVIEWS,
  GET_REVIEWABLE_APPOINTMENTS,
  CREATE_REVIEW,
  DELETE_REVIEW,
} from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  ArrowLeft,
  Star,
  MessageSquare,
  Calendar,
  Trash2,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { toast, Toaster } from 'sonner';

interface Review {
  id: string;
  appointmentId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  staff: {
    id: string;
    user: {
      name: string;
    };
  };
  appointment: {
    date: string;
    services: {
      service: {
        name: string;
      };
    }[];
  };
}

interface ReviewableAppointment {
  id: string;
  date: string;
  startTime: string;
  staffId: string;
  staff: {
    id: string;
    user: {
      name: string;
    };
  };
  services: {
    service: {
      id: string;
      name: string;
    };
  }[];
}

export default function ReviewsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, checkAuth } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewableAppointments, setReviewableAppointments] = useState<ReviewableAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showReviewForm, setShowReviewForm] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
      fetchData();
    }
  }, [isAuthenticated]);

  const fetchData = async () => {
    try {
      const [reviewsData, appointmentsData] = await Promise.all([
        graphqlRequest<{ myReviews: Review[] }>(GET_MY_REVIEWS),
        graphqlRequest<{ reviewableAppointments: ReviewableAppointment[] }>(GET_REVIEWABLE_APPOINTMENTS),
      ]);
      setReviews(reviewsData.myReviews);
      setReviewableAppointments(appointmentsData.reviewableAppointments);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async (appointmentId: string) => {
    if (rating < 1 || rating > 5) {
      toast.error('Please select a rating');
      return;
    }

    setSubmitting(true);
    try {
      await graphqlRequest(CREATE_REVIEW, {
        input: {
          appointmentId,
          rating,
          comment: comment.trim() || null,
        },
      });

      toast.success('Review submitted successfully!');
      setShowReviewForm(null);
      setRating(5);
      setComment('');
      fetchData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (id: string) => {
    if (!confirm('Are you sure you want to delete this review?')) return;

    try {
      await graphqlRequest(DELETE_REVIEW, { id });
      toast.success('Review deleted');
      fetchData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete review');
    }
  };

  const StarRating = ({
    value,
    onChange,
    readonly = false,
  }: {
    value: number;
    onChange?: (val: number) => void;
    readonly?: boolean;
  }) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            disabled={readonly}
            onClick={() => onChange?.(star)}
            className={`${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'} transition-transform`}
          >
            <Star
              className={`h-6 w-6 ${
                star <= value
                  ? 'fill-yellow-400 text-yellow-400'
                  : 'text-gray-300'
              }`}
            />
          </button>
        ))}
      </div>
    );
  };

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
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">Reviews</h1>
            <p className="text-sm text-slate-500">Rate your experiences</p>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Pending Reviews */}
        {reviewableAppointments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <MessageSquare className="h-5 w-5 text-pink-600" />
                Pending Reviews ({reviewableAppointments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {reviewableAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-slate-900">
                        {appointment.services.map((s) => s.service.name).join(', ')}
                      </p>
                      <p className="text-sm text-slate-600">
                        with {appointment.staff.user.name}
                      </p>
                      <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                        <Calendar className="h-4 w-4" />
                        {format(parseISO(appointment.date), 'MMM d, yyyy')} at{' '}
                        {appointment.startTime}
                      </p>
                    </div>
                    {showReviewForm !== appointment.id && (
                      <Button
                        size="sm"
                        className="bg-pink-600 hover:bg-pink-700"
                        onClick={() => {
                          setShowReviewForm(appointment.id);
                          setRating(5);
                          setComment('');
                        }}
                      >
                        Write Review
                      </Button>
                    )}
                  </div>

                  {showReviewForm === appointment.id && (
                    <div className="mt-4 p-4 bg-white rounded-lg space-y-4">
                      <div>
                        <Label>Your Rating</Label>
                        <div className="mt-2">
                          <StarRating value={rating} onChange={setRating} />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="comment">Your Review (Optional)</Label>
                        <Textarea
                          id="comment"
                          placeholder="Tell us about your experience..."
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          className="mt-2"
                          rows={3}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleSubmitReview(appointment.id)}
                          disabled={submitting}
                          className="bg-pink-600 hover:bg-pink-700"
                        >
                          {submitting ? 'Submitting...' : 'Submit Review'}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setShowReviewForm(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* My Reviews */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Star className="h-5 w-5 text-pink-600" />
              My Reviews ({reviews.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600"></div>
              </div>
            ) : reviews.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Star className="h-16 w-16 mx-auto mb-4 text-slate-300" />
                <p className="text-lg font-medium">No reviews yet</p>
                <p className="text-sm mt-1">
                  After your appointments, you can leave reviews here
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div
                    key={review.id}
                    className="p-4 bg-slate-50 rounded-lg"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <StarRating value={review.rating} readonly />
                          <span className="text-sm text-slate-500">
                            {format(parseISO(review.createdAt), 'MMM d, yyyy')}
                          </span>
                        </div>
                        <p className="font-medium text-slate-900 mt-2">
                          {review.appointment.services
                            .map((s) => s.service.name)
                            .join(', ')}
                        </p>
                        <p className="text-sm text-slate-600">
                          with {review.staff.user.name}
                        </p>
                        {review.comment && (
                          <p className="mt-2 text-slate-700 italic">
                            &ldquo;{review.comment}&rdquo;
                          </p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleDeleteReview(review.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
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
