'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getCafeById } from '@/lib/db/services/cafeService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';

export const dynamic = 'force-dynamic';

function SettingsContent() {
  const searchParams = useSearchParams();
  const cafeId = searchParams.get('cafe_id');
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [settings, setSettings] = useState({
    name: '',
    description: '',
    address: '',
    phone: '',
    email: '',
    taxRate: 18,
    showTax: true,
    currency: '₺',
    closingTime: '23:00',
  });

  useEffect(() => {
    async function fetchData() {
      if (!cafeId) {
        setLoading(false);
        setError("Kafe bilgisi bulunamadı");
        return;
      }

      setLoading(true);
      
      try {
        const cafeResult = await getCafeById(cafeId);
        if (cafeResult.ok) {
          const cafe = cafeResult.data;
          setSettings({
            name: cafe.name || '',
            description: cafe.description || '',
            address: cafe.address || '',
            phone: cafe.phone || '',
            email: cafe.email || '',
            taxRate: cafe.tax_rate || 18,
            showTax: cafe.show_tax !== false,
            currency: cafe.currency || '₺',
            closingTime: '23:00', // Default closing time
          });
        } else {
          setError(cafeResult.error.message);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      }
      
      setLoading(false);
    }

    fetchData();
  }, [cafeId]);

  const handleSave = async () => {
    if (!cafeId) {
      alert("Kafe bilgisi bulunamadı");
      return;
    }

    setSaving(true);
    
    try {
      // TODO: Implement updateCafe function in cafeService
      // For now, save to localStorage as fallback
      localStorage.setItem(`cafe_settings_${cafeId}`, JSON.stringify(settings));
      alert("Ayarlar kaydedildi!");
    } catch (err) {
      alert("Kayıt hatası: " + (err instanceof Error ? err.message : 'Bilinmeyen hata'));
    }
    
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8" style={{ overflowX: 'hidden' }}>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">⚙️ Genel Ayarlar</h1>
        <p className="text-muted-foreground">İşletme ayarlarınızı yönetin</p>
      </div>

      <div className="space-y-6">
        {/* İşletme Bilgileri */}
        <Card>
          <CardHeader>
            <CardTitle>İşletme Bilgileri</CardTitle>
            <CardDescription>İşletmenizin temel bilgileri</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">İşletme Adı</Label>
              <Input
                id="name"
                value={settings.name}
                onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                placeholder="Örn: Ordexa Cafe"
              />
            </div>
            <div>
              <Label htmlFor="description">Açıklama</Label>
              <Input
                id="description"
                value={settings.description}
                onChange={(e) => setSettings({ ...settings, description: e.target.value })}
                placeholder="İşletmeniz hakkında kısa açıklama"
              />
            </div>
            <div>
              <Label htmlFor="address">Adres</Label>
              <Input
                id="address"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                placeholder="İşletme adresi"
              />
            </div>
            <div>
              <Label htmlFor="phone">Telefon</Label>
              <Input
                id="phone"
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                placeholder="İletişim telefonu"
              />
            </div>
            <div>
              <Label htmlFor="email">E-posta</Label>
              <Input
                id="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                placeholder="İletişim e-postası"
              />
            </div>
          </CardContent>
        </Card>

        {/* KDV Ayarları */}
        <Card>
          <CardHeader>
            <CardTitle>KDV/Vergi Ayarları</CardTitle>
            <CardDescription>KDV hesaplama ve gösterim ayarları</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="showTax">KDV/Vergi Uygula</Label>
                <p className="text-sm text-muted-foreground">
                  Kapatılırsa KDV hesaplanmaz ve gösterilmez
                </p>
              </div>
              <Switch
                id="showTax"
                checked={settings.showTax}
                onCheckedChange={(checked) => setSettings({ ...settings, showTax: checked })}
              />
            </div>
            {settings.showTax && (
              <div>
                <Label htmlFor="taxRate">KDV Oranı (%)</Label>
                <Input
                  id="taxRate"
                  type="number"
                  value={settings.taxRate}
                  onChange={(e) => setSettings({ ...settings, taxRate: parseFloat(e.target.value) || 0 })}
                  placeholder="Örn: 18"
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Çalışma Saatleri */}
        <Card>
          <CardHeader>
            <CardTitle>Çalışma Saatleri</CardTitle>
            <CardDescription>İşletme çalışma saatleri</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="closingTime">Kapanış Saati</Label>
              <Input
                id="closingTime"
                type="time"
                value={settings.closingTime}
                onChange={(e) => setSettings({ ...settings, closingTime: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Para Birimi */}
        <Card>
          <CardHeader>
            <CardTitle>Para Birimi</CardTitle>
            <CardDescription>Fiyat gösteriminde kullanılacak para birimi</CardDescription>
          </CardHeader>
          <CardContent>
            <div>
              <Label htmlFor="currency">Para Birimi Sembolü</Label>
              <Input
                id="currency"
                value={settings.currency}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                placeholder="Örn: ₺, $, €"
              />
            </div>
          </CardContent>
        </Card>

        {/* Kaydet Butonu */}
        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-primary hover:bg-primary/90"
          >
            {saving ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="container mx-auto px-4 py-8"><Skeleton className="h-96" /></div>}>
      <SettingsContent />
    </Suspense>
  );
}
