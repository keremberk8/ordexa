# IMPLEMENTATION PLAN: FAZ 1 - GÜVENLİK VE ÇOKLU KİRACI (SaaS) ENTEGRASYONU
## Restaurant Operating System (ROS)

Bu döküman, projenin güvenlik açıklarını kapatmak, çoklu kiracı (multi-tenant) veri modelini kurmak ve test altyapısını hazırlamak amacıyla uygulanacak Faz 1 adımlarını içerir.

---

## 1. ADIM ADIM UYGULANMA SIRASI

Faz 1'in güvenli ve sıfır kesintiyle uygulanması için belirlenen sıralama:

1. **Adım 1: Supabase Çevre Değişkenleri ve Client Refaktörü**
   - Hardcoded sızdırılmış key fallbacks temizlenecek.
   - `.env.local` kullanımı zorunlu kılınacak.
2. **Adım 2: Vitest Test Altyapısının Kurulması**
   - Bağımlılıkların yüklenmesi, `tsconfig` ayarları ve ilk mock Supabase testlerinin yazılması.
3. **Adım 3: SaaS Veri Modeli Migrasyon Hazırlığı**
   - `organizations`, `brands` ve `branches` tablolarının SQL şemalarının hazırlanması.
4. **Adım 4: Veri Dönüşümü ve Eşleme (Cafes -> Branches)**
   - Mevcut verileri yeni şemaya taşıyacak SQL scriptinin hazırlanması.
5. **Adım 5: Supabase Auth Geçişi (RBAC ile Uyumlu)**
   - `profiles` tablosunun `auth.users` ile tam ilişkisinin kurulması.
   - Eski custom login mekanizmasının kaldırılıp yerine Supabase Auth client metotlarının entegre edilmesi.
6. **Adım 6: RLS Politikalarının Veritabanına Uygulanması**
   - Tüm tablolarda `branch_id` bazlı satır güvenliği (RLS) politikalarının aktifleştirilmesi.
7. **Adım 7: Rota Koruması ve Middleware Güncellemesi**
   - `middleware.ts` çerez kontrolünün kriptografik JWT/Session kontrolü ile değiştirilmesi.
8. **Adım 8: Kod Tabanındaki Güvenlik Bypasslarının Kaldırılması**
   - Sayfalarda bulunan `limit(1)` şeklindeki güvensiz fallback kodlarının tamamen silinmesi.
9. **Adım 9: Audit Log Altyapısının Kurulması**
   - Kritik tablolar (orders, payments, settings) için işlem günlüğü tetikleyicilerinin (`triggers`) yazılması.

---

## 2. HER ADIMDA DEĞİŞECEK DOSYALAR

| Adım | Değişecek / Oluşturulacak Dosyalar | Değişikliğin Kapsamı |
| :--- | :--- | :--- |
| **Adım 1** | [src/lib/supabase/client.ts](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/lib/supabase/client.ts) | Hardcoded fallback URL ve key değerleri kaldırılıp `process.env` zorunlu kılınacak. |
| **Adım 2** | `package.json`, `tsconfig.json`, `vitest.config.ts` (Yeni) | Vitest ve mock utils entegrasyonu. |
| **Adım 3 & 4** | `supabase/migrations/20260716210000_faz1_core_security.sql` (Yeni) | Yeni tablolar, trigger'lar ve veri taşıma scriptleri. |
| **Adım 5** | [src/lib/db/services/authService.ts](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/lib/db/services/authService.ts)<br>[src/app/admin/login/page.tsx](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/app/admin/login/page.tsx)<br>[src/app/api/auth/setup-admin/route.ts](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/app/api/auth/setup-admin/route.ts) | Plaintext şifre aramaları iptal edilerek Supabase Auth SDK metotlarına bağlanacak. |
| **Adım 6** | `supabase/migrations/...` | RLS politikalarının SQL seviyesinde veri tabanına yüklenmesi. |
| **Adım 7** | [src/middleware.ts](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/middleware.ts) | Tarayıcı cookie kontrolünün Supabase Session (JWT) kontrolüne güncellenmesi. |
| **Adım 8** | [src/app/admin/settings/page.tsx](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/app/admin/settings/page.tsx)<br>[src/app/admin/tables/page.tsx](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/app/admin/tables/page.tsx) | `limit(1)` içeren fallback kodlarının temizlenmesi. |
| **Adım 9** | `supabase/migrations/...` | `audit_logs` tablosunun ve SQL fonksiyonlarının eklenmesi. |

---

## 3. YENİ OLUŞTURULACAK TABLOLAR

