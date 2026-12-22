"""写真の載せ方を見比べるページ（warm-c/compare.html・warm-c/en/compare.html）を、できあがったトップページから作る。デモだけ。
2026-12-22 yuga：いつものURL（warm-c/）はお店に見せているので、試すものはこの別ページだけに入れる。決まったら消す。
build_products_demo.py の最後に呼ばれる。?photo=new（A＋B）と ?photo=old（店舗の帯＋料理10枚）を左下のボタンで切り替える"""
import re
from pathlib import Path
C = Path(__file__).resolve().parent.parent / 'warm-c'
WP = 'https://glutenfree.co.jp/wp-content/uploads/'
FOODS = ['karaage', 'hamburg', 'mazesoba', 'pizza', 'gnocchi', 'okonomiyaki', 'gyoza', 'ramen', 'pancake', 'cake']

def _sub(pat, rep, x, n):
    x, c = re.subn(pat, lambda m: rep, x)
    assert c == n, (pat, c)
    return x

def main(ver):
    for lang, d, up in (('ja', C, '../'), ('en', C / 'en', '../../')):
        x = (d / 'index.html').read_text(encoding='utf-8')
        T = lambda j, e: j if lang == 'ja' else e
        S = f'{up}assets/img/stores/'
        # 六本木・上野広小路の写真を、届いた鮮明なものに（店舗の帯と店舗一覧）
        x = _sub(r'<img src="' + re.escape(WP) + r'2021/08/DK1-[^"]+"', f'<img src="{S}roppongi.webp" width="1567" height="1045"', x, 1)
        x = _sub(r'<img src="' + re.escape(WP) + r'2025/10/S__104693771[^"]*" width="\d+" height="\d+"(?: data-hq="[^"]*")?', f'<img src="{S}ueno.webp" width="1477" height="1108"', x, 1)
        x = _sub(r"url\('" + re.escape(WP) + r"2021/08/DK1-[^']+'\)", f"url('{S}roppongi.webp')", x, 1)
        x = _sub(r"url\('" + re.escape(WP) + r"2025/10/S__104693771[^']*'\)\"(?: data-hq=\"[^\"]*\")?", f"url('{S}ueno.webp')\"", x, 1)
        F = f'{up}assets/img/food/'
        dish = (f'<section class="wc-dish"><img src="{F}karaage-l.webp" width="1125" height="1382" alt="" loading="lazy" decoding="async">'
                f'<a class="dish-go" href="menu/"><span lang="{lang}">{T("メニューを見る", "View menu")}</span></a></section>')
        rail = (f'<section class="wc-food" aria-label="{T("料理の写真", "Our dishes")}"><ul class="food-rail" tabindex="0">'
                + ''.join(f'<li><img src="{F}{k}.webp" alt="" loading="lazy" decoding="async"></li>' for k in FOODS) + '</ul></section>')
        i = x.index('</div></section>', x.index('<div class="wrap about">')) + len('</div></section>')
        x = x[:i] + '\n' + dish + '\n' + rail + x[i:]
        x = x.replace('</head>', '<meta name="robots" content="noindex"><script>document.documentElement.setAttribute("data-photo",/[?&]photo=old\\b/.test(location.search)?"old":"new")</script></head>', 1)
        x = x.replace('</body>', f'<script src="{up}assets/photo-compare.js?v={ver}"></script>\n</body>', 1)
        # JP / EN の切り替えも、比較ページどうしで行き来する
        x, c = re.subn(r'(<a href=")(en/|\.\./)("[^>]*hreflang=)', lambda m: m.group(1) + m.group(2) + 'compare.html' + m.group(3), x)
        assert c >= 1, 'compare: lang link'
        (d / 'compare.html').write_text(x, encoding='utf-8')
