import { NextResponse } from 'next/server';
import { OpenAI } from 'openai';

export async function POST(request: Request) {
  try {
    const { image } = await request.json();
    
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OPENAI_API_KEY environment variable is not set' }, { status: 500 });
    }

    const openai = new OpenAI({ apiKey });

    const systemPrompt = `Sen dünyanın en gelişmiş menü okuma ve OCR asistanısın. Görevin, sana verilen menü görselindeki TÜM yazıları satır satır analiz etmek, fiyat-ürün eşleşmelerini hatasız yakalamaktır.
    KURALLAR:
    1. Görseldeki her bir sütunu, köşeyi ve küçük yazıyı tara. Tek bir ürünü bile atlama.
    2. Eğer bir metnin yanında veya altında sayısal bir değer (₺, $, veya sadece rakam) varsa, bu kesinlikle bir üründür.
    3. Ürün açıklamalarını veya alt başlıkları ana ürün adının içine dahil etme, onları temizle.
    4. Çıktıyı kesinlikle ve sadece şu JSON formatında dön: [{"name": "Ürün Adı", "price": 150, "category": "Kategori Adı"}]`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            { type: "text", text: "Bu menü görselindeki tüm kategorileri ve ürünleri analiz et." },
            { type: "image_url", image_url: { url: image } }
          ],
        },
      ],
      response_format: { type: "json_object" }
    });

    const rawContent = response.choices[0].message.content || '{}';
    const parsedData = JSON.parse(rawContent);

    const cleanProducts = (parsedData.products || parsedData).map((product: any) => {
      let rawPrice = String(product.price);
      let numericPrice = parseFloat(rawPrice.replace(/[^0-9.]/g, ''));
      
      return {
        name: product.name.trim(),
        price: isNaN(numericPrice) ? 0 : numericPrice,
        category: product.category ? product.category.trim() : 'Genel'
      };
    });

    return NextResponse.json({ success: true, products: cleanProducts });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
