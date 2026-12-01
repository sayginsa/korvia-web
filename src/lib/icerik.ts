import { createReader } from '@keystatic/core/reader';
import Markdoc from '@markdoc/markdoc';
import keystaticConfig from '../../keystatic.config';

export const reader = createReader(process.cwd(), keystaticConfig);

export type Ayarlar = NonNullable<Awaited<ReturnType<typeof reader.singletons.ayarlar.read>>>;

let _ayarlar: Ayarlar | null = null;
export async function ayarlar(): Promise<Ayarlar> {
  if (!_ayarlar) _ayarlar = (await reader.singletons.ayarlar.read())!;
  return _ayarlar;
}

/** Metinlerdeki {sirketAdi}, {satisEposta} gibi yer tutucuları site ayarlarıyla doldurur. */
export async function doldur(metin: string): Promise<string> {
  const a = (await ayarlar()) as Record<string, unknown>;
  return metin.replace(/\{(\w+)\}/g, (m, k) => (typeof a[k] === 'string' ? (a[k] as string) : m));
}

export const BOLUM_ADLARI: Record<string, string> = {
  platform: 'Ürün',
  'yapay-zeka': 'Yapay Zekâ Güvenliği',
  cozumler: 'Çözümler',
  sektorler: 'Sektörler',
  kaynaklar: 'Kaynaklar',
  kurumsal: 'Kurumsal',
};

export const href = (yol: string) => (yol ? `/${yol.replace(/^\/|\/$/g, '')}/` : '/');

export async function tumSayfalar() {
  const liste = await reader.collections.sayfalar.all();
  return liste.map((s) => ({ slug: s.slug, ...s.entry }));
}

export type MenuOgesi = { ad: string; aciklama: string; url: string; ikon?: string };
export type MenuBolumu = { anahtar: string; ad: string; gruplar: { ad: string; ogeler: MenuOgesi[] }[] };

