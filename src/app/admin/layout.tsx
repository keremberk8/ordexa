'use client';

import { Sidebar } from "@/components/Sidebar"
import { useSearchParams, useRouter, usePathname } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"

function AdminContent({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams()
  const branchId = searchParams.get('branch_id') || searchParams.get('cafe_id')
  const router = useRouter()
  const pathname = usePathname()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  
  useEffect(() => {
    let active = true

    // Skip auth check for login page
    if (pathname === '/admin/login') {
      setIsAuthenticated(true)
      return
    }

    async function checkAuth() {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!active) return

        if (user) {
          // If branch_id is missing from URL on a branch admin route, resolve it from the user's membership
          if (!branchId && pathname !== '/admin/super') {
            const { data: profile } = await supabase
              .from('profiles')
              .select('role, is_platform_admin')
              .eq('id', user.id)
              .maybeSingle()

            if (!active) return

            if ((profile?.role === 'super_admin' || profile?.is_platform_admin) && pathname === '/admin/orders') {
              router.replace('/admin/super')
              return
            }

            const { data: memberships } = await supabase
              .from('branch_memberships')
              .select('branch_id')
              .eq('profile_id', user.id)
              .limit(1)

            if (!active) return

            const resolvedBranchId = memberships?.[0]?.branch_id
            if (resolvedBranchId) {
              router.replace(`${pathname}?branch_id=${resolvedBranchId}`)
            }
          }

          setIsAuthenticated(true)
          return
        }
      } catch (err) {
        console.error('AdminLayout auth check error:', err)
      }

      if (!active) return
      // Middleware protects /admin/* with Supabase auth; redirect if unauthenticated
      router.push('/admin/login')
    }

    checkAuth()
    return () => {
      active = false
    }
  }, [router, pathname, branchId])
  
  if (!isAuthenticated) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Yükleniyor...</div>
  }
  
  // Don't show sidebar on login page
  if (pathname === '/admin/login') {
    return <>{children}</>
  }
  
  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar 
        isAdmin={true} 
        isLoggedIn={true}
        cafeId={branchId || undefined}
      />
      <main className="flex-1 lg:ml-[280px]">
        <div className="container mx-auto px-4 lg:px-6 xl:px-8 py-8">
          {children}
        </div>
      </main>
    </div>
  )
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center">Yükleniyor...</div>}>
      <AdminContent>{children}</AdminContent>
    </Suspense>
  )
}
