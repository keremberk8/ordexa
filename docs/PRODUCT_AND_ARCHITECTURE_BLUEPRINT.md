# PRODUCT AND ARCHITECTURE BLUEPRINT
## Next-Gen AI-Powered Restaurant Operating System (Adisyo Redefined)

**Hazırlayan:** Product Architect, Senior SaaS Architect & Lead Full-Stack Engineer  
**Sürüm:** 1.0.0  
**Tarih:** 16 Temmuz 2026  

---

## 1. MEVCUT DURUM İLE HEDEF ÜRÜN ARASINDAKİ GAP ANALİZİ

Mevcut proje kod tabanı ile hedeflenen "Restaurant Operating System" (Restoran İşletim Sistemi) vizyonu arasındaki temel farklar (Gap) aşağıda detaylandırılmıştır:

| Özellik / Katman | Mevcut Durum | Hedef Ürün (ROS) | Eksiklik ve Gap Analizi |
| :--- | :--- | :--- | :--- |
| **Tenant Hiyerarşisi** | Düzlemsel tek seviyeli Kafe (`cafes`) modeli. Zincir şube desteği yok. | Platform -> Şirket (Org) -> Marka -> Şube hiyerarşisi. | Veri modeli tamamen değişmeli. Tablolar şube ve marka bazlı bölümlenmeli. |
| **Kimlik Doğrulama** | Plaintext şifreler, güvensiz çerez kontrolü (`auth-token`). | JWT tabanlı Supabase Auth + Kriptografik oturum yönetimi. | Supabase Auth entegrasyonu tamamen eksik. Middleware ve servisler yeniden yazılmalı. |
| **İstasyon Yönetimi** | Mutfak (`kitchen`) ve Bar (`bar`) adında hardcoded iki departman. | Sınırsız dinamik istasyon (Nargile, Izgara, Soğuk Mutfak vb.). | Ürünlerin ve sipariş kalemlerinin dinamik istasyonlara yönlendirilme algoritmaları yazılmalı. |
| **Sipariş Durumları** | Basit tek yönlü sipariş durum alanı (`status`). | Order, Order Item ve Station Ticket durum makineleri (State Machines). | Her kalemin kendi yaşam döngüsünü yönettiği asenkron durum yapısı kurulmalı. |
| **QR ve Masa Güvenliği** | Sabit URL parametreli QR kodlar (`/[cafe-slug]/[table-number]`). | Kriptografik olarak imzalanmış, süreli ve yenilenebilir QR kodlar + Masa Oturumu. | Sabit QR yapısından dinamik masa anahtarı (Table Session Token) yapısına geçilmeli. |
| **Yapay Zekâ Entegrasyonu** | Sadece istemci bağımlılıklarında AI kütüphaneleri var, entegrasyon yok. | Karar destekli, onay mekanizmalı menü analitiği, stok tahmini ve OCR. | Güvenli AI API katmanı oluşturulmalı ve veritabanı analiz servisleri yazılmalı. |
| **Stok ve Reçete** | Stok takibi yok denecek düzeyde (sadece veritabanı alanı). | Reçete bazlı anlık stok düşümü, fire/zayi takibi ve tedarik yönetimi. | Stok hareketleri (`inventory_movements`) ve reçete (`recipes`) modülleri sıfırdan yazılmalı. |
| **Test Altyapısı** | Sıfır test (Unit, Integration, E2E testleri bulunmuyor). | Jest/Vitest + Playwright ile en az %80 test kapsama oranı. | Test kütüphaneleri kurulmalı, mock Supabase istemcileri yazılmalı. |

---

## 2. MODÜL BAZLI ÜRÜN KAPSAMI

