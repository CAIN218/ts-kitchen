"""トップの新しい案（warm-c/new.html・warm-c/en/new.html）を、できあがったトップページから作る。デモだけ。
2026-12-22 yuga：横に流れるスライドに店舗と料理の写真を混ぜ、店舗には店名を写真になじむ文字で入れる。
「お店で買える商品」はかごの写真1枚にし、PC では公式SNSと同じ帯に並べる。
いつものURL（warm-c/）はお店に見せている間は変えない。yuga の OK が出たら、apply() を index.html に当てる"""
import re
from pathlib import Path
C = Path(__file__).resolve().parent.parent / 'warm-c'
WP = 'https://glutenfree.co.jp/wp-content/uploads/'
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

# ---- 改善版（demo.html。2026-12-22 yuga「ChatGPT からのフィードバックでデモを作ってみて」）。採用が決まったら apply() とまとめる ----
TC = 'https://www.tablecheck.com/{lang}/{slug}/reserve/landing'
# (id, 予約ページの名前, メニューのタブ, 店名 ja, 店名 en)。六本木店は共通ページと同じ名前（2026-12-22 に日英6ページを開いて確認）
SHOPS = [('store-harajuku', 'glutenfree-harajuku', 'harajuku', '原宿店', 'Harajuku'),
         ('store-roppongi', 'glutenfree', 'roppongi', '六本木店', 'Roppongi'),
         ('store-ueno', 'glutenfree-uenohirokoji', 'ueno', '上野広小路店', 'Ueno-Hirokoji')]

