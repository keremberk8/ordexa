'use client';

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { usePathname } from "next/navigation"
import { useRouter } from "next/navigation"

interface NavbarProps {
  cartCount?: number
  onCartClick?: () => void
  isAdmin?: boolean
  tableNumber?: string
  isLoggedIn?: boolean
}

export function Navbar({ cartCount = 0, onCartClick, isAdmin = false, tableNumber = "Masa 4", isLoggedIn = false }: NavbarProps) {
  const pathname = usePathname()
  const router = useRouter()
  
  const handleLogout = () => {
    router.push('/admin/login')
  }
  
  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center space-x-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">A</span>
                </div>
                <span className="text-2xl font-bold text-foreground">Adisyo Pro</span>
              </div>
            </Link>
            <div className="hidden sm:block">
              <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary">
                {isAdmin ? "Yönetim Paneli" : tableNumber}
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {isAdmin && isLoggedIn ? (
              <>
                <Link href="/admin/menu">
                  <Button 
                    variant={pathname === "/admin/menu" ? "default" : "ghost"} 
                    size="sm"
                    className={pathname === "/admin/menu" ? "bg-primary" : ""}
                  >
                    Menü Yönetimi
                  </Button>
                </Link>
                <Link href="/admin/orders">
                  <Button 
                    variant={pathname === "/admin/orders" ? "default" : "ghost"} 
                    size="sm"
                    className={pathname === "/admin/orders" ? "bg-primary" : ""}
                  >
                    Siparişler
                  </Button>
                </Link>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleLogout}
                  className="gap-2"
                >
                  ↔️ Çıkış
                </Button>
              </>
            ) : (
              <Button 
                onClick={onCartClick}
                size="lg"
                className="bg-primary hover:bg-primary/90"
              >
                <span className="mr-2">Sepetim</span>
                {cartCount > 0 && (
                  <Badge className="bg-white text-primary hover:bg-white/90">
                    {cartCount}
                  </Badge>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