Restoran İşletim Sistemi, modüler bir yapıya bölünmüştür:

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                  CORE ENGINE                                    │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌───────────────────────┐  │
│  │   Multi-Tenant Auth  │  │   Tenant Isolation   │  │   Audit & Event Log   │  │
│  └──────────────────────┘  └──────────────────────┘  └───────────────────────┘  │
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                               OPERATIONAL TOOLS                                 │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌───────────────────────┐  │
│  │     QR Ordering      │  │ Dynamic Station KDS  │  │   Waiter Dashboard    │  │
│  └──────────────────────┘  └──────────────────────┘  └───────────────────────┘  │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌───────────────────────┐  │
│  │   Menu Management    │  │   POS & Payments     │  │  Inventory & Recipe   │  │
│  └──────────────────────┘  └──────────────────────┘  └───────────────────────┘  │
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                               INTELLIGENCE LAYER                                │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌───────────────────────┐  │
│  │    AI Suggestion     │  │  Business Analytics  │  │  Anomaly / Fraud Det. │  │
│  └──────────────────────┘  └──────────────────────┘  └───────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### A. Core Engine (Çekirdek Sistem)
- **Multi-Tenant Auth:** Şirket, marka ve şube kırılımlı yetki yönetimi.
- **Tenant Isolation:** Veritabanı ve sorgu katmanında RLS güvencesi.
- **Audit Logging:** Hassas tüm işlemlerin (iptaller, ikramlar, ayar değişiklikleri) geri döndürülemez şekilde loglanması.

### B. Operational Modules (Operasyonel Modüller)
- **QR Sipariş & Masa Oturumu:** Müşterinin sepet oluşturup sipariş verdiği, garson çağırıp hesap ödediği mobil web uygulaması.
- **Dinamik İstasyon (KDS - Kitchen Display System):** Her istasyon operatörünün kendine ait ekran üzerinden gelen sipariş kalemlerini yönetmesi.
- **Garson Yönetimi:** Masa taşıma, masa birleştirme, sipariş düzenleme ve hesap kapatma.
- **Menü Yönetimi:** Şubeye özel fiyatlandırma, varyasyon tanımlama, alerjen bilgileri ve stok entegrasyonu.
- **Ödeme & Hesap Paylaşımı:** Nakit, kart, parçalı ödeme, ürün bazlı hesap bölme ve bahşiş modülü.

### C. Intelligence & Analytics Layer (Zekâ ve Analiz Katmanı)
- **Karar Destekli Yapay Zekâ:** Menü performansı analizi, çapraz satış önerileri, popüler saat tahminleme.
- **Raporlama Paneli:** Ciro, iptal/ikram oranları, garson servis hızı ve masa devir süreleri.

---

## 3. KULLANICI ROLLERİ VE YETKİ MATRİSİ

Sistemde roller dinamik olarak tanımlanabilse de, varsayılan rol matrisi ve izin hiyerarşisi aşağıdaki gibidir:

| Yetki / Rol | Platform Admin | Org Owner | Brand Mgr | Branch Mgr | Waiter | Cashier | Station Op |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Sistem Ayarlarını Düzenleme** | Evet | Hayır | Hayır | Hayır | Hayır | Hayır | Hayır |
| **Yeni Şube/Kafe Tanımlama** | Evet | Evet | Hayır | Hayır | Hayır | Hayır | Hayır |
| **Şubeler Arası Fiyat Güncelleme** | Evet | Evet | Evet | Hayır | Hayır | Hayır | Hayır |
| **Masa & QR Kod Üretimi** | Evet | Evet | Evet | Evet | Hayır | Hayır | Hayır |
| **Sipariş Kabul/İptal Etme** | Evet | Evet | Evet | Evet | Evet | Evet | Hayır |
| **İkram & İndirim Uygulama** | Evet (Sınırsız) | Evet (Sınırsız) | Evet (Limitli) | Evet (Limitli) | Hayır | Evet (Limitli) | Hayır |
| **İstasyon Hazırlık Durumu Değiştirme** | Evet | Hayır | Hayır | Evet | Hayır | Hayır | Evet |
| **Hesap Kapatma / Ödeme Alma** | Evet | Evet | Hayır | Evet | Hayır | Evet | Hayır |

