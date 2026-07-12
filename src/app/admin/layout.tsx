'use client';

import { Sidebar } from "@/components/Sidebar"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { usePathname } from "next/navigation"

function AdminContent({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams()
  const cafeId = searchParams.get('cafe_id')
  const router = useRouter()
  const pathname = usePathname()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  
  useEffect(() => {
    // Skip auth check for login page
    if (pathname === '/admin/login') {
      setIsAuthenticated(true)
      return
    }
    
    // Check for auth cookie
    const authCookie = document.cookie.includes('auth-token')
    if (!authCookie) {
      router.push('/admin/login')
    } else {
      setIsAuthenticated(true)
    }
  }, [router, pathname])
  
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
        cafeId={cafeId || undefined}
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
