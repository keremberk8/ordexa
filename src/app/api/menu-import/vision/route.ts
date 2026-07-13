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
    
    const systemPrompt = `Sen dünyanın en gelişmiş menü okuma ve OCR asistanısın. Görevin, sana verilen menü görselindeki TÜM yazıları satır satır analiz etmek, fiyat-ürün eşleşmelerini hatasız yakalamaktır.

KURALLAR:
1. Görseldeki her bir sütunu, köşeyi ve küçük yazıyı tara. Tek bir ürünü bile atlama.
2. Eğer bir metnin yanında veya altında sayısal bir değer (₺, $, veya sadece rakam) varsa, bu kesinlikle bir üründür.
3. Ürün açıklamalarını veya alt başlıkları (Örn: 'çilek, çikolata, karamel, vanilya') ana ürün adının içine dahil etme veya ayrı bir ürün olarak alma, onları temizle.
4. Çıktıyı kesinlikle ve sadece şu JSON formatında dön: [{"name": "Ürün Adı", "price": 150, "category": "Kategori Adı"}]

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

Eğer ürün yukarıdaki kategorilerden birine uymuyorsa, ürünün içeriğine göre en uygun kategoriyi tahmin et.`;

    // Placeholder response - in production, replace with actual AI API call
    const mockResponse = [
      { name: "Filtre Kahve", price: 45, category: "Kahveler" },
      { name: "Vanilya Latte", price: 65, category: "Kahveler" },
      { name: "Trileçe", price: 120, category: "Tatlılar" },
    ];

    // Clean price values - remove currency symbols and ensure number format
    const cleanedResponse = mockResponse.map(item => ({
      name: item.name,
      price: parseFloat(String(item.price).replace(/[^\d.]/g, '')) || 0,
      category: item.category,
    }));

    return NextResponse.json({
      success: true,
      data: cleanedResponse,
    });

  } catch (error) {
    console.error('Vision API error:', error);
    return NextResponse.json(
      { error: 'Görüntü işleme hatası' },
      { status: 500 }
    );
  }
}