---

## 4. ORGANIZATION, BRAND, BRANCH VE TENANT VERİ MODELİ

Çok kiracılı yapıyı güvenceye almak amacıyla tasarlanan veritabanı hiyerarşisi:

```
Platform
 └── Organizations (Şirketler / Marka Grupları)
      └── Brands (Markalar - Örn: Piccolo Mondo, Kahve Dünyası)
           └── Branches (Şubeler - Örn: Kadıköy Şubesi, Beşiktaş Şubesi)
                ├── Tables (Masalar)
                ├── Stations (Dinamik Hazırlama İstasyonları)
                ├── Employees / Profiles (Çalışanlar)
                └── Orders (Siparişler)
```

Tüm ilişkisel tablolarda sorguların yanlışlıkla sızmasını engellemek üzere **`branch_id`** ve **`brand_id`** kolonları zorunlu tutulacak ve bu kolonlar üzerinde PostgreSQL RLS politikaları yürütülecektir.

---

## 5. SİPARİŞ VE İSTASYON AKIŞ DİYAGRAMI

Sipariş kalemlerinin dinamik istasyonlara dağılımını ve durum değişimlerini gösteren akış şeması:

```mermaid
stateDiagram-v2
    [*] --> Draft : Sipariş Sepette (Müşteri)
    Draft --> PendingApproval : Müşteri Siparişi Gönderdi
    
    state PendingApproval {
        [*] --> WaitingForStaff : Onay Bekleniyor
        WaitingForStaff --> Approved : Garson / POS Manuel Onay
        WaitingForStaff --> AutoApproved : Sistem Otomatik Onay
    }

    PendingApproval --> Cancelled : Sipariş Reddedildi (Stok yetersiz vb.)
    
    state Accepted_Preparation {
        [*] --> RoutingToStations : Ürün İstasyonlarına Böl
        
        state RoutingToStations {
            Pizza_Burger --> Kitchen_Station : Mutfak Ekranı
            Latte_Cola --> Bar_Station : Bar Ekranı
            Pasta --> Dessert_Station : Tatlı Ekranı
        }
        
        state Kitchen_Station {
            [*] --> Kit_Pending
            Kit_Pending --> Kit_Preparing : Hazırlanıyor
            Kit_Preparing --> Kit_Ready : Hazırlandı
        }
        
        state Bar_Station {
            [*] --> Bar_Pending
            Bar_Pending --> Bar_Preparing : Hazırlanıyor
            Bar_Preparing --> Bar_Ready : Hazırlandı
        }
    }

    Approved --> Accepted_Preparation : Hazırlık Süreci Başladı
    AutoApproved --> Accepted_Preparation : Hazırlık Süreci Başladı

    state ReadyForService {
        [*] --> WaiterNotified : Garsona Bildirim Düştü
        WaiterNotified --> FoodServed : Ürün Servis Edildi
    }

    Accepted_Preparation --> ReadyForService : Tüm İstasyon Biletleri 'Ready' Oldu
    FoodServed --> Delivered : Sipariş Teslim Edildi
    Delivered --> Paid : Ödeme Alındı
    Paid --> Completed : Sipariş Kapatıldı (Arşive Taşındı)
    
    Accepted_Preparation --> Cancelled : Yönetici/Garson İptal Etti
```

---