```sql
-- 1. Üst Organizasyon Yapısı (SaaS Sahibi Şirket)
CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Marka Yapısı (Bir Org Altında Birden Fazla Marka Olabilir)
CREATE TABLE IF NOT EXISTS brands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    logo_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Şube Yapısı (Bir Marka Altında Çoklu Şube)
CREATE TABLE IF NOT EXISTS branches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id UUID NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    address TEXT,
    phone VARCHAR(50),
    email VARCHAR(255),
    currency VARCHAR(3) DEFAULT 'TRY',
    tax_rate DECIMAL(5, 2) DEFAULT 20.00,
    settings JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Çalışan Rol ve Yetki İlişki Tablosu (RBAC)
CREATE TABLE IF NOT EXISTS employee_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL, -- 'admin', 'manager', 'waiter', 'kitchen', 'bar'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(profile_id, branch_id, role)
);

-- 5. Audit Log (Geri Döndürülemez İşlem Günlüğü)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    branch_id UUID,
    action VARCHAR(100) NOT NULL, -- 'INSERT', 'UPDATE', 'DELETE'
    table_name VARCHAR(100) NOT NULL,
    record_id UUID NOT NULL,
    old_data JSONB,
    new_data JSONB,
    ip_address VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
```

---

## 4. MEVCUT TABLOLARDA KORUNACAK VEYA DEĞİŞECEK ALANLAR

1. **`profiles` Tablosu:**
   - **Korunacak:** `email`, `full_name`, `avatar_url`, `is_active` alanları korunacak.
   - **Değişecek:** `id` alanı kesinlikle `auth.users(id)` tablosuna foreign key olarak bağlanacak.
   - **Kaldırılacak:** `password` (parolalar Supabase Auth tarafından yönetilecek), `cafe_id` (yetkiler `employee_roles` tablosuna taşındı).
2. **Diğer İlişkili Tablolar:**
   - `tables`, `categories`, `products`, `orders`, `order_items`, `service_calls`, `reviews`, `campaigns`, `coupons` tablolarının tamamındaki **`cafe_id`** kolonu **`branch_id`** olarak yeniden adlandırılacak ve `branches(id)` tablosuna foreign key olarak bağlanacaktır.

---

## 5. RLS POLICY MATRİSİ

Tüm tablolarda RLS aktif edilecek ve isteklerin `auth.uid()` ve `employee_roles` üzerinden doğrulanması sağlanacaktır:

| Tablo Adı | SELECT Kuralı | INSERT Kuralı | UPDATE Kuralı | DELETE Kuralı |
| :--- | :--- | :--- | :--- | :--- |
| **organizations** | Yalnızca yetkili Org sahipleri. | Platform Admin. | Yalnızca Org sahibi. | Platform Admin. |
| **brands** | Org sahipleri ve Brand yöneticileri. | Org Sahibi. | Brand Yöneticisi / Org Sahibi. | Org Sahibi. |
| **branches** | Herkese Açık (Aktif şubeler için QR menü erişimi). | Brand Yöneticisi. | Şube Müdürü / Brand Yöneticisi. | Brand Yöneticisi. |
| **orders** | Müşteriler (Masa oturumlu) & Şube Çalışanları. | Müşteriler & Şube Çalışanları. | Şube Çalışanları (Kasiyer/Garson/Müdür). | Yasak (Sadece soft-delete). |
| **order_items**| Müşteriler (Masa oturumlu) & Şube Çalışanları. | Müşteriler & Şube Çalışanları. | Şube Çalışanları (Garson/Mutfak/Bar). | Yasak. |
| **audit_logs** | Şube Müdürü & Üst Yöneticiler. | Sistem tarafından tetiklenir (Otomatik). | Yasak (Geriye dönük değiştirilemez). | Yasak (Silinemez). |

---

## 6. ROL VE YETKİ MATRİSİ

Sistem genelinde tanımlanan temel rollerin (RBAC) yetki sınırları:

- **Platform Admin:** Tüm organizasyonları, faturalamaları ve küresel sistem ayarlarını yönetir.
- **Org Owner (Şirket Sahibi):** Kendi organizasyonu altındaki tüm markaları, şubeleri oluşturabilir ve ciroları konsolide görebilir.
- **Brand Manager (Marka Müdürü):** Bağlı olduğu markaya ait menüyü yönetebilir, şube fiyat politikalarını belirler.
- **Branch Manager (Şube Müdürü):** Kendi şubesindeki masaları, çalışanları, günlük stok durumlarını ve kasa kapanışlarını yönetir.
- **Cashier (Kasiyer):** Siparişleri onaylar, ödemeleri alır ve masaları kapatır.
- **Waiter (Garson):** Masalara sipariş ekler, masa taşıma işlemi yapar ve hizmet çağrılarını yanıtlar.
- **Station Operator (Mutfak/Bar Çalışanı):** Sadece kendi istasyonuna düşen ürün biletlerini (`preparing`, `ready`) yönetir.

---

## 7. MIGRATION SIRASI

Veritabanı yapısının bozulmaması için migrasyon scriptleri şu sırayla çalıştırılmalıdır:

