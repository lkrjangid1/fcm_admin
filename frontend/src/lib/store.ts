import { create } from 'zustand'
import { User } from 'firebase/auth'

interface UserData {
  uid: string
  email: string
  displayName?: string
  photoURL?: string
  role: 'admin' | 'manager' | 'viewer'
  permissions?: string[]
}

interface AuthState {
  user: User | null
  userData: UserData | null
  loading: boolean
  setUser: (user: User | null) => void
  setUserData: (userData: UserData | null) => void
  setLoading: (loading: boolean) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  userData: null,
  loading: true,
  setUser: (user) => set({ user }),
  setUserData: (userData) => set({ userData }),
  setLoading: (loading) => set({ loading }),
  logout: () => set({ user: null, userData: null }),
}))
