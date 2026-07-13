import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(request: Request) {
  try {
    const { image } = await request.json();
    if (!image) {
      return NextResponse.json({ error: 'Görsel verisi eksik' }, { status: 400 });
    }

    const base64Data = image.split(',')[1] || image;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            { text: "Görevin, sana verilen restoran/kafe menü görselindeki TÜM yazıları satır satır analiz etmek, fiyat-ürün eşleşmelerini hatasız yakalamaktır. Görselin arkasındaki büyük 'COFFEE' yazısı gibi filigranları tamamen yok say ve öndeki ürünlere odaklan. Fiyat fontlarındaki 'S40', 'S60' gibi stilize 'S' harflerini veya para birimi simgelerini temizle, sadece saf sayısal değeri al. Tek bir ürünü bile atlama!" },
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64Data
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            products: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  price: { type: Type.STRING },
                  category: { type: Type.STRING }
                },
                required: ['name', 'price', 'category']
              }
            }
          },
          required: ['products']
        }
      }
    });

    const resultText = response.text;
    const parsedData = JSON.parse(resultText || '{"products":[]}');

    const cleanProducts = parsedData.products.map((product: any) => {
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
