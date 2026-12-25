const keys = ["Place", "Text", "Theme", "Layout", "Color", "Layers", "Pins", "Settings", "About", "Donate", "Download PNG", "Search"];
export const languages: [string, string, string][] = [
  ["en", "English", keys.join("|")],
  ["bn", "বাংলা", "স্থান|লেখা|থিম|লেআউট|রং|স্তর|পিন|সেটিংস|সম্পর্কে|দান করুন|PNG ডাউনলোড|খুঁজুন"],
  ["hi", "हिन्दी", "स्थान|पाठ|थीम|लेआउट|रंग|परतें|पिन|सेटिंग्स|परिचय|दान करें|PNG डाउनलोड|खोजें"],
  ["ur", "اردو", "مقام|متن|تھیم|لے آؤٹ|رنگ|تہیں|پن|ترتیبات|تعارف|عطیہ|PNG ڈاؤن لوڈ|تلاش"],
  ["ar", "العربية", "المكان|النص|السمة|التخطيط|اللون|الطبقات|الدبابيس|الإعدادات|حول|تبرّع|تنزيل PNG|بحث"],
  ["es", "Español", "Lugar|Texto|Tema|Diseño|Color|Capas|Marcas|Ajustes|Acerca de|Donar|Descargar PNG|Buscar"],
  ["fr", "Français", "Lieu|Texte|Thème|Mise en page|Couleur|Calques|Repères|Réglages|À propos|Faire un don|Télécharger PNG|Chercher"],
  ["de", "Deutsch", "Ort|Text|Thema|Layout|Farbe|Ebenen|Pins|Einstellungen|Über|Spenden|PNG laden|Suchen"],
  ["pt", "Português", "Local|Texto|Tema|Layout|Cor|Camadas|Marcadores|Ajustes|Sobre|Doar|Baixar PNG|Buscar"],
  ["ru", "Русский", "Место|Текст|Тема|Макет|Цвет|Слои|Метки|Настройки|О проекте|Поддержать|Скачать PNG|Найти"],
  ["zh", "中文", "地点|文字|主题|版式|颜色|图层|标记|设置|关于|捐赠|下载 PNG|搜索"],
  ["ja", "日本語", "場所|文字|テーマ|レイアウト|色|レイヤー|ピン|設定|概要|寄付|PNG保存|検索"],
];
export const translate = (lang: string) => {
  const words = (languages.find((l) => l[0] === lang) ?? languages[0])[2].split("|");
  return (key: string) => words[keys.indexOf(key)] ?? key;
};
