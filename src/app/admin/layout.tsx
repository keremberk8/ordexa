import { NavbarWrapper } from "@/components/NavbarWrapper"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-background">
      <NavbarWrapper isAdmin={true} />
      <main className="container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  )
}
