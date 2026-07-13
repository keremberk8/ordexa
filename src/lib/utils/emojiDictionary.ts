/**
 * Anahtar kelime sözlüğü ile otomatik emoji atama fonksiyonu
 * Ürün adında geçen kelimelere göre uygun emoji seçer
 */

export function getEmojiByProductName(productName: string): string {
  if (!productName) return '🍽️';
  
  const name = productName.toLowerCase();
  
  // TATLILAR VE PASTANET (🍰, 🧁, 🍩, 🍪, 🍮, 🍫)
  if (name.includes('tiramisu') || name.includes('kedidili')) return '🍰';
  if (name.includes('sufle') || name.includes('souffle') || name.includes('çikolata') || name.includes('chocolate') || name.includes('fondü')) return '🍫';
  if (name.includes('cheesecake') || name.includes('kek') || name.includes('pasta') || name.includes('turta') || name.includes('tart')) return '🍰';
  if (name.includes('dondurma') || name.includes('ice cream') || name.includes('magnum') || name.includes('sorbe')) return '🍦';
  if (name.includes('waffle') || name.includes('krep') || name.includes('pankek')) return '🧇';
  if (name.includes('kurabiye') || name.includes('cookie') || name.includes('makaron')) return '🍪';
  if (name.includes('baklava') || name.includes('kadayıf') || name.includes('künefe') || name.includes('sütlaç') || name.includes('kazandibi')) return '🍮';
  
  // KAHVELER VE SICAK İÇECEKLER (☕, 🍵, 🥛)
  if (name.includes('espresso') || name.includes('latte') || name.includes('cappuccino') || name.includes('americano') || name.includes('mocha') || name.includes('filtre kahve') || name.includes('kahve') || name.includes('coffee')) return '☕';
  if (name.includes('çay') || name.includes('tea') || name.includes('bitki çayı') || name.includes('yeşil çay') || name.includes('papatya')) return '🍵';
  if (name.includes('sıcak çikolata') || name.includes('sahlep') || name.includes('süt') || name.includes('milk')) return '🥛';
  
  // BURGERLER, PİZZALAR VE FAST FOOD (🍔, 🍕, 🍟, 🥪)
  if (name.includes('burger') || name.includes('hamburger') || name.includes('cheeseburger') || name.includes('whopper')) return '🍔';
  if (name.includes('pizza') || name.includes('pide') || name.includes('lahmacun') || name.includes('calzone')) return '🍕';
  if (name.includes('patates') || name.includes('fries') || name.includes('cips') || name.includes('nugget') || name.includes('soğan halkası')) return '🍟';
  if (name.includes('sandviç') || name.includes('sandwich') || name.includes('tost') || name.includes('panini') || name.includes('wrap')) return '🥪';
  if (name.includes('hotdog') || name.includes('sosisli')) return '🌭';
  if (name.includes('tako') || name.includes('taco')) return '🌮';
  
  // ET, TAVUK VE ANA YEMEKLER (🥩, 🍗, 🍝, 🥣)
  if (name.includes('antrikot') || name.includes('bonfile') || name.includes('biftek') || name.includes('et') || name.includes('steak') || name.includes('köfte') || name.includes('kebap') || name.includes('iskender')) return '🥩';
  if (name.includes('tavuk') || name.includes('chicken') || name.includes('kanat') || name.includes('şinitzel') || name.includes('schnitzel') || name.includes('tavuk sote')) return '🍗';
  if (name.includes('makarna') || name.includes('pasta') || name.includes('spagetti') || name.includes('spaghetti') || name.includes('penne') || name.includes('mantı')) return '🍝';
  if (name.includes('çorba') || name.includes('soup') || name.includes('ramen')) return '🥣';
  if (name.includes('salata') || name.includes('salad') || name.includes('sezar') || name.includes('roka')) return '🥗';
  if (name.includes('sushi') || name.includes('suşi') || name.includes('karides') || name.includes('balık') || name.includes('fish')) return '🍣';
  
  // SOĞUK İÇECEKLER VE MEŞRUBATLAR (🥤, 🧃, 🧊)
  if (name.includes('kola') || name.includes('coke') || name.includes('pepsi') || name.includes('fanta') || name.includes('sprite') || name.includes('gazoz') || name.includes('soğuk içecek')) return '🥤';
  if (name.includes('limonata') || name.includes('lemonade') || name.includes('mojito') || name.includes('kokteyl')) return '🍹';
  if (name.includes('milkshake') || name.includes('smoothie') || name.includes('frappe')) return '🥤';
  if (name.includes('meyve suyu') || name.includes('juice') || name.includes('portakal suyu')) return '🧃';
  if (name.includes('su') || name.includes('water') || name.includes('soda') || name.includes('maden suyu')) return '💧';
  
  // Default emoji
  return '🍽️';
}

