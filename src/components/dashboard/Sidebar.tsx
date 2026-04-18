'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  Layers,
  Calendar,
  IndianRupee,
  BarChart3,
  FileText,
  Settings,
  LogOut,
  Menu,
  X
} from 'lucide-react'
import { useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Students', href: '/dashboard/students', icon: Users },
  { name: 'Batches', href: '/dashboard/batches', icon: Layers },
  { name: 'Attendance', href: '/dashboard/attendance', icon: Calendar },
  { name: 'Fees', href: '/dashboard/fees', icon: IndianRupee },
  { name: 'Report Cards', href: '/dashboard/report-cards', icon: FileText },
  { name: 'Reports', href: '/dashboard/reports', icon: BarChart3 },
]

interface NavLinksProps {
  pathname: string
  onLinkClick: () => void
  onLogout: () => void
}

function NavLinks({ pathname, onLinkClick, onLogout }: NavLinksProps) {
  return (
    <>
      <nav className="flex-1 px-4 py-4 space-y-1">
        {navigation.map((item) => {
          const isActive = pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href))
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onLinkClick}
              className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <item.icon className={`mr-3 h-5 w-5 ${
                isActive ? 'text-blue-600' : 'text-gray-400'
              }`} />
              {item.name}
            </Link>
          )
        })}
      </nav>

      <div className="px-4 py-4 border-t border-gray-200">
        <Link
          href="/dashboard/settings"
          onClick={onLinkClick}
          className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 rounded-md hover:bg-gray-100 transition-colors"
        >
          <Settings className="mr-3 h-5 w-5 text-gray-400" />
          Settings
        </Link>
        <button
          onClick={onLogout}
          className="w-full flex items-center px-3 py-2 text-sm font-medium text-gray-700 rounded-md hover:bg-gray-100 transition-colors"
        >
          <LogOut className="mr-3 h-5 w-5 text-gray-400" />
          Sign out
        </button>
      </div>
    </>
  )
}

interface SidebarProps {
  instituteName?: string
}

export default function Sidebar({ instituteName = 'My Institute' }: SidebarProps) {
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }, [supabase.auth, router])

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false)
  }, [])

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-md text-gray-600 hover:bg-gray-100"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
          <span className="ml-3 text-lg font-semibold text-gray-900">{instituteName}</span>
        </div>
      </div>

      {/* Mobile sidebar */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-30 bg-gray-600 bg-opacity-50" onClick={closeMobileMenu}>
          <div
            className="fixed inset-y-0 left-0 w-64 bg-white shadow-lg pt-16"
            onClick={(e) => e.stopPropagation()}
          >
            <NavLinks pathname={pathname} onLinkClick={closeMobileMenu} onLogout={handleLogout} />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:border-r lg:border-gray-200 lg:bg-white">
        <div className="flex items-center h-16 px-6 border-b border-gray-200">
          <h1 className="text-lg font-semibold text-gray-900 truncate">{instituteName}</h1>
        </div>
        <NavLinks pathname={pathname} onLinkClick={closeMobileMenu} onLogout={handleLogout} />
      </div>
    </>
  )
}