def improve(x, lang, up, names):
    T = lambda j, e: j if lang == 'ja' else e
    sp = lambda j, e: f'<span lang="{lang}">{T(j, e)}</span>'
    hours, menu, book = sp('店舗・営業時間', 'Locations &amp; Hours'), sp('メニュー', 'Menu'), sp('予約する', 'Book a table')
    x = x.replace('<html ', '<html data-fb="1" ', 1)
    x = _sub(r'(?<=<body data-page="index">)', f'\n<a class="skip" href="#top">{T("本文へ移動", "Skip to content")}</a>', x)
    x = x.replace('<main id="top">', '<main id="top" tabindex="-1">', 1)
    x = _sub(r'(?<=<a class="menu-link" href="menu/">)' + re.escape(menu) + '</a>', f'{menu}</a>\n      <a href="#stores">{hours}</a>', x)
    # ファーストビュー：8名以上の連絡先（店舗の電話番号）へ
    m = re.search(r'<div class="sub">(<span lang="\w+">.*?</span>)</div>', x); x = x.replace(m.group(0), f'<div class="sub"><a href="#stores">{m.group(1)}</a></div>', 1)
    # 材料のご注意のすぐ下に、質問の窓口
    m = re.search(r'<div class="points">.*?</div>\n    </div>', x, re.S); assert m
    x = x.replace(m.group(0), m.group(0)[:-len('</div>\n    </div>')] + f'<a class="pt-go" href="media/#contact">{sp("お問い合わせ", "Contact")}</a></div>\n    </div>', 1)
    # スライド：写真を押すと、店舗の情報・その店のメニューへ。前後・停止のボタンは warm-c.js（data-ctl の時だけ）
    n = [0]
    def slide(m):
        i = n[0]; n[0] += 1; sid, _, tab, ja, en = SHOPS[i // 3]; name = T(ja, en); f = m.group(0).replace('loading="eager"', 'loading="lazy"')
        if i % 3 == 0:
            return re.sub(r'(<img [^>]*>)<figcaption>(.*?)</figcaption>', lambda k: f'<a href="#{sid}">{k.group(1)}<figcaption>{k.group(2)}</figcaption></a>', f).replace(f'alt="{name}"', f'alt="{T(name + "の店内。店舗情報へ", name + " interior. Go to location details")}"').replace('<figcaption>', '<figcaption aria-hidden="true">')
        return re.sub(r'(<img [^>]*>)', lambda k: f'<a href="menu/#{tab}">{k.group(1)}</a>', f).replace(f'alt="{T("料理の写真", "One of our dishes")}"', f'alt="{T(name + "の料理。メニューへ", "A dish from " + name + ". Go to the menu")}"')
    x = re.sub(r'<figure class="car-s.*?</figure>', slide, x, flags=re.S); assert n[0] == len(SLIDES)
    x = x.replace('class="about-ph r3 wc-car strip"', 'class="about-ph r3 wc-car strip" data-ctl', 1)
    # 店舗：店舗別の予約・メニューを各店の行に。共通の予約ボタンは、同じ場所に4つ並ばないように外す（ヘッダーと固定ボタンは共通のまま）
    n = [0]
    def card(m):
        sid, slug, tab, ja, en = SHOPS[n[0]]; n[0] += 1; vh = f'<span class="vh">{T("（" + ja + "）", " – " + en)}</span>'; c = m.group(0)
        c = c.replace('<article class="card on">', f'<article class="card on" id="{sid}">', 1)
        tel, mp = re.search(r'<div class="acts">(<a href="tel:.*?</a>)(<a .*?</a>)</div>', c, re.S).groups()
        return re.sub(r'<div class="acts">.*?</div>', lambda _: f'<div class="acts"><a class="r" href="{TC.format(lang=lang, slug=slug)}">{book}{vh}</a>{tel}<a href="menu/#{tab}">{menu}{vh}</a>{mp.replace("</a>", vh + "</a>")}</div>', c, count=1, flags=re.S)
    x = re.sub(r'<article class="card on">.*?</article>', card, x, flags=re.S); assert n[0] == 3
    # 原宿店の郵便番号（2026-12-22 yuga「〒150-0001」）。日本語は3店舗とも郵便番号で改行してそろえる
    if lang == 'en':
        x = _sub(r'(?<=Champs-Élysées Harajuku, )4-28-14 Jingumae, Shibuya-ku, Tokyo(?=</span></div>)', '<span class="nb">4-28-14</span> Jingumae, Shibuya-ku, Tokyo 150-0001', x)
    else:
        x = _sub(r'(?<=<div class="addr"><span lang="ja">)(?=東京都渋谷区神宮前)', '〒150-0001 ', x)
        x, c = re.subn(r'(?<=<div class="addr"><span lang="ja">)(〒[0-9]{3}-[0-9]{4}) ', r'<span class="st-zip">\1</span> ', x); assert c == 3
    title = re.search(r'href="news/harajuku-all-day-dining/">.*?(<span class="nw-t".*?</span>)</a>', x, re.S).group(1).replace(' class="nw-t"', '')
    i = x.index('<div class="closed">'); j = x.index('</div>', i)
    x = x[:j] + f'<a class="st-note" data-until="2027-01-01" href="news/harajuku-all-day-dining/">{title}</a>' + x[j:]
    x = _sub(r'\s*<p class="stores-rsv">.*?</p>', '', x)
    x = _sub(r"url\('" + re.escape(WP) + r"2021/08/DK1-[^']+'\)", f"url('{up}assets/img/stores/roppongi.webp')", x)
    x = _sub(r"url\('" + re.escape(WP) + r"2025/10/S__104693771[^']*'\)\"(?: data-hq=\"[^\"]*\")?", f"url('{up}assets/img/stores/ueno.webp')\"", x)
    # 2026-12-22（yuga「ケータリングのメールアドレスいらない」）：相談は「ご相談」のボタン（フォーム）だけにする
    x = _sub(r'\s*<p class="mail">61@glutenfree\.co\.jp</p>', '', x)
    goods = T('、', ', ').join('<span class="nb">' + k + '</span>' for k in names)
    x = _sub(r'(?<=</a>)<div class="shop-act">', f'<p class="shop-names">{goods}</p><div class="shop-act">', x)
    x = _sub(r'(?<=</a>)</div></div></section>\n</main>', f'<a class="cons-more" href="consulting/">{sp("サービス内容を見る", "See our services")}</a></div></div></section>\n</main>', x)
    k = [0]
    def ig(m): k[0] += 1; return T(f'aria-label="Instagramの投稿 {k[0]}"', f'aria-label="Instagram post {k[0]}"')
    a = x.index('<div class="ig">'); b = x.index('</section>', a); x = x[:a] + re.sub(r'aria-label="Instagram"', ig, x[a:b]) + x[b:]
    # フッター：来店する人が探すものを足す（言葉はスマホのメニューと同じ）
    a = x.index('<nav class="ft-nav"'); f = x[a:]
    f = f.replace(f'<a href="products/">', f'<a href="#stores">{hours}</a><a href="products/">', 1)
    f = f.replace('<a href="about/">', f'<a href="#catering">{sp("ケータリング・お弁当", "Catering &amp; Bento")}</a><a href="news/">{sp("お知らせ", "News")}</a><a href="about/">', 1)
    f = f.replace('aria-label="サイト内リンク / Site links"', f'aria-label="{T("サイト内リンク", "Site links")}"', 1)
    x = x[:a] + f
    return x.replace('aria-label="受賞・認証"', f'aria-label="{T("受賞・認証", "Awards and certification")}"', 1)

def pages(lang):
    """今のトップ（index.html）から、案（new）と改善版（demo）の中身を作る。公開用にまとめる前のもの"""
    import phrase
    d, up = (C, '../') if lang == 'ja' else (C / 'en', '../../')
    src = (d / 'index.html').read_text(encoding='utf-8')
    new = apply(src, lang, up)
    names = re.findall(r'<li><a href="products/#\w+">.*?<span lang="\w+">(.*?)</span></a></li>', re.search(r'<ul class="shop-list">.*?</ul>', src, re.S).group(0))
    assert len(names) == 4
    demo = improve(phrase.strip(new) if lang == 'ja' else new, lang, up, [phrase.strip(k) for k in names])
    return new, phrase.add(demo) if lang == 'ja' else demo

def main():
    for lang, d in (('ja', C), ('en', C / 'en')):
        for file, x in zip(('new.html', 'demo.html'), pages(lang)):
            x, c = re.subn(r'(<a href=")(en/|\.\./)("[^>]*hreflang=)', lambda m: m.group(1) + m.group(2) + file + m.group(3), x)
            assert c >= 1, 'lang link'
            (d / file).write_text(x, encoding='utf-8')
    # 公開用（まとめた CSS・JS、小さい画像）にするのは改善版だけ。new.html と index.html は開発用のまま
    import build_public
    build_public.build([(C / 'demo.html', '../'), (C / 'en' / 'demo.html', '../../')])