/**
 * Hazır ikon/emoji galerisi için seçenekler
 */
export const EMOJI_GALLERY = [
  { emoji: '☕', name: 'Kahve', keywords: ['kahve', 'coffee', 'espresso', 'latte'] },
  { emoji: '🍕', name: 'Pizza', keywords: ['pizza', 'pide', 'lahmacun'] },
  { emoji: '🍔', name: 'Burger', keywords: ['burger', 'hamburger'] },
  { emoji: '🍰', name: 'Tatlı', keywords: ['tiramisu', 'pasta', 'kek', 'cheesecake'] },
  { emoji: '🍫', name: 'Çikolata', keywords: ['çikolata', 'chocolate', 'sufle'] },
  { emoji: '🍦', name: 'Dondurma', keywords: ['dondurma', 'ice cream'] },
  { emoji: '🧇', name: 'Waffle', keywords: ['waffle', 'pankek'] },
  { emoji: '🍪', name: 'Kurabiye', keywords: ['kurabiye', 'cookie'] },
  { emoji: '🍮', name: 'Sütlaç', keywords: ['baklava', 'sütlaç', 'künefe'] },
  { emoji: '🍵', name: 'Çay', keywords: ['çay', 'tea'] },
  { emoji: '🥛', name: 'Süt', keywords: ['süt', 'milk', 'sıcak çikolata'] },
  { emoji: '🍟', name: 'Patates', keywords: ['patates', 'fries', 'cips'] },
  { emoji: '🥪', name: 'Sandviç', keywords: ['sandviç', 'sandwich', 'tost'] },
  { emoji: '🌭', name: 'Hotdog', keywords: ['hotdog', 'sosisli'] },
  { emoji: '🌮', name: 'Taco', keywords: ['tako', 'taco'] },
  { emoji: '🥩', name: 'Et', keywords: ['antrikot', 'biftek', 'köfte', 'kebap'] },
  { emoji: '🍗', name: 'Tavuk', keywords: ['tavuk', 'chicken', 'şinitzel'] },
  { emoji: '🍝', name: 'Makarna', keywords: ['makarna', 'pasta', 'spagetti'] },
  { emoji: '🥣', name: 'Çorba', keywords: ['çorba', 'soup', 'ramen'] },
  { emoji: '🥗', name: 'Salata', keywords: ['salata', 'salad', 'sezar'] },
  { emoji: '🍣', name: 'Sushi', keywords: ['sushi', 'suşi', 'balık'] },
  { emoji: '🥤', name: 'Kola', keywords: ['kola', 'coke', 'pepsi', 'fanta'] },
  { emoji: '🍹', name: 'Kokteyl', keywords: ['limonata', 'mojito', 'kokteyl'] },
  { emoji: '🧃', name: 'Meyve Suyu', keywords: ['meyve suyu', 'juice'] },
  { emoji: '💧', name: 'Su', keywords: ['su', 'water', 'soda'] },
];
