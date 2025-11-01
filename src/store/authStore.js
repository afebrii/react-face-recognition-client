import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      
      // Aksi untuk login
      login: (token, user) => {
        console.log('Login called with:', { token, user });
        if (token && user) {
          set({
            token,
            user,
            isAuthenticated: true
          });
        } else {
          console.error('Login failed: Token or user data is missing');
        }
      },
      
      // Aksi untuk logout
      logout: () => {
        console.log('Logout called');
        set({ 
          token: null, 
          user: null, 
          isAuthenticated: false 
        });
      },
      
      // Aksi untuk cek validitas token
      checkAuth: () => {
        const { token, user } = get();
        console.log('CheckAuth called with:', { token, user });
        
        if (!token || !user) {
          return false;
        }
        
        try {
          // Decode token untuk cek expiry
          const payload = JSON.parse(atob(token.split('.')[1]));
          const currentTime = Date.now() / 1000;
          
          if (payload.exp && payload.exp < currentTime) {
            console.log('Token expired');
            // Auto logout jika token expired
            set({ 
              token: null, 
              user: null, 
              isAuthenticated: false 
            });
            return false;
          }
          
          return true;
        } catch (error) {
          console.error('Token validation error:', error);
          return false;
        }
      },
      
      // Aksi untuk update user data
      updateUser: (userData) => {
        const { user } = get();
        if (user) {
          set({
            user: { ...user, ...userData }
          });
        }
      },
      
      // Helper untuk cek role
      isAdmin: () => {
        const { user } = get();
        return user?.role === 'admin';
      },
      
      isDosen: () => {
        const { user } = get();
        return user?.role === 'dosen';
      },
      
      // Helper untuk mendapatkan nama user
      getUserName: () => {
        const { user } = get();
        if (!user) return 'Unknown';
        return user.nama || user.username || 'Unknown';
      },
      
      // Helper untuk mendapatkan email user
      getUserEmail: () => {
        const { user } = get();
        return user?.email || '';
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
);

export default useAuthStore;