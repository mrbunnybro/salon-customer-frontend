import { create } from 'zustand';
import { graphqlRequest } from '@/lib/api';
import { LOGIN_MUTATION, REGISTER_CUSTOMER, ME_QUERY } from '@/lib/queries';
import { User, AuthPayload } from '@/types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (emailOrPhone: string, password: string) => Promise<void>;
  register: (name: string, phone: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (emailOrPhone: string, password: string) => {
    const data = await graphqlRequest<{ login: AuthPayload }>(LOGIN_MUTATION, {
      input: { emailOrPhone, password },
    });

    // Verify user is a customer
    if (data.login.user.role !== 'CUSTOMER') {
      throw new Error('This portal is for customers only. Please use the admin portal.');
    }

    localStorage.setItem('customer_token', data.login.token);
    localStorage.setItem('customer_user', JSON.stringify(data.login.user));

    set({
      user: data.login.user,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  register: async (name: string, phone: string, email: string, password: string) => {
    const data = await graphqlRequest<{ registerCustomer: AuthPayload }>(REGISTER_CUSTOMER, {
      input: { name, phone, email, password },
    });

    localStorage.setItem('customer_token', data.registerCustomer.token);
    localStorage.setItem('customer_user', JSON.stringify(data.registerCustomer.user));

    set({
      user: data.registerCustomer.user,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  logout: () => {
    localStorage.removeItem('customer_token');
    localStorage.removeItem('customer_user');
    set({
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
    window.location.href = '/login';
  },

  checkAuth: async () => {
    const token = localStorage.getItem('customer_token');
    const storedUser = localStorage.getItem('customer_user');

    if (!token || !storedUser) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return;
    }

    try {
      const data = await graphqlRequest<{ me: User }>(ME_QUERY);

      // Verify user is still a customer
      if (data.me.role !== 'CUSTOMER') {
        localStorage.removeItem('customer_token');
        localStorage.removeItem('customer_user');
        set({ user: null, isAuthenticated: false, isLoading: false });
        return;
      }

      set({
        user: data.me,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch {
      localStorage.removeItem('customer_token');
      localStorage.removeItem('customer_user');
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  setUser: (user: User) => {
    localStorage.setItem('customer_user', JSON.stringify(user));
    set({ user });
  },
}));