/** Menü, Keystatic'teki sayfaların "Menü bölümü" ve "Menü sırası" alanlarından üretilir. */
export async function menu(): Promise<MenuBolumu[]> {
  const sayfalar = await tumSayfalar();
  const grup = (b: string) =>
    sayfalar
      .filter((s) => s.bolum === b)
      .sort((x, y) => (x.sira ?? 0) - (y.sira ?? 0))
      .map((s) => ({ ad: s.kimlik, aciklama: s.menuAciklama, url: href(s.yol), ikon: s.ikon }));
  // Üst menü (Korvia_2 konumlandırma dokümanı, bölüm 4)
  const oge = (yol: string, ad?: string, ek: Partial<MenuOgesi> = {}): MenuOgesi => {
    const sf = sayfalar.find((x) => x.yol === yol);
    return { ad: ad ?? sf?.kimlik ?? yol, aciklama: sf?.menuAciklama ?? '', url: sf ? href(sf.yol) : yol, ikon: sf?.ikon, ...ek };
  };
  const mevzuat = (ad: string, id: string, aciklama: string): MenuOgesi => ({ ad, aciklama, url: `/mevzuat/#${id}`, ikon: 'kitap' });
  return [
    { anahtar: 'platform', ad: 'Platform', gruplar: [{ ad: 'Platform', ogeler: [
      oge('platform/dlp', 'Next-Generation DLP', { aciklama: 'Veriyi içeriğine ve kullanım bağlamına göre değerlendiren yeni nesil DLP.' }),
      oge('yapay-zeka-guvenligi', 'AI Security', { aciklama: 'Üretken yapay zekâ uygulamalarının yarattığı veri risklerini kontrol altına alın.' }),
      oge('platform/veri-siniflandirma', 'Data Discovery & Classification', { aciklama: 'Hassas verileri keşfedin, sınıflandırın ve görünür hâle getirin.' }),
      oge('platform/tespit-motoru', 'Intelligent Detection Engine'),
      oge('cozumler/iceriden-gelen-risk', 'Insider Risk Management', { aciklama: 'Kullanıcı kaynaklı veri güvenliği risklerinin yönetimi.' }),
    ] }] },
    { anahtar: 'cozumler', ad: 'Çözümler', gruplar: [{ ad: 'Çözümler', ogeler: [
      oge('platform/dlp/uc-nokta', 'Endpoint DLP'),
      oge('platform/dlp/ag-ve-e-posta', 'Network DLP', { aciklama: 'Ağ trafiğini ve web yüklemelerini veri çıkmadan inceleyin.' }),
      oge('platform/dlp/ag-ve-e-posta', 'Email DLP', { aciklama: 'Giden e-postayı ve ekleri gönderilmeden önce denetleyin.', ikon: 'eposta' }),
      oge('platform/dlp/bulut', 'Cloud DLP'),
      oge('yapay-zeka-guvenligi/yapay-zeka-guvenlik-duvari', 'AI Firewall & Shadow AI', { aciklama: 'Yapay zekâ komutlarını denetleyin, onaysız yapay zekâ kullanımını görün.' }),
    ] }] },
    { anahtar: 'sektorler', ad: 'Sektörler', gruplar: [{ ad: 'Sektörler', ogeler: [
      oge('sektorler/kamu', 'Kamu'),
      oge('sektorler/finans', 'Bankacılık ve Finans'),
      oge('sektorler/savunma', 'Savunma Sanayii'),
      oge('sektorler/telekomunikasyon', 'Telekomünikasyon'),
      oge('sektorler/saglik', 'Sağlık'),
      oge('sektorler/enerji', 'Enerji'),
    ] }] },
    { anahtar: 'uyumluluk', ad: 'Uyumluluk', gruplar: [{ ad: 'Uyumluluk', ogeler: [
      oge('mevzuat/kvkk', 'KVKK'),
      mevzuat('GDPR', 'gdpr', "AB'deki kişilerin verisini işleyen kurumlar için işleme güvenliği."),
      mevzuat('BDDK', 'bddk', 'Bankalarda bilgi güvenliği, erişim yönetimi ve iz kayıtları.'),
      mevzuat('SPK', 'spk', 'Sermaye piyasası kurumlarında bilgi güvenliği ve iz kayıtları.'),
      mevzuat('BİG Rehberi', 'big', 'Bilgi ve İletişim Güvenliği Rehberi: kritik verinin sınıflandırılması ve korunması.'),
    ] }] },
    { anahtar: 'kaynaklar', ad: 'Kaynaklar', gruplar: [
      { ad: 'Teknik dokümanlar', ogeler: [
        oge('kaynaklar/poc-rehberi'), oge('kaynaklar/dlp-satin-alma-rehberi'), oge('kaynaklar/dlp-gecis-rehberi'), oge('platform/kurulum'), oge('kaynaklar/sozluk'),
      ] },
      { ad: 'Blog', ogeler: [oge('blog'), oge('sss')] },
    ] },
    { anahtar: 'kurumsal', ad: 'Kurumsal', gruplar: [{ ad: 'Kurumsal', ogeler: [
      oge('hakkimizda'), oge('teknoloji-vizyonumuz'), oge('is-ortaklari'), oge('iletisim'),
    ] }] },
  ];
}

export function markdocHtml(node: Parameters<typeof Markdoc.transform>[0]) {
  return Markdoc.renderers.html(Markdoc.transform(node));
}

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export function tarihTR(iso: string | null | undefined) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${AYLAR[m - 1]} ${y}`;
}

export const KARAR_ADI: Record<string, string> = {
  izle: 'İzle',
  uyar: 'Uyar',
  kaydet: 'Kaydet',
  engelle: 'Engelle',
  maskele: 'Maskele',
};

/** Paragraflar boş satırla ayrılır. */
export const paragraflar = (s: string) => s.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
