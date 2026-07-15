'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { getAllCafes, createCafe, toggleCafeStatus, deleteCafe, CreateCafeInput } from '@/lib/db/services/authService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

export const dynamic = 'force-dynamic';

function SuperAdminContent() {
  const router = useRouter();
  const [cafes, setCafes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCafes, setSelectedCafes] = useState<string[]>([]);
  
  const [cafeForm, setCafeForm] = useState({
    slug: '',
    name: '',
    initialPassword: '123456',
  });

  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchCafes();
  }, []);

  const fetchCafes = async () => {
    setLoading(true);
    const result = await getAllCafes();
    
    if (result.ok) {
      setCafes(result.data);
    } else {
      setError(result.error.message);
    }
    
    setLoading(false);
  };

  const handleCreateCafe = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);

    const input: CreateCafeInput = {
      slug: cafeForm.slug,
      name: cafeForm.name,
      initialPassword: cafeForm.initialPassword,
    };

    const result = await createCafe(input);

    if (result.ok) {
      setCafeForm({ slug: '', name: '', initialPassword: '123456' });
      setDialogOpen(false);
      fetchCafes();
    } else {
      setError(result.error.message);
    }

    setCreating(false);
  };

  const handleImpersonate = (cafeId: string, cafeSlug: string) => {
    router.push(`/admin/orders?cafe_id=${cafeId}`);
  };

  const handleToggleStatus = async (cafeId: string, currentStatus: boolean) => {
    const result = await toggleCafeStatus(cafeId, !currentStatus);
    if (result.ok) {
      // Refresh cafes list
      fetchCafes();
    } else {
      setError(result.error.message);
    }
  };

  const handleDeleteCafe = async (cafeId: string, cafeName: string) => {
    if (!confirm(`"${cafeName}" kafesini silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`)) {
      return;
    }

    const result = await deleteCafe(cafeId);
    if (result.ok) {
      fetchCafes();
    } else {
      setError(result.error.message);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedCafes.length === 0) {
      alert('Lütfen silmek için en az bir kafe seçin.');
      return;
    }

    if (!confirm(`${selectedCafes.length} kafeyi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`)) {
      return;
    }

    let successCount = 0;
    let errorCount = 0;

    for (const cafeId of selectedCafes) {
      const result = await deleteCafe(cafeId);
      if (result.ok) {
        successCount++;
      } else {
        errorCount++;
      }
    }

    setSelectedCafes([]);
    fetchCafes();

    if (errorCount > 0) {
      setError(`${successCount} kafe başarıyla silindi, ${errorCount} kafe silinemedi.`);
    }
  };

  const handleLogout = () => {
    router.push('/admin/login');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">🔧 Süper Admin Paneli</h1>
          <p className="text-muted-foreground">Sistem yönetimi ve kafe denetimi</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90">
                + Yeni Kafe Ekle
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Yeni Kafe Oluştur</DialogTitle>
                <DialogDescription>
                  Sisteme yeni bir kafe ekleyin
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateCafe} className="space-y-4">
                <div>
                  <Label>Kafe Slug (Kullanıcı Adı)</Label>
                  <Input
                    value={cafeForm.slug}
                    onChange={(e) => setCafeForm({ ...cafeForm, slug: e.target.value })}
                    required
                    placeholder="Örn: kafe-adi"
                  />
                </div>
                <div>
                  <Label>Kafe Adı</Label>
                  <Input
                    value={cafeForm.name}
                    onChange={(e) => setCafeForm({ ...cafeForm, name: e.target.value })}
                    required
                    placeholder="Örn: Lezzet Durağı"
                  />
                </div>
                <div>
                  <Label>İlk Şifre</Label>
                  <Input
                    value={cafeForm.initialPassword}
                    onChange={(e) => setCafeForm({ ...cafeForm, initialPassword: e.target.value })}
                    required
                    placeholder="Varsayılan: 123456"
                  />
                </div>
                {error && (
                  <div className="text-sm text-destructive bg-destructive/10 p-3 rounded">
                    {error}
                  </div>
                )}
                <DialogFooter>
                  <Button type="submit" disabled={creating}>
                    {creating ? 'Oluşturuluyor...' : 'Kafe Oluştur'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="outline" onClick={handleLogout}>
            Çıkış Yap
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Kafeler</CardTitle>
              <CardDescription>Toplam {cafes.length} kafe</CardDescription>
            </div>
            {selectedCafes.length > 0 && (
              <Button variant="destructive" onClick={handleBulkDelete}>
                🗑️ {selectedCafes.length} Kafe Sil
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Yükleniyor...</div>
          ) : cafes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Henüz kafe eklenmedi
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <input
                      type="checkbox"
                      className="rounded"
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const selectedIds = checked ? cafes.map(c => c.id) : [];
                        setSelectedCafes(selectedIds);
                      }}
                    />
                  </TableHead>
                  <TableHead>Kafe Adı</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead>Ödeme</TableHead>
                  <TableHead>Kayıt Tarihi</TableHead>
                  <TableHead>İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cafes.map((cafe) => (
                  <TableRow key={cafe.id}>
                    <TableCell>
                      <input
                        type="checkbox"
                        className="rounded"
                        checked={selectedCafes.includes(cafe.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCafes([...selectedCafes, cafe.id]);
                          } else {
                            setSelectedCafes(selectedCafes.filter(id => id !== cafe.id));
                          }
                        }}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{cafe.name}</TableCell>
                    <TableCell>{cafe.slug}</TableCell>
                    <TableCell>
                      <Badge variant={cafe.is_active ? 'default' : 'secondary'}>
                        {cafe.is_active ? 'Aktif' : 'Pasif'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={cafe.is_paid ? 'default' : 'destructive'}>
                        {cafe.is_paid ? 'Ödendi' : 'Bekliyor'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(cafe.created_at).toLocaleDateString('tr-TR')}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2 flex-wrap">
                        <Button
                          size="sm"
                          variant={cafe.is_active ? 'destructive' : 'default'}
                          onClick={() => handleToggleStatus(cafe.id, cafe.is_active)}
                        >
                          {cafe.is_active ? 'Pasif Yap' : 'Aktif Yap'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => router.push(`/admin/settings?cafe_id=${cafe.id}`)}
                          className="gap-1"
                        >
                          ⚙️ Ayarlar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => router.push(`/admin/menu?cafe_id=${cafe.id}`)}
                          className="gap-1"
                        >
                          📋 Menü
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleImpersonate(cafe.id, cafe.slug)}
                          className="gap-1"
                        >
                          👁️ Denetle
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteCafe(cafe.id, cafe.name)}
                        >
                          🗑️ Sil
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function SuperAdminPage() {
  return (
    <Suspense fallback={<div>Yükleniyor...</div>}>
      <SuperAdminContent />
    </Suspense>
  );
}
