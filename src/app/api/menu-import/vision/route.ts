import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'Dosya bulunamadı' },
        { status: 400 }
      );
    }

    // Convert file to base64
    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString('base64');
    const mimeType = file.type;
    const dataUrl = `data:${mimeType};base64,${base64}`;

    // Call AI Vision API (OpenAI or Gemini)
    // For now, we'll use a placeholder structure
    // In production, you would call the actual AI API here
    
    const systemPrompt = `Bu bir restoran/kafe menü görselidir. Görseldeki TÜM kategorileri ve İSTİSNASIZ TÜM ürünleri fiyatlarıyla birlikte oku. Hiçbir ürünü atlama. Görseldeki arka plan süslerini, logoları ve TL sembollerini temizle. Ürünleri ve fiyatları zeki bir şekilde birbiriyle eşleştir. En önemlisi, her ürünün adından ve içeriğinden yola çıkarak hangi kategoriye ait olması gerektiğini kendin tespit et.

KATEGORİ ATAMA KURALLARI:
- Kahve, Latte, Espresso, Americano, Cappuccino, Mocha, Filtre, Türk -> "Kahveler"
- Çay, Matcha, Bitki çayı -> "Çaylar"
- Tatlı, Trileçe, Cheesecake, Pasta, Tiramisu, Waffle, Dondurma -> "Tatlılar"
- Burger, Sandviç, Tost -> "Burgerler ve Sandviçler"
- Pizza -> "Pizzalar"
- Salata -> "Salatalar"
- Çorba -> "Çorbalar"
- Kola, Gazoz, Limonata, Meyve suyu, Ayran -> "Soğuk İçecekler"
- Su -> "Sular"
- Kahvaltı, Omlet, Menemen -> "Kahvaltılıklar"
- Ana yemek, Et, Tavuk, Balık -> "Ana Yemekler"

Eğer ürün yukarıdaki kategorilerden birine uymuyorsa, ürünün içeriğine göre en uygun kategoriyi tahmin et. Bana cevabı kesinlikle şu JSON formatında ver: [{"name": "Ürün Adı", "price": 190, "category": "Kategori Adı"}]`;

    // Placeholder response - in production, replace with actual AI API call
    const mockResponse = [
      { name: "Filtre Kahve", price: 45, category: "Kahveler" },
      { name: "Vanilya Latte", price: 65, category: "Kahveler" },
      { name: "Trileçe", price: 120, category: "Tatlılar" },
    ];

    return NextResponse.json({
      success: true,
      data: mockResponse,
    });

  } catch (error) {
    console.error('Vision API error:', error);
    return NextResponse.json(
      { error: 'Görüntü işleme hatası' },
      { status: 500 }
    );
  }
}
