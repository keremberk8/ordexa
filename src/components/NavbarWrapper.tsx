'use client';

import { Navbar } from './Navbar';

interface NavbarWrapperProps {
  cartCount?: number
  onCartClick?: () => void
  isAdmin?: boolean
  tableNumber?: string
}

export function NavbarWrapper({ cartCount = 0, onCartClick, isAdmin = false, tableNumber = "Masa 4" }: NavbarWrapperProps) {
  return <Navbar cartCount={cartCount} onCartClick={onCartClick} isAdmin={isAdmin} tableNumber={tableNumber} />;
}
