# Ordexa — Kafe Adisyon & QR Sipariş Platformu

**Ordexa**, kafe ve restoran işletmelerinin masa, ürün, kategori ve sipariş süreçlerini dijitalleştirmek için geliştirilen modern bir **multi-tenant** yönetim ve QR sipariş platformudur.

Müşteriler QR kod üzerinden masalarından sipariş verebilirken işletme tarafında yönetim, mutfak, garson ve analitik ekranları üzerinden operasyon takip edilebilir. Gerçek zamanlı veri akışı Supabase Realtime ile desteklenir.

> Proje klasöründeki mevcut analiz raporu; multi-tenant mimari, RLS, dinamik kafe/masa oluşturma, mutfak ve garson panelleri, autosave ayarları ve admin kurulumu gibi bileşenleri ayrıca dokümante etmektedir.

## ✨ Öne Çıkan Özellikler

- 🏪 Multi-tenant kafe mimarisi
- 📱 QR kod üzerinden masa siparişi
- ⚡ Gerçek zamanlı sipariş takibi
- 👨‍🍳 Mutfak paneli
- 🧑‍🍳 Garson paneli
- 📊 Yönetim ve analytics ekranları
- 🪑 Kafe / masa / kategori / ürün yönetimi
- 🔐 Row Level Security (RLS)
- 🔔 Sipariş ve bildirim altyapısı
- 💾 Supabase PostgreSQL veritabanı
- 🤖 AI entegrasyonlarına uygun altyapı
- 🧾 XLSX veri işlemleri / raporlama altyapısı

## 🛠️ Tech Stack

| Katman | Teknoloji |
|---|---|
| Framework | Next.js 14 — App Router |
| Dil | TypeScript |
| UI | React + TailwindCSS |
| Backend / Database | Supabase + PostgreSQL |
| Authentication | Supabase altyapısı + proje servisleri |
| Realtime | Supabase Realtime |
| Validation | Zod |
| State | Zustand / React Query |
| UI Components | Radix UI |
| Animation | Framer Motion |
| Icons | Lucide React |
| QR | `qrcode.react` |
| OCR / Document | Tesseract.js / XLSX |
| AI | Google GenAI / OpenAI entegrasyonları |

## 🧩 Sistem Mimarisi

```text
                    ┌─────────────────┐
                    │     Next.js     │
                    │   App Router    │
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              ↓              ↓              ↓
        Müşteri QR       Admin Paneli   Operasyon
              │              │          Mutfak / Garson
              └──────────────┼──────────────┘
                             ↓
                    ┌─────────────────┐
                    │    Supabase     │
                    │ PostgreSQL/RLS  │
                    │ Auth / Realtime │
                    └─────────────────┘
```

## 👥 Kullanıcı Rolleri

### Müşteri

- QR kod üzerinden masaya erişir.
- Ürünleri inceler.
- Sepet oluşturur.
- Özel istek ekleyebilir.
- Siparişini gönderir.

### Kafe Personeli

- Aktif siparişleri takip eder.
- Masa durumlarını görüntüler.
- Sipariş durumlarını günceller.
- Mutfak ve servis akışını yönetir.

### Yönetici

- Kafe bilgilerini yönetir.
- Masa, kategori ve ürünleri düzenler.
- Operasyon panellerini kullanır.
- Sistem ayarlarını yönetir.
- Analitik verilere erişir.

## 🔐 Multi-Tenant & RLS

Her kafenin verilerinin birbirinden ayrılması temel mimari hedeflerden biridir. Veri modellerinde `cafe_id` üzerinden tenant izolasyonu sağlanır ve Supabase Row Level Security politikaları kullanılır.

Gerçek üretim ortamında RLS politikalarının düzenli olarak test edilmesi ve cross-tenant veri erişiminin ayrıca doğrulanması gerekir.

## 📦 Kurulum

### 1. Repository'yi klonlayın

```bash
git clone https://github.com/swaxforce/ordexa.git
cd ordexa
```

### 2. Bağımlılıkları yükleyin

```bash
npm install
```

### 3. Environment değişkenlerini oluşturun

```bash
cp .env.local.example .env.local
```

Gerekli Supabase değerlerini `.env.local` içine ekleyin.

> Gerçek API key, secret veya token değerlerini repository'ye commit etmeyin.

### 4. Supabase'i yapılandırın

Supabase projenizi oluşturduktan sonra repository'deki migration dosyalarını uygulayın.

```bash
supabase db push
```

### 5. Geliştirme sunucusunu başlatın

```bash
npm run dev
```

Ardından `http://localhost:3000` üzerinden uygulamayı açabilirsiniz.

## 📁 Proje Yapısı

```text
ordexa/
├── docs/                 # Proje dokümantasyonu
├── public/               # Statik dosyalar
├── src/                  # Next.js uygulama kaynakları
├── supabase/             # Database / migrations / functions
├── .env.example          # Environment şablonu
├── .env.local.example    # Local environment şablonu
├── next.config.js
├── package.json
├── tailwind.config.ts
└── README.md
```

## 🗄️ Temel Veri Modelleri

- `cafes` — Kafe bilgileri
- `profiles` — Kullanıcı profilleri
- `tables` — Masalar
- `categories` — Ürün kategorileri
- `products` — Ürünler
- `orders` — Siparişler
- `order_items` — Sipariş kalemleri
- `notifications` — Bildirimler

## ⚡ Realtime Akış

Sipariş değişiklikleri Supabase Realtime üzerinden ilgili operasyon ekranlarına aktarılabilir. Böylece mutfak ve garson tarafında siparişlerin manuel yenileme gerektirmeden takip edilmesi hedeflenir.

## 🔌 Edge Functions

Sipariş gönderimi gibi backend işlemleri için Supabase Edge Functions kullanılmaktadır. Örneğin `submit-order` fonksiyonu QR sipariş akışında kullanılmaktadır.

## 🧪 Geliştirme Komutları

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run type-check
```

## ⚠️ Güvenlik Notları

- `.env.local` ve gerçek secret değerlerini Git'e göndermeyin.
- Supabase RLS politikalarını production öncesinde test edin.
- Multi-tenant veri izolasyonunu farklı kullanıcı rolleriyle doğrulayın.
- Kullanıcı doğrulama ve yetkilendirme akışlarını production ortamına geçmeden önce gözden geçirin.

## 📊 Proje Durumu

**Aktif geliştirme / MVP**

Repository'deki proje analiz raporu, mevcut mimari için geliştirme alanları arasında authentication, `as any` kullanımı, admin kurulumu ve RLS testlerini ayrıca belirtmektedir.

## 📄 Lisans

MIT