## 6. ÖNERİLEN VERİTABANI VARLIKLARI VE İLİŞKİLERİ

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ BRANDS : "sahiptir"
    BRANDS ||--o{ BRANCHES : "sahiptir"
    BRANCHES ||--o{ TABLES : "barındırır"
    BRANCHES ||--o{ STATIONS : "kurar"
    BRANCHES ||--o{ ORDERS : "alır"
    BRANCHES ||--o{ CATEGORIES : "yönetir"
    BRANCHES ||--o{ EMPLOYEES : "istihdam_eder"

    CATEGORIES ||--o{ PRODUCTS : "içerir"
    PRODUCTS }o--o{ STATIONS : "hazırlanır"

    ORDERS ||--o{ ORDER_ITEMS : "içerir"
    ORDER_ITEMS }o--|| PRODUCTS : "referans"
    ORDER_ITEMS }o--|| STATIONS : "hazırlanma_yeri"
    ORDERS ||--o{ SERVICE_CALLS : "oluşturur"
    TABLES ||--o{ ORDERS : "masanın_siparişleri"
    TABLES ||--o{ SERVICE_CALLS : "masanın_çağrıları"

    ORDERS ||--o{ PAYMENTS : "ödemeler"
    ORDERS ||--o{ ORDER_HISTORY : "arşivlenir"
```

### Varlıklar (Entities) Detayları:
1. **organizations:** Üst faturalama ve hesap sahibi limitleri.
2. **brands:** Logolar, menüler, genel ayarlar ve marka genelinde fiyat politikaları.
3. **branches:** Adres, özel vergi oranları, şubeye özel para birimi ve çalışma saatleri.
4. **stations:** Şubede bulunan fiziksel veya mantıksal üretim noktaları (Mutfak, Bar, Nargile vb.).
5. **employees (profiles):** Supabase Auth `auth.users` ile ilişkili, şube ve marka yetkilerine sahip çalışanlar.
6. **products:** Fiyat, KDV, içerik, alerjenler, porsiyon varyasyonları ve bağlı olduğu varsayılan istasyon.
7. **orders:** Sipariş türü (QR, gel-al, garson), masa ID, genel sipariş durumu, toplam KDV ve indirim.
8. **order_items:** Sipariş içerisindeki bağımsız ürün kalemleri, ekstra seçenekler (seçilen soslar, pişme derecesi vb.) ve kalem bazlı hazırlık durumları.
9. **payments:** Ödeme yöntemi (nakit, kart, online), ödenen tutar, bahşiş ve ödeme durumu.

---

## 7. REALTIME MİMARİSİ

Gerçek zamanlı veri akışı performansı optimize etmek ve memory leak oluşturmamak adına aşağıdaki gibi tasarlanmıştır:

### Kanal Tasarımı (Channel Design)
Realtime kanalları global olarak değil, şube ve istasyon bazlı filtrelenerek açılacaktır:
1. **`branch-orders:{branch_id}`**: Garsonlar ve kasiyerler için ilgili şubenin sipariş güncellemeleri.
2. **`station-tickets:{branch_id}:{station_id}`**: İstasyon ekranları (KDS) için sadece o istasyonu ilgilendiren kalem güncellemeleri.
3. **`table-session:{session_token}`**: Aynı masada oturan kişilerin sepetlerini ve sipariş durumlarını anlık senkronize eden kanal.

### Bağlantı Temizliği (Connection Cleanup)
Next.js App Router üzerinde sayfa değişikliklerinde eski kanalların havada kalmaması için custom React hook'ları yazılacaktır:
```typescript
useEffect(() => {
  const channel = supabase.channel(`branch-orders:${branchId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `branch_id=eq.${branchId}` }, payload => {
      // Sipariş state güncellemesi
    })
    .subscribe();

  return () => {
    // KESİNLİKLE removeChannel kullanarak bağlantıyı kapat
    supabase.removeChannel(channel);
  };
}, [branchId]);
```

---

## 8. QR GÜVENLİK VE MASA OTURUMU TASARIMI

Sabit QR kodların kopyalanıp evden veya başka masadan sipariş verilmesini engellemek üzere **Cryptographic Table Session (Kriptografik Masa Oturumu)** tasarımı uygulanacaktır:

```
[Masa Fiziksel QR] ──► URL: /order/scan?table_id={uuid}&salt={random_salt}
                             │
                             ▼
                    [Sistem Kontrolü]
      Doğrulanmış salt aktif ise -> Yeni bir Table Session Token üret (JWT)
      Bu token tarayıcı çerezi (HttpOnly, Secure) veya localStorage'da tutulur.
                             │
                             ▼
                    [Sipariş Gönderimi]
      Tüm sipariş istekleri header'da 'X-Table-Session-Token' taşır.
      Backend JWT'yi doğrular, salt uyuşmuyorsa siparişi reddeder.
```

- **Masa Değişikliği / İptal:** Bir masa hesabı ödeyip ayrıldığında veya garson masayı temizlediğinde, veritabanındaki masa oturum tuzu (`salt`) değiştirilir. Böylece eski QR linkini elinde bulunduranların oturumu anında düşer.
- **Masa Paylaşımı:** Aynı masada oturan diğer kişiler QR'ı okuttuklarında mevcut aktif oturuma (Active Session) bağlanırlar. Bu sayede ortak hesabı veya sepeti görebilirler.

---

## 9. RLS VE GÜVENLİK MODELİ

Veri güvenliği tamamen PostgreSQL satır bazlı güvenlik (RLS) seviyesine indirilecektir.

### 1. Çalışan Yetkilendirmesi
Çalışanların kendi şubesi dışındaki verilere erişmesini engelleyecek RLS politikası örneği:
```sql
CREATE POLICY "Branch staff access isolation"
    ON orders
    FOR ALL
    USING (
        branch_id IN (
            SELECT branch_id FROM employee_branches
            WHERE employee_id = auth.uid()
        )
    );
```

### 2. Müşteri Erişim Yetkilendirmesi
Müşterinin sadece kendi oturduğu masanın siparişlerini görmesini sağlayan RLS politikası:
```sql
CREATE POLICY "Customer table session isolation"
    ON orders
    FOR SELECT
    USING (
        table_session_id = current_setting('request.jwt.claims', true)::jsonb->>'table_session_id'
    );
```

---

## 10. YAPAY ZEKÂ ÖZELLİKLERİNİN TEKNİK SINIRLARI

Yapay zekâ (AI) özellikleri operasyonel güvenliği tehlikeye atmayacak şekilde **yardımcı (Co-pilot)** olarak tasarlanmıştır.

### Güvenlik Sınırları ve Kurallar:
1. **Alerjen Bilgisi Uyarısı:** AI menüdeki ürün içeriklerinden alerjen analizi yapabilir. Ancak bu analiz kesin bir bilgi olarak müşteriye sunulamaz; her zaman restorandaki yetkili çalışanın onayı veya ürünün reçetesindeki manuel girilmiş alerjen bilgisi esas alınır.
2. **Fiyat ve Menü Güncelleme:** AI kârlılık oranlarına göre fiyat artışı veya menü sıralaması önerisi sunabilir. Ancak sistem kesinlikle **otomatik fiyat güncellemesi yapmaz**. Yönetici panelinde öneri "Uygula" butonuyla onaylandıktan sonra geçerli olur.
3. **Mali Veri Tahminleme:** AI yoğunluk ve ciro tahmini yaparken sadece geçmiş anonimleştirilmiş sipariş verilerini kullanır. Kişisel veriler (KVKK gereğince müşteri isimleri, telefonları vb.) AI modellerine gönderilmez.

---

## 11. MVP, V1 VE V2 YOL HARİTASI

### MVP (Minimum Uygulanabilir Ürün) - Çekirdek Yapı
- Supabase Auth + JWT tabanlı kimlik doğrulama.
- Organizasyon -> Şube tabanlı iki seviyeli veri modeli.
- Temel kategorilendirme ve ürün yönetimi.
- Güvenli Masa QR sipariş sistemi (HttpOnly çerez oturumlu).
- Dinamik KDS (İstasyon ekranları) ve Garson paneli.
- Realtime sipariş takibi ve basit nakit/kart ödeme yönetimi.

### V1 (Profesyonel Sürüm) - Genişletilmiş Özellikler
- Reçete bazlı otomatik stok düşümü ve kritik seviye uyarıları.
- Gelişmiş ödeme bölme (kişi başı, ürün bazlı hesap paylaşımı).
- Yapay zekâ menü yardımcısı (Açıklama üretimi, akıllı ikon eşleştirme).
- Müşteriye anlık tahmini hazırlama süresi gösteren takip ekranı.
- Temel entegrasyon API'leri (Termal yazıcılar, POS entegrasyonu).

### V2 (Kurumsal & Zincir & AI) - Üst Düzey Çözümler
- Çoklu Marka (Zincir) ve Franchise yönetim katmanları.
- Yapay zekâ destekli talep tahmini, akıllı çapraz satış motoru ve anomalili iptal/indirim tespiti.
- Üçüncü parti yemek sipariş platformları entegrasyon adaptörleri (Yemeksepeti, Getir vb.).
- Çevrimdışı (Offline) çalışma yeteneğine sahip POS senkronizasyon altyapısı.

---

## 12. HER AŞAMANIN RİSKLERİ VE BAĞIMLILIKLARI

| Aşama | Riskler | Bağımlılıklar | Azaltma (Mitigation) Planı |
| :--- | :--- | :--- | :--- |
| **MVP** | Mevcut verilerin yeni multi-tenant şemaya taşınırken bozulması. | Supabase Auth entegrasyonu. | Mevcut verileri yeni şemaya aktaracak güvenli migration scriptleri hazırlamak. |
| **V1** | Gerçek zamanlı stok düşümündeki asenkron gecikmelerin çakışma yaratması. | Reçete ve stok tabloları tasarımı. | Stok düşümünü database transaction ve lock mekanizmalarıyla gerçekleştirmek. |
| **V2** | Dış API'lerin (Yemeksepeti vb.) sürüm değişiklikleri ve kesintileri. | Entegrasyon partnerlerinin API dökümanları. | Adapter mimarisi kurarak dış kesintilerden çekirdek sipariş akışını izole etmek. |

---

## 13. MEVCUT DOSYALARDAN HANGİLERİNİN KORUNACAĞI, REFACTOR EDİLECEĞİ VEYA DAHA SONRA KALDIRILACAĞI

Yeni mimariye geçiş sürecinde mevcut dosyaların durumu:

### Korunacak Dosyalar (As-Is veya Minimal Değişiklikle)
- Temel Radix ve Shadcn UI bileşenleri ([src/components/ui/](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/components/ui/)).
- `class-variance-authority` ve Tailwind yardımcı metotları ([src/lib/utils/](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/lib/utils/)).

### Refactor Edilecek Dosyalar (Kritik)
- [src/middleware.ts](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/middleware.ts): Cookie bazlı kontrolden, gerçek Supabase session (JWT) kontrolüne refactor edilecek.
- [src/lib/supabase/client.ts](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/lib/supabase/client.ts): Hardcoded URL ve key fallbacks kaldırılacak, yalnızca çevre değişkenleri kullanılacak.
- [src/lib/db/services/authService.ts](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/lib/db/services/authService.ts): Plaintext şifre karşılaştırması kaldırılacak, tamamen Supabase Auth metotlarına bağlanacak.
- [src/app/[cafe-slug]/[table-number]/page.tsx](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/app/[cafe-slug]/[table-number]/page.tsx): Güvenli masa oturumu token'ını header ile gönderecek ve browser `alert` mekanizmaları Toast bildirimlerine dönüştürülecek.
- [src/lib/db/services/orderService.ts](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/lib/db/services/orderService.ts): KDS yönlendirme algoritmalarına uyumlu hale getirilecek ve büyüklüğü parçalanacak.

### Kaldırılacak / Değiştirilecek Dosyalar (Daha Sonra)
- [src/app/admin/settings/cleanup.ts](file:///c:/Users/CZAL-VİCTUS/Desktop/adisyo/src/app/admin/settings/cleanup.ts): Client-side kontrolsüz silme işlemlerine izin verdiği için tamamen sunucu API tarafına taşınarak kaldırılacak.
- `schema.sql` içerisindeki tüm yetkisiz / politikasız tablolar yenileriyle ezilecek.

---

## 14. İLK UYGULANMASI GEREKEN EN KÜÇÜK VE GÜVENLİ GELİŞTİRME AŞAMASI

İlk aşama, **kod tabanına zarar vermeden güvenlik açıklarını kapatmak ve veri modelini hazırlamak** olmalıdır:

1. **Supabase Auth Migrasyonu:** `profiles` tablosunu `auth.users` ile tamamen ilişkilendirmek ve JWT tabanlı login ekranını kurmak.
2. **Çevre Değişkenleri Temizliği:** `client.ts` içerisindeki hardcoded fallback değerleri kaldırmak.
3. **Yeni Veri Şeması Tanımlama:** `organizations` ve `branches` tablolarını kurup mevcut `cafes` tablosunu `branches` tablosuna dönüştüren migrasyon sql'ini hazırlamak.
4. **Bypass Fallback Kodlarının Kaldırılması:** Sayfalardaki `limit(1)` ile en üstteki kafeyi çeken güvenlik açıklarını kapatmak.

---

## 15. MEVCUT ADİSYO VE BENZERİ SİSTEMLERDEN FARKLILAŞMAK İÇİN EN GÜÇLÜ 10 ÜRÜN ÖNERİSİ

1. **Çoklu Kişi Ortak Sepet Oturumu:** Bir masada oturan arkadaş grubu, tek bir QR kod taratıp gerçek zamanlı olarak sepetlerine ürün ekleyebilir ve kimin ne eklediğini canlı görebilir.
2. **Akıllı Hazırlama Süresi Tahmini:** Mutfaktaki aktif istasyon yoğunluğunu analiz ederek müşteriye sipariş verirken *"Siparişiniz ortalama 12 dakika içinde hazır olacaktır"* tahmini sunulması.
3. **Hesap Paylaşım Motoru (Split-Bill):** QR menü üzerinden masadaki kişilerin hesabı kişi başı, ürün bazlı veya eşit miktarda bölüşerek doğrudan online ödeyebilmesi.
4. **Dinamik Mutfak Yönlendirmeli KDS:** Siparişlerin barlara, fırına ve mutfaklara otomatik bölünmesi ve tümü hazır olduğunda garsona otomatik servis bildirimi gitmesi.
5. **AI Menü Optimizasyon Danışmanı:** En çok satan ama en az kâr ettiren veya satışı düşük ürünleri analiz ederek menü sıralaması ve fiyatlandırma önerileri sunması.
6. **Mutfak Yoğunluğuna Göre Dinamik Menü:** Mutfak aşırı yoğunlaştığında, hazırlanma süresi uzun olan ürünlerin QR menüde geçici olarak "Hazırlanıyor / Yoğunluk nedeniyle geçici dışı" statüsüne otomatik alınması.
7. **Erişilebilirlik Modu:** Görme engelliler için sesli menü okuma ve yüksek kontrastlı renk şablonları.
8. **KVKK Uyumlu Akıllı Alerjen Profili:** Müşterinin kendi alerjenlerini (Gluten, fıstık vb.) sisteme bir kez kaydetmesiyle menüdeki riskli ürünlerin otomatik olarak kırmızı uyarı ile gösterilmesi.
9. **Operasyonel Anomali ve Dolandırıcılık Tespiti:** Sistem genelinde olağan dışı iptaller, aşırı indirimler veya şüpheli masa devirlerini yöneticinin anlık olarak mobil bildirimle görebilmesi.
10. **Şube Sağlık Skoru:** Ciro, müşteri memnuniyeti, garson servis süresi ve fire oranlarını birleştirerek şubeye genel bir verimlilik skoru atanması ve şubelerin karşılaştırılması.
