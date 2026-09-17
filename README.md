<div align="center">

# ⚡ Ordexa

**Kafe Adisyon • QR Sipariş • Multi-Tenant SaaS**

Modern kafe operasyonlarını müşteri siparişinden mutfak ve yönetim panellerine taşıyan web platformu.

<img src="docs/architecture.svg" alt="Ordexa mimarisi" width="900">

<img src="docs/order-flow.svg" alt="Ordexa order animation" width="900">

</div>

---

## 🧩 Platform

- 🏪 Multi-tenant kafe yapısı
- 📱 QR masa siparişi
- ⚡ Realtime sipariş akışı
- 👨‍🍳 Mutfak + garson panelleri
- 📊 Yönetim ve analytics
- 🪑 Masa / kategori / ürün yönetimi
- 🔐 Supabase RLS
- 🤖 AI entegrasyonlarına uygun yapı
- 🧾 XLSX / raporlama altyapısı

## 🧠 Architecture

```text
Customer / Staff
       ↓
 Next.js App Router
       ↓
 Supabase Auth / API / Realtime
       ↓
 PostgreSQL + Row Level Security
       ↓
 Tenant-isolated data
```

Her işletmenin verisi `cafe_id` üzerinden ayrıştırılır. RLS politikaları cross-tenant erişimi sınırlandırmak için temel güvenlik katmanıdır.

## 🛠️ Tech Stack

Next.js 14 · TypeScript · React · TailwindCSS · Supabase · PostgreSQL · Zod · Zustand/React Query · Radix UI · Framer Motion · Lucide · qrcode.react · XLSX

## 🚀 Kurulum

```bash
git clone https://github.com/swaxforce/ordexa.git
cd ordexa
npm install
cp .env.local.example .env.local
npm run dev
```

Supabase değerlerini `.env.local` içinde tanımlayın. Gerçek secret/API key değerlerini Git'e göndermeyin.

## 📁 Yapı

```text
ordexa/
├── src/
├── supabase/
├── docs/architecture.svg
├── docs/order-flow.svg
├── public/
├── .env.local.example
└── README.md
```

## 🔐 Güvenlik

Production öncesinde RLS, authentication, authorization ve multi-tenant izolasyon testleri yapılmalıdır. Public repository'ye credential commit edilmemelidir.

## 🚧 Durum

**Aktif geliştirme / MVP**

