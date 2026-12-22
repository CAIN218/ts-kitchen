"""トップの新しい案（warm-c/new.html・warm-c/en/new.html）を、できあがったトップページから作る。デモだけ。
2026-12-22 yuga：横に流れるスライドに店舗と料理の写真を混ぜ、店舗には店名を写真になじむ文字で入れる。
「お店で買える商品」はかごの写真1枚にし、PC では公式SNSと同じ帯に並べる。
いつものURL（warm-c/）はお店に見せている間は変えない。yuga の OK が出たら、apply() を index.html に当てる"""
import re
from pathlib import Path
C = Path(__file__).resolve().parent.parent / 'warm-c'
# (画像, 幅, 高さ, 店名 ja, 店名 en, 写真の見せる位置)。料理は、直前の店の今のメニューにあるもの
SLIDES = [
    ('src/images/harajuku.jpg', 1448, 1086, '原宿店', 'Harajuku', ''),
    ('assets/img/food/mazesoba.webp', 0, 0, '', '', ''),
    ('assets/img/food/croquette.webp', 0, 0, '', '', ''),
    ('assets/img/stores/roppongi.webp', 1567, 1045, '六本木店', 'Roppongi', ''),
    ('assets/img/food/karaage.webp', 0, 0, '', '', '50% 82%'),
    ('assets/img/food/okonomiyaki.webp', 0, 0, '', '', ''),
    ('assets/img/stores/ueno.webp', 1477, 1108, '上野広小路店', 'Ueno-Hirokoji', ''),
    ('assets/img/food/orange-chicken.webp', 0, 0, '', '', ''),
    ('assets/img/food/crispy-noodle.webp', 0, 0, '', '', ''),
]

def _sub(pat, rep, x):
    x, c = re.subn(pat, lambda m: rep, x, flags=re.S)
    assert c == 1, (pat, c)
    return x

def apply(x, lang, up):
    T = lambda j, e: j if lang == 'ja' else e
    out = ''
    for i, (src, w, h, ja, en, pos) in enumerate(SLIDES):
        name = T(ja, en)
        size = f' width="{w}" height="{h}"' if w else ''
        st = f' style="object-position:{pos}!important"' if pos else ''
        out += (f'<figure class="car-s{" is-store" if name else ""}" role="group" aria-roledescription="slide" aria-label="{i + 1} / {len(SLIDES)}">'
                f'<img src="{up}{src}"{size}{st} alt="{name or T("料理の写真", "One of our dishes")}" loading="eager" decoding="async" data-car-img>'
                + (f'<figcaption>{name}</figcaption>' if name else '') + '</figure>')
    x = _sub(r'(?<=<div class="car-track" tabindex="0">).*?(?=</div><div class="car-dots">)', out, x)
    x = _sub(r'(?<=aria-roledescription="carousel" aria-label=")[^"]*', T('店舗と料理の写真', 'Our restaurants and dishes'), x)
    alt = T('かごに並んだ商品：唐揚げ粉、たこ焼き粉、天ぷら粉、T&#39;s HOT SAUCE、レシピ本', 'Our products in a basket: karaage mix, takoyaki mix, tempura mix, T&#39;s HOT SAUCE and the recipe book')
    x = _sub(r'<ul class="shop-list">.*?</ul>', f'<a class="shop-ph" href="products/"><img src="{up}assets/img/products/shop-basket.webp" width="1477" height="1108" alt="{alt}" loading="lazy" decoding="async"></a>', x)
    i = x.index('<section class="shop-top"')
    m = re.compile(r'<div class="shop-sns">.*?</section>\s*</div>\n?', re.S).search(x, i)
    x = x[:i] + '<div class="shop-band">' + x[i:m.end()].rstrip() + '</div>\n' + x[m.end():]
    return x.replace('<html ', '<html data-new="1" ', 1)

def main():
    for lang, d, up in (('ja', C, '../'), ('en', C / 'en', '../../')):
        x = apply((d / 'index.html').read_text(encoding='utf-8'), lang, up)
        x, c = re.subn(r'(<a href=")(en/|\.\./)("[^>]*hreflang=)', lambda m: m.group(1) + m.group(2) + 'new.html' + m.group(3), x)
        assert c >= 1, 'new: lang link'
        (d / 'new.html').write_text(x, encoding='utf-8')
