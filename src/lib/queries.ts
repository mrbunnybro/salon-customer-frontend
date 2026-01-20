// Auth Queries & Mutations
export const LOGIN_MUTATION = `
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      token
      user {
        id
        email
        phone
        name
        role
        isActive
        customerProfile {
          id
        }
      }
    }
  }
`;

export const REGISTER_CUSTOMER = `
  mutation RegisterCustomer($input: RegisterCustomerInput!) {
    registerCustomer(input: $input) {
      token
      user {
        id
        email
        phone
        name
        role
        customerProfile {
          id
        }
      }
    }
  }
`;

export const ME_QUERY = `
  query Me {
    me {
      id
      email
      phone
      name
      role
      isActive
      customerProfile {
        id
      }
    }
  }
`;

// Services Queries
export const GET_SERVICES = `
  query GetServices {
    services(isActive: true) {
      id
      name
      description
      duration
      price
      isActive
    }
  }
`;

// Staff Queries
export const GET_STAFF = `
  query GetStaff {
    staff(isActive: true) {
      id
      bio
      user {
        id
        name
      }
      workingHours {
        dayOfWeek
        startTime
        endTime
        isActive
      }
    }
  }
`;

export const GET_STAFF_AVAILABILITY = `
  query GetStaffAvailability($staffId: ID!, $date: String!) {
    staffAvailability(staffId: $staffId, date: $date) {
      isWorking
      workingHours {
        startTime
        endTime
      }
      bookedSlots {
        startTime
        endTime
        status
      }
    }
  }
`;

// Appointment Queries & Mutations
export const GET_MY_APPOINTMENTS = `
  query GetMyAppointments {
    myAppointments {
      id
      date
      startTime
      endTime
      status
      totalAmount
      notes
      staff {
        id
        user {
          name
        }
      }
      services {
        service {
          id
          name
          price
        }
        price
      }
      createdAt
    }
  }
`;

export const CREATE_PENDING_APPOINTMENT = `
  mutation CreatePendingAppointment($input: CreateAppointmentInput!) {
    createPendingAppointment(input: $input) {
      id
      date
      startTime
      endTime
      status
      totalAmount
      expiresAt
    }
  }
`;

export const CONFIRM_APPOINTMENT = `
  mutation ConfirmAppointment($id: ID!) {
    confirmAppointment(id: $id) {
      id
      status
    }
  }
`;

export const CANCEL_APPOINTMENT = `
  mutation CancelAppointment($id: ID!) {
    cancelAppointment(id: $id) {
      id
      status
    }
  }
`;

// Notification Queries
export const GET_MY_NOTIFICATIONS = `
  query GetMyNotifications {
    myNotifications {
      id
      type
      title
      message
      isRead
      createdAt
    }
  }
`;

export const GET_NOTIFICATION_COUNT = `
  query GetNotificationCount {
    notificationCount {
      total
      unread
    }
  }
`;

export const MARK_NOTIFICATION_AS_READ = `
  mutation MarkNotificationAsRead($id: ID!) {
    markNotificationAsRead(id: $id) {
      id
      isRead
    }
  }
`;

export const MARK_ALL_NOTIFICATIONS_AS_READ = `
  mutation MarkAllNotificationsAsRead {
    markAllNotificationsAsRead
  }
`;

// Profile Mutations
export const UPDATE_USER = `
  mutation UpdateUser($id: ID!, $input: UpdateUserInput!) {
    updateUser(id: $id, input: $input) {
      id
      name
      email
      phone
    }
  }
`;

export const CHANGE_PASSWORD = `
  mutation ChangePassword($input: ChangePasswordInput!) {
    changePassword(input: $input)
  }
`;

// Password Reset Mutations
export const REQUEST_PASSWORD_RESET = `
  mutation RequestPasswordReset($emailOrPhone: String!) {
    requestPasswordReset(emailOrPhone: $emailOrPhone) {
      success
      message
      otp
    }
  }
`;

export const RESET_PASSWORD_WITH_OTP = `
  mutation ResetPasswordWithOtp($emailOrPhone: String!, $otp: String!, $newPassword: String!) {
    resetPasswordWithOtp(emailOrPhone: $emailOrPhone, otp: $otp, newPassword: $newPassword)
  }
`;

// Review Queries & Mutations
export const GET_MY_REVIEWS = `
  query GetMyReviews {
    myReviews {
      id
      appointmentId
      rating
      comment
      createdAt
      staff {
        id
        user {
          name
        }
      }
      appointment {
        date
        services {
          service {
            name
          }
        }
      }
    }
  }
`;

export const GET_REVIEWABLE_APPOINTMENTS = `
  query GetReviewableAppointments {
    reviewableAppointments {
      id
      date
      startTime
      staffId
      staff {
        id
        user {
          name
        }
      }
      services {
        service {
          id
          name
        }
      }
    }
  }
`;

export const CREATE_REVIEW = `
  mutation CreateReview($input: CreateReviewInput!) {
    createReview(input: $input) {
      id
      rating
      comment
    }
  }
`;

export const UPDATE_REVIEW = `
  mutation UpdateReview($id: ID!, $input: UpdateReviewInput!) {
    updateReview(id: $id, input: $input) {
      id
      rating
      comment
    }
  }
`;

export const DELETE_REVIEW = `
  mutation DeleteReview($id: ID!) {
    deleteReview(id: $id)
  }
`;