1. **Şema Migrasyonu:** `organizations`, `brands`, `branches` ve `employee_roles` tablolarının oluşturulması.
2. **Veri Eşleme (Migration Data mapping):** Mevcut `cafes` verilerini okuyup varsayılan bir `organization` ve `brand` oluşturarak `branches` tablosuna aktaran SQL scriptinin koşturulması.
3. **Kolon Dönüşümleri:** Diğer tablolardaki (orders, products vb.) `cafe_id` referanslarının `branch_id` olarak güncellenmesi ve eski `cafe_id` kolonlarının güvenli bir şekilde silinmesi.
4. **Auth Tetikleyicisi:** Supabase Auth üzerinde yeni kullanıcı kaydı oluştuğunda otomatik olarak `profiles` tablosuna kayıt atan PostgreSQL trigger fonksiyonunun kurulması.
5. **RLS Politikaları:** Tablolar bazında satır güvenliğinin (RLS) aktif edilerek politikaların veritabanına uygulanması.
6. **Audit Triggers:** Değişiklikleri dinleyip `audit_logs` tablosuna basan trigger mekanizmasının kurulması.

---

## 8. ROLLBACK STRATEJİSİ

Olası bir hata durumunda Faz 1'i tamamen geri almak için şu adımlar izlenecektir:

### Veritabanı Rollback (SQL)
Her şema güncellemesiyle birlikte tersi yönde çalışan rollback sql'i (`rollback_faz1.sql`) hazır tutulacaktır:
- `ALTER TABLE` komutlarıyla `branch_id` kolonları tekrar `cafe_id` kolonlarına dönüştürülecektir.
- RLS politikaları `DROP POLICY` ile temizlenecektir.
- Yeni oluşturulan `organizations`, `brands`, `branches`, `employee_roles` ve `audit_logs` tabloları kaldırılacaktır.

### Kod Tabanı Rollback (Git)
Geliştirme süresince Faz 1 değişiklikleri izole bir git dalında (`feature/faz1-security`) tutulacak, ana dala (`main`) merge edilmeden önce staging ortamında test edilecektir. Hata durumunda ana dalda `git revert` çalıştırılacaktır.

---

## 9. TEST SENARYOLARI (VİTEST)

Yazılacak otomatik unit ve integration testlerinin kapsamı:

1. **Kimlik Doğrulama Testi:**
   - Geçersiz veya sahte `auth-token` çereziyle gelen isteklerin `middleware.ts` tarafından engellendiği ve `/admin/login` sayfasına yönlendirildiği doğrulanmalıdır.
2. **RLS İzolasyon Testi:**
   - A şubesi çalışanı olarak simüle edilen bir Supabase istemcisinin, B şubesine ait siparişleri çekmeye çalıştığında boş dizi (`[]`) döndüğünün veya hata aldığının testi.
3. **Müşteri Masa Oturum Testi:**
   - Geçerli masa token'ına sahip olmayan anonim isteklerin `orders` tablosuna sipariş ekleyemediğinin testi.
4. **Audit Log Yazım Testi:**
   - Bir siparişin durumu `cancelled` (iptal) yapıldığında, `audit_logs` tablosuna eski durum ve yeni durumu içeren JSON formatında log kaydının otomatik yazıldığının testi.

---

## 10. FAZ TAMAMLANMA KRİTERLERİ

Faz 1'in tamamlanmış sayılması için aşağıdaki şartların tamamının sağlanması gerekir:

- **Vitest Başarımı:** Yazılan tüm birim testlerin lokalde ve CI hattında hatasız geçmesi (`PASS`).
- **Build Başarımı:** `npm run build` komutunun TypeScript veya Next.js derleme hatası vermeden sıfır hata ile tamamlanması.
- **Güvenlik Testi:** Tarayıcı çerezleri veya URL parametreleri değiştirilerek başka şubenin verisine erişilemediğinin (veri sızıntısı olmadığının) doğrulanması.

---

## 11. RİSKLİ VEYA GERİ DÖNÜŞÜ ZOR İŞLEMLER

* **İlişkisel Kolonların Yeniden Adlandırılması (`cafe_id` -> `branch_id`):** 
  - **Neden Riskli?** Tüm kod tabanındaki (servisler, bileşenler, api endpointleri) sorguların tek seferde değiştirilmesini gerektirir. Ufak bir gözden kaçırma çalışma zamanı (runtime) hatalarına yol açabilir.
  - **Çözüm:** TypeScript statik derlemesi ve derleme öncesi `type-check` (`tsc --noEmit`) ile tüm eksik referanslar taranacaktır.

---

## 12. KULLANICI ONAY NOKTALARI

Aşağıdaki adımlarda geliştirme dondurulup sizden onay alınacaktır:

1. **SQL Şema ve Migrasyon Tasarımı:** Şemalar veritabanına uygulanmadan önce onayınız alınacaktır.
2. **Supabase Auth Canlıya Alımı:** Eski giriş sisteminin kapatılıp yeni sisteme geçiş yapılmasından hemen önce.
