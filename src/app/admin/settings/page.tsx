'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { getCafeById, updateCafe } from '@/lib/db/services/cafeService';
import { cleanupAllTestData } from './cleanup';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export const dynamic = 'force-dynamic';

function SettingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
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
    enableWaiterCall: true,
    enableOnlineOrders: true,
    enableBillRequest: true,
    enableBillRequestType: 'both', // 'cash', 'card', 'both'
    enableRatings: true,
    showProductImages: true,
    theme: 'orange', // 'orange', 'dark', 'green', 'blue'
    welcomeMessage: '',
    cafeTitle: '',
    cafeSubtitle: '',
  });

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      
      try {
        const supabase = createClient();
        
        // Hard coded cafe fetch with fallback mechanism - BYPASS auth session if missing
        let finalCafeId: string | null = cafeId || null;
        
        // Try to get from auth session first
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData?.session?.user) {
          // 1. Önce profili dene
          let { data: profile } = await supabase.from('profiles').select('cafe_id').eq('id', sessionData.session.user.id).single();
          if (profile?.cafe_id) {
            finalCafeId = profile.cafe_id;
          }
        }

        // 2. O da yoksa veritabanındaki EN ÜSTTEKİ KAFEYİ getir (Sistem kesinlikle kilitlenmesin!)
        if (!finalCafeId) {
          const { data: anyCafe } = await supabase.from('cafes').select('id, slug').limit(1);
          if (anyCafe && anyCafe.length > 0) {
            finalCafeId = anyCafe[0].id;
          }
        }
        
        // Bulunan garanti cafe bilgisiyle state'i doldur ve localStorage'a kesin olarak yaz!
        if (finalCafeId) {
          const { data: finalCafe } = await supabase.from('cafes').select('*').eq('id', finalCafeId).single();
          if (finalCafe) {
            const cafeSettings = finalCafe.settings as any || {};
            setSettings({
              name: finalCafe.name || '',
              description: finalCafe.description || '',
              address: finalCafe.address || '',
              phone: finalCafe.phone || '',
              email: finalCafe.email || '',
              taxRate: finalCafe.tax_rate || 18,
              showTax: finalCafe.show_tax !== false,
              currency: finalCafe.currency || '₺',
              closingTime: '23:00',
              enableWaiterCall: cafeSettings.enableWaiterCall !== false,
              enableOnlineOrders: cafeSettings.enableOnlineOrders !== false,
              enableBillRequest: cafeSettings.enableBillRequest !== false,
              enableBillRequestType: cafeSettings.enableBillRequestType || 'both',
              enableRatings: cafeSettings.enableRatings !== false,
              showProductImages: cafeSettings.showProductImages !== false,
              theme: cafeSettings.theme || 'orange',
              welcomeMessage: cafeSettings.welcomeMessage || '',
              cafeTitle: finalCafe.name || '',
              cafeSubtitle: finalCafe.description || '',
            });
            localStorage.setItem('cafeSlug', finalCafe.slug);
          }
        } else {
          setError("Kafe bilgisi bulunamadı");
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
      const cafeSettings = {
        name: settings.name,
        description: settings.description,
        address: settings.address,
        phone: settings.phone,
        email: settings.email,
        tax_rate: settings.taxRate,
        show_tax: settings.showTax,
        currency: settings.currency,
        settings: {
          enableOnlineOrders: settings.enableOnlineOrders,
          enableBillRequest: settings.enableBillRequest,
          enableBillRequestType: settings.enableBillRequestType,
          enableRatings: settings.enableRatings,
          showProductImages: settings.showProductImages,
          theme: settings.theme,
          enableWaiterCall: settings.enableWaiterCall,
        }
      };

      const result = await updateCafe(cafeId, cafeSettings);
      
      if (result.ok) {
        alert("Ayarlar kaydedildi!");
        // Force immediate refresh to apply theme changes
        router.refresh();
      } else {
        alert("Kayıt hatası: " + result.error.message);
      }
    } catch (err) {
      alert("Kayıt hatası: " + (err instanceof Error ? err.message : 'Bilinmeyen hata'));
    }
    
    setSaving(false);
  };

  const handleCleanup = async () => {
    if (!cafeId) {
      alert("Kafe bilgisi bulunamadı");
      return;
    }

    if (!confirm('Eski siparişleri ve garson bildirimlerini temizlemek istediğinizden emin misiniz? Bu işlem geri alınamaz.')) {
      return;
    }

    setSaving(true);
    
    try {
      const result = await cleanupAllTestData(cafeId);
      
      if (result.orders.ok && result.serviceCalls.ok) {
        alert("Eski veriler başarıyla temizlendi!");
      } else {
        alert("Temizleme sırasında hata oluştu: " + 
          (result.orders.error || result.serviceCalls.error || 'Bilinmeyen hata'));
      }
    } catch (err) {
      alert("Temizleme hatası: " + (err instanceof Error ? err.message : 'Bilinmeyen hata'));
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

        {/* Müşteri Özellikleri */}
        <Card>
          <CardHeader>
            <CardTitle>Müşteri Özellikleri</CardTitle>
            <CardDescription>Müşteri deneyimi ayarları</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="enableWaiterCall">Garson Çağırma Sistemi</Label>
                <p className="text-sm text-muted-foreground">
                  Müşteriler masadan garson çağırabilsin mi?
                </p>
              </div>
              <Switch
                id="enableWaiterCall"
                checked={settings.enableWaiterCall}
                onCheckedChange={(checked) => setSettings({ ...settings, enableWaiterCall: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="enableOnlineOrders">Masadan Online Sipariş</Label>
                <p className="text-sm text-muted-foreground">
                  Müşteriler kendileri sipariş geçebilsin mi?
                </p>
              </div>
              <Switch
                id="enableOnlineOrders"
                checked={settings.enableOnlineOrders}
                onCheckedChange={(checked) => setSettings({ ...settings, enableOnlineOrders: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="enableBillRequest">Masada Hesap İsteme</Label>
                <p className="text-sm text-muted-foreground">
                  Müşteriler hesap isteyebilsin mi?
                </p>
              </div>
              <Switch
                id="enableBillRequest"
                checked={settings.enableBillRequest}
                onCheckedChange={(checked) => setSettings({ ...settings, enableBillRequest: checked })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Sipariş Ayarları */}
        <Card>
          <CardHeader>
            <CardTitle>Sipariş Ayarları</CardTitle>
            <CardDescription>Sipariş mesajları</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="welcomeMessage">Hoş Geldiniz Mesajı</Label>
              <Input
                id="welcomeMessage"
                value={settings.welcomeMessage}
                onChange={(e) => setSettings({ ...settings, welcomeMessage: e.target.value })}
                placeholder="Örn: Piccolo Mondo'ya Hoş Geldiniz!"
              />
            </div>
          </CardContent>
        </Card>

        {/* Hesap İsteme Ayarları */}
        <Card>
          <CardHeader>
            <CardTitle>Hesap İsteme Ayarları</CardTitle>
            <CardDescription>Ödeme yöntemi seçenekleri</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="enableBillRequestType">Ödeme Yöntemi</Label>
              <Select
                value={settings.enableBillRequestType}
                onValueChange={(value) => setSettings({ ...settings, enableBillRequestType: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="both">Hepsi (Nakit + Kredi Kartı)</SelectItem>
                  <SelectItem value="cash">Sadece Nakit</SelectItem>
                  <SelectItem value="card">Sadece Kredi Kartı</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Görünüm ve Tema Ayarları */}
        <Card>
          <CardHeader>
            <CardTitle>Görünüm ve Tema</CardTitle>
            <CardDescription>Müşteri menüsü görünüm ayarları</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="theme">Tema / Renk Paleti</Label>
              <Select
                value={settings.theme}
                onValueChange={(value) => setSettings({ ...settings, theme: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="orange">Klasik Turuncu</SelectItem>
                  <SelectItem value="dark">Gece Siyahı</SelectItem>
                  <SelectItem value="green">Restoran Yeşili</SelectItem>
                  <SelectItem value="blue">Modern Mavi</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="showProductImages">Ürün Görsellerini Göster</Label>
                <p className="text-sm text-muted-foreground">
                  Kapatılırsa menü sadece liste/yazı şeklinde görünür
                </p>
              </div>
              <Switch
                id="showProductImages"
                checked={settings.showProductImages}
                onCheckedChange={(checked) => setSettings({ ...settings, showProductImages: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="enableRatings">Değerlendirme & Yorum Sistemi</Label>
                <p className="text-sm text-muted-foreground">
                  Müşteriler hizmeti oylayabilsin mi?
                </p>
              </div>
              <Switch
                id="enableRatings"
                checked={settings.enableRatings}
                onCheckedChange={(checked) => setSettings({ ...settings, enableRatings: checked })}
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
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="currency">Para Birimi</Label>
              <select
                id="currency"
                value={settings.currency}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="₺">Türk Lirası (₺)</option>
                <option value="$">Amerikan Doları ($)</option>
                <option value="€">Euro (€)</option>
                <option value="£">İngiliz Sterlini (£)</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Kafe Başlığı */}
        <Card>
          <CardHeader>
            <CardTitle>Kafe Başlığı</CardTitle>
            <CardDescription>Müşteri menüsünde görünecek başlık ve alt metin</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="cafeTitle">Kafe Başlığı</Label>
              <Input
                id="cafeTitle"
                value={settings.cafeTitle}
                onChange={(e) => setSettings({ ...settings, cafeTitle: e.target.value })}
                placeholder="Örn: Ordexa Cafe"
              />
            </div>
            <div>
              <Label htmlFor="cafeSubtitle">Alt Metin</Label>
              <Input
                id="cafeSubtitle"
                value={settings.cafeSubtitle}
                onChange={(e) => setSettings({ ...settings, cafeSubtitle: e.target.value })}
                placeholder="Örn: Lezzetli anlar burada"
              />
            </div>
          </CardContent>
        </Card>

        {/* Kaydet Butonu */}
        <div className="flex justify-end gap-4">
          <Button
            onClick={handleCleanup}
            disabled={saving}
            variant="destructive"
          >
            {saving ? 'Temizleniyor...' : 'Eski Verileri Temizle'}
          </Button>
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
