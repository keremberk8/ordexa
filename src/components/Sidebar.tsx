'use client';

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import { logout } from "@/lib/db/services/authService"

interface SidebarProps {
  cartCount?: number
  onCartClick?: () => void
  isAdmin?: boolean
  tableNumber?: string
  isLoggedIn?: boolean
  cafeId?: string
  enableOnlineOrders?: boolean
  theme?: 'orange' | 'dark' | 'green' | 'blue' | 'burgundy' | 'amber' | 'rose' | 'emerald'
}

export function Sidebar({ cartCount = 0, onCartClick, isAdmin = false, tableNumber = "Masa 4", isLoggedIn = false, cafeId, enableOnlineOrders = true, theme = 'orange' }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  
  const handleLogout = async () => {
    await logout()
    document.cookie = 'auth-token=; path=/; max-age=0'
    router.refresh()
    router.push('/admin/login')
  }
  
  const branchQuery = cafeId ? `?branch_id=${cafeId}` : ''
  const adminLinks = [
    { href: `/admin/menu${branchQuery}`, label: 'Menü Yönetimi' },
    { href: `/admin/orders${branchQuery}`, label: 'Siparişler' },
    { href: `/admin/tables${branchQuery}`, label: 'Masalar' },
    { href: `/admin/kitchen${branchQuery}`, label: 'Mutfak' },
    { href: `/admin/bar${branchQuery}`, label: 'Bar' },
    { href: `/admin/waiter${branchQuery}`, label: 'Garson' },
    { href: `/admin/analytics${branchQuery}`, label: 'Analitik' },
    { href: `/admin/settings${branchQuery}`, label: 'Ayarlar' },
  ]
  
  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Button
          onClick={() => setIsOpen(!isOpen)}
          size="lg"
          className="rounded-button shadow-sm"
        >
          {isOpen ? '✕' : '☰'}
        </Button>
      </div>

      {/* Sidebar */}
      <aside className={`
        fixed left-0 top-0 h-full w-[280px] bg-card shadow-sm z-40
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
      `}>
        <div className="flex flex-col h-full p-6 space-y-8">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-button flex items-center justify-center">
              <span className="text-white font-bold text-xl">O</span>
            </div>
            <span className="text-2xl font-heading font-medium text-foreground">Ordexa</span>
          </div>

          {/* Table/Admin Badge */}
          <div>
            <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary px-4 py-2 rounded-pill text-sm uppercase tracking-wider">
              {isAdmin ? "Yönetim Paneli" : tableNumber}
            </Badge>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-2">
            {isAdmin && isLoggedIn ? (
              <>
                {adminLinks.map((link) => (
                  <Link key={link.href} href={link.href}>
                    <Button
                      variant={pathname.includes(link.href.split('?')[0]) ? "default" : "ghost"}
                      className={`w-full justify-start rounded-button ${
                        pathname.includes(link.href.split('?')[0]) ? 'bg-primary' : ''
                      }`}
                      onClick={() => setIsOpen(false)}
                    >
                      {link.label}
                    </Button>
                  </Link>
                ))}
                <Button
                  variant="outline"
                  className="w-full justify-start rounded-button"
                  onClick={handleLogout}
                >
                  Çıkış
                </Button>
              </>
            ) : enableOnlineOrders ? (
              <Button
                onClick={() => {
                  onCartClick?.()
                  setIsOpen(false)
                }}
                size="lg"
                className="w-full bg-primary hover:bg-primary/90 rounded-button shadow-sm"
              >
                <span className="mr-2">Sepetim</span>
                {cartCount > 0 && (
                  <Badge className="bg-white text-primary hover:bg-white/90 rounded-pill">
                    {cartCount}
                  </Badge>
                )}
              </Button>
            ) : null}
          </nav>

          {/* Footer */}
          <div className="text-sm text-muted-2">
            <p>© 2026 Ordexa</p>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  )
}
