'use client';

import { useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { login, LoginInput } from '@/lib/db/services/authService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import '@/app/globals.css';

export const dynamic = 'force-dynamic';

function LoginContent() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const input: LoginInput = {
      username,
      password,
    };

    const result = await login(input);

    if (result.ok) {
      const data = result.data;

      // Set legacy cookie for any client-side checks and refresh server/middleware state
      document.cookie = `auth-token=${data.branchId || 'super_admin'}; path=/; max-age=86400`;
      router.refresh();

      // Redirect based on role
      if (data.role === 'super_admin') {
        router.push('/admin/super');
      } else if (data.role === 'branch_admin' && data.branchId) {
        router.push(`/admin/orders?branch_id=${data.branchId}`);
      } else {
        router.push('/admin/orders');
      }
    } else {
      setError(result.error.message);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">🍽️ Ordexa Admin</CardTitle>
          <CardDescription>
            Kafe yönetim paneline giriş yapın
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label>Kullanıcı Adı / Kafe Slug</Label>
              <Input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="Örn: test-kafe"
              />
            </div>
            <div>
              <Label>Şifre</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••"
              />
            </div>
            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded">
                {error}
              </div>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Yükleniyor...</div>}>
      <LoginContent />
    </Suspense>
  );
}
