'use client'

import { useRouter } from 'next/navigation'
import { signOut } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { LogOut, User } from 'lucide-react'
import toast from 'react-hot-toast'

export function Header() {
  const router = useRouter()
  const { user, userData, logout } = useAuthStore()

  const handleLogout = async () => {
    try {
      await signOut(auth)
      logout()
      toast.success('Logged out successfully')
      router.push('/login')
    } catch (error) {
      console.error('Logout error:', error)
      toast.error('Failed to logout')
    }
  }

  return (
    <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-gray-200 bg-white px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
      <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
        <div className="flex flex-1 items-center">
          {/* Breadcrumb or search can go here */}
        </div>
        <div className="flex items-center gap-x-4 lg:gap-x-6">
          <div className="hidden lg:block lg:h-6 lg:w-px lg:bg-gray-200" aria-hidden="true" />

          {/* User menu */}
          <div className="flex items-center gap-x-4">
            <div className="text-sm">
              <p className="font-semibold text-gray-900">{userData?.displayName || user?.email}</p>
              <p className="text-gray-500 capitalize">{userData?.role || 'User'}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
