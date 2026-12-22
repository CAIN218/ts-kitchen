"""確認用のデモ（demo/、英語 demo/en/）を作る。2026-12-22 yuga「下層ページ・共通UIの総合改善」。計画は docs/SUBPAGES_PLAN.md。
- できあがった warm-c/ を材料にして、共通のヘッダー・フッター（B案）と、ページごとの直しを当てる。warm-c/（お店に見せているページ）は書き換えない
- 新しい見た目と動きは assets/demo/ だけに書く（assets/warm-c.css などの共通のファイルは、お店に見せているページにも効くので触らない）
- 最後に、トップと同じやり方（tools/build_public.py）で CSS・JS・フォントをまとめる → assets/pub-demo/
warm-c/ を作り直した後に、これだけを1回動かす： python tools/build_demo.py（warm-c/ には何も書かない）"""
import json, os, re, shutil, subprocess, sys
from pathlib import Path
import build_public as bp, menu_layout as ml, phrase, top_new

R = Path(__file__).resolve().parent.parent
C, D, P = R / "warm-c", R / "demo", R / "assets" / "pub-demo"
PAGES = ["menu", "products", "about", "consulting", "media", "news", "news/harajuku-all-day-dining", "news/harajuku-desserts", "privacy"]
must = lambda ok, what: bp.must(ok, f"build_demo: {what}")

def sub(pat, rep, x, n=1):
    x, c = re.subn(pat, rep if callable(rep) else lambda m: rep, x, flags=re.S)
    must(c == n, f"{pat[:70]} が {c} か所（{n} のはず）"); return x

# ---------- 共通のヘッダー・フッター ----------
STORES = [("harajuku", "原宿店", "Harajuku", "glutenfree-harajuku"), ("roppongi", "六本木店", "Roppongi", "glutenfree"), ("ueno", "上野広小路店", "Ueno-Hirokoji", "glutenfree-uenohirokoji")]
FT = [[("menu/", "メニュー", "Menu"), ("products/", "商品", "Products"), ("#catering", "ケータリング・お弁当", "Catering &amp; Bento"), ("news/", "お知らせ", "News")],
      [("about/", "会社概要", "About us"), ("consulting/", "コンサルティング", "Consulting"), ("products/#wholesale", "卸売・お取り扱い", "Wholesale"), ("media/", "お問い合わせ", "Contact")]]

def common(x, lang, page, up):
    """up = サイトのトップまでの戻り方（トップは ""）"""
    i = int(lang == "en"); T = lambda j, e: (j, e)[i]
    if 'data-fb="1"' not in x: x = x.replace("<html ", '<html data-fb="1" ', 1)
    x = x.replace("<html ", '<html data-demo="1" ', 1)
    # ヘッダー：トップの完成候補と同じ並び（店舗・営業時間を足し、SNS はメニューとフッターだけに）
    if page:
        x = sub(r'(<nav class="nav">\s*<a class="menu-link[^>]*>.*?</a>)', lambda m: f'{m.group(1)}\n      <a href="{up}#stores"><span lang="{lang}">{T("店舗・営業時間", "Locations &amp; Hours")}</span></a>', x)
        x = sub(r'(<body class="sub" data-page="[^"]*">)', lambda m: f'{m.group(1)}\n<a class="skip" href="#top">{T("本文へ移動", "Skip to content")}</a>', x)
        x = sub(r'<main id="top"', '<main id="top" tabindex="-1"', x)
    a, z = x.index('<div class="tools">'), x.index('<div class="lg-sw">')
    sns = re.findall(r'<a class="sns[^"]*" href="([^"]+)" aria-label="([^"]+)"[^>]*>(<svg.*?</svg>)</a>', x[a:z], re.S); must(len(sns) == 2, "SNS")
    x = x[:a] + '<div class="tools">\n      ' + x[z:]
    x = x.replace('<nav class="nav">', f'<nav class="nav" aria-label="{T("サイト内", "Main")}">', 1)
    # フッター B案：店名を残し、住所・電話は店舗情報（トップの #store-…）へ
    here = page + "/" if page else ""
    def a_(to, ja, en, cls=""):
        cur = ' aria-current="page"' if to == here and page else ""
        return f'<a{cls} href="{(up + to) or "./"}"{cur}>{T(ja, en)}</a>'
    ul = lambda xs: "<ul>" + "".join(f"<li>{a_(*k)}</li>" for k in xs) + "</ul>"
    copy = re.search(r'<div class="copy">(.*?)</div>', x[x.index("<footer>"):], re.S).group(1)
    logo = re.search(r'<img class="ft-logo" src="([^"]+)"', x).group(1)
    ft = (f'<footer class="fx"><div class="fx-in"><div class="fx-top"><a class="fx-logo" href="{up or "./"}"><img src="{logo}" alt="" width="52" height="52">Gluten Free T&#39;s Kitchen</a>'
          '<div class="fx-sns">' + "".join(f'<a href="{h}" aria-label="{n}" target="_blank" rel="noopener">{s}</a>' for h, n, s in sns) + "</div></div>"
          f'<div class="fx-st">{a_("#stores", "店舗・営業時間", "Locations &amp; Hours", " class=fx-h")}' + ul([(f"#store-{k}", ja, en) for k, ja, en, _ in STORES]) + "</div>"
          f'<nav class="fx-ln" aria-label="{T("サイト内リンク", "Site links")}">{ul(FT[0])}{ul(FT[1])}</nav>'
          f'<div class="fx-bt"><p>{copy}</p>{a_("privacy/", "プライバシーポリシー", "Privacy Policy")}</div></div></footer>').replace(" class=fx-h", ' class="fx-h"')
    return sub(r"<footer>.*?</footer>", ft, x)

# ---------- メニュー ----------
CAT = {"dish": ("お料理", "Dishes"), "dessert": ("デザート", "Desserts"), "drink": ("ドリンク", "Drinks"), "morning": ("モーニング", "Breakfast")}
# (画像の名前 ja, en, 切り出しの表 ja, en)。元の画像（本番のメディア https://glutenfree.co.jp/wp-content/uploads/ …）：
#   harajuku-dish-ja 2026/04/2.png、harajuku-dish-en 2026/04/2-1536x1086.jpg（日英で中身が違う。お店に確認中。STORE_CHECKLIST の 11）、harajuku-dessert 2026/04/sdk.png、
#   harajuku-drink 2026/04/Black-White-Natural-Rustic-Coffee-Shop-Drinks-and-Desserts-Cafe-Menu.jpg、roppongi-dish・dessert src/images/menu-roppongi-1・2.jpg、
#   roppongi-drink 2024/07/240314_GFC_drink-scaled.jpg、ueno-dish 2026/08/1.png、ueno-dessert 2024/12/4b6c78a547aebb8004987e864114fa1b.jpg、
#   ueno-drink 2024/03/240321_A4_drink_lunch_dinner_ol-scaled.jpg、ueno-morning 2024/03/240313_A2_morning_poster_ol-scaled.jpg
MENU = {"harajuku": [("dish", "harajuku-dish-ja", "harajuku-dish-en", ml.HARAJUKU_JA, ml.HARAJUKU_EN), ("dessert", "harajuku-dessert", 0, ml.HARAJUKU_DESSERT, 0), ("drink", "harajuku-drink", 0, ml.HARAJUKU_DRINK, 0)],
        "roppongi": [("dish", "roppongi-dish", 0, ml.ROPPONGI_1, 0), ("dessert", "roppongi-dessert", 0, ml.ROPPONGI_2, 0), ("drink", "roppongi-drink", 0, ml.ROPPONGI_DRINK, 0)],
        "ueno": [("dish", "ueno-dish", 0, ml.UENO_1, 0), ("dessert", "ueno-dessert", 0, ml.UENO_DESSERT, 0), ("drink", "ueno-drink", 0, ml.UENO_DRINK, 0), ("morning", "ueno-morning", 0, ml.UENO_MORNING, 0)]}
BG = {"harajuku-dish-ja": "#000", "harajuku-dish-en": "#000", "harajuku-dessert": "#000", "harajuku-drink": "#000", "roppongi-dish": "#130a0d", "roppongi-dessert": "#130a0d", "ueno-dish": "#090102",
      "ueno-dessert": "#130a0d", "roppongi-drink": "#fff", "ueno-drink": "#fff", "ueno-morning": "#fff"}
TAN = {"roppongi-dish": "#6d654e", "ueno-dish": "#6a614f"}

def flow(name, rows, size):
    """切り出しの表 → HTML。1つの切り出し（.t）は、同じ画像を背景に置いて位置をずらしたもの"""
    W, H, cut, band = size["w"], size["h"], size["cut"], size["band"]
    # 同じ料理が2回出たり、となりの料理の印・値段が入ったりしないように、切り出し同士の重なりを止める（端の数ピクセルは余白）
    bs = []; walk = lambda i: bs.append(i[1:]) if i[0] == "b" else [walk(j) for j in i[2]]
    for r in rows: [walk(i) for i in r[2]]
    for k, (x, y, w, h) in enumerate(bs):
        for x2, y2, w2, h2 in bs[:k]:
            ox, oy = min(x + w, x2 + w2) - max(x, x2), min(y + h, y2 + h2) - max(y, y2)
            must(ox <= 0 or oy <= 0 or min(ox, oy) <= 9, f"{name} の切り出しが重なっている {(x, y, w, h)} {(x2, y2, w2, h2)}")
    n = lambda v: f"{v:.3f}".rstrip("0").rstrip(".")
    def t(box, total):
        _, x, y, w, h = box; right = cut and x >= cut; must(not cut or right or x + w <= cut, f"{name} {box} が左右の境目をまたぐ"); must(x + w <= W and y + h <= H, f"{name} {box} が画像の外")
        top = right and y + h <= band; h0 = band if top else H   # 右ページの上の帯は、小さな画像（-n）から
        x0, w0 = (x - cut, W - cut) if right else (x, cut or W)
        px = x0 / (w0 - w) * 100 if w0 > w else 0; py = y / (h0 - h) * 100 if h0 > h else 0
        return (f'<i class="t{" n" if top else " r" if right else ""}" data-b="{x},{y},{w},{h}" style="width:{n(w / total * 100)}%;aspect-ratio:{w}/{h};background-size:{n(w0 / w * 100)}% auto;background-position:{n(px)}% {n(py)}%"></i>')
    def item(it, total):
        return t(it, total) if it[0] == "b" else f'<span class="st" style="width:{n(it[1] / total * 100)}%">' + "".join(t(j, it[1]) for j in it[2]) + "</span>"
    out = ""
    for r in rows:
        if r[0] == "c":
            u = r[3] or max(i[3] for i in r[2]) + 6
            out += f'<span class="g g{r[1]}">' + "".join(f'<span class="c">{t(i, u)}</span>' for i in r[2]) + "</span>"
        else:
            _, u, items, bg, al, pad = r; bg = {"tan": TAN.get(name), "yellow": "#f9e66e"}.get(bg, bg); st = (f"background:{bg};" if bg else "") + (f"justify-content:{ {'left': 'flex-start'}.get(al, al)};" if al != "center" else "")
            out += f'<span class="w{f" p{pad}" if pad else ""}{" on" if bg else ""}"' + (f' style="{st}"' if st else "") + ">" + "".join(item(i, u) for i in items) + "</span>"
    return out

def menu_page(x, lang, up):
    i = int(lang == "en"); T = lambda j, e: (j, e)[i]; img = up + "../assets/img/menu/" if lang == "ja" else up + "../../assets/img/menu/"
    man = json.loads((R / "assets/img/menu/menu.json").read_text(encoding="utf-8"))
    note = re.search(r'<div class="notice">(.*?)</div>', x, re.S).group(1); cap = re.search(r"<figcaption>(.*?)</figcaption>", x, re.S).group(1)
    read = re.search(r"<b>(.*?)</b>", note, re.S).group(1); names = re.findall(r'<button type="button" data-store="\w+"[^>]*>(.*?)</button>', x, re.S); must(len(names) == 3, "店舗のタブ")
    tabs = "".join(f'<a role="tab" id="tab-{k}" href="#{k}" aria-controls="{k}" aria-selected="{str(n == 0).lower()}">{names[n]}</a>' for n, (k, *_) in enumerate(STORES))
    body = ""; css = ""
    for n, (k, ja, en, slug) in enumerate(STORES):
        store = T(ja, en); cats, ps = "", ""
        for m, (c, f_ja, f_en, r_ja, r_en) in enumerate(MENU[k]):
            f, rows = (f_en, r_en) if i and f_en else (f_ja, r_ja); s = man[f]; cat = CAT[c][i]; two = s["cut"]; ver = "?v=" + bp.ver((R / f"assets/img/menu/{f}.webp").read_bytes())
            alt = T(f"{store}の{cat}のメニュー", f"{cat} menu, {store}"); url = f"{img}{f}.webp{ver}"
            cats += f'<a role="tab" id="tab-{k}-{c}" href="#{k}-{c}" aria-controls="{k}-{c}" aria-selected="{str(m == 0).lower()}">{cat}</a>'
            css += f"#{k}-{c} .t{{background-image:url({img}{f}{'-l' if two else ''}.webp{ver})}}" + (f"#{k}-{c} .t.r{{background-image:url({img}{f}-r.webp{ver})}}" if two else "") + (f"#{k}-{c} .t.n{{background-image:url({img}{f}-n.webp{ver})}}" if s["band"] else "")
            half = "".join(f'<img src="{img}{f}-{e}.webp{ver}" width="{w}" height="{s["h"]}" alt="" loading="lazy" decoding="async">' for e, w in (("l", two), ("r", s["w"] - two))) if two else ""
            ps += (f'<div class="mn-p" id="{k}-{c}" role="tabpanel" aria-labelledby="tab-{k}-{c}" data-img="{url}" data-w="{s["w"]}" data-h="{s["h"]}">'
                   f'<a class="mn-open{" two" if two else ""}{" tall" if s["h"] > s["w"] else ""}" href="{url}" aria-label="{alt}{T("を拡大する", " – enlarge")}">'
                   f'<span class="mn-flow{" light" if BG[f] == "#fff" else ""}" style="--bg:{BG[f]}">{flow(f, rows, s)}</span>'
                   + (f'<span class="mn-half" style="--bg:{BG[f]}">{half}</span>' if two else "")
                   + f'<img class="mn-full" src="{url}" width="{s["w"]}" height="{s["h"]}" alt="" loading="lazy" decoding="async"></a>'
                   f'<p class="mn-cap">{cap}</p></div>')
        body += (f'<div class="mn-store" id="{k}" role="tabpanel" aria-labelledby="tab-{k}" data-name="{store}"><h2 class="mn-h">{names[n]}</h2>'
                 f'<div class="mn-cats" role="tablist" aria-label="{T("メニューの種類", "Menu type")}">{cats}</div>'
                 f'<p class="mn-read"><a href="#notice">{read}</a></p>{ps}'
                 f'<p class="menu-actions"><a class="btn mn-rsv" href="{top_new.TC.format(lang=lang, slug=slug)}">{T(f"{store}を予約する", f"Book a table – {store}")}</a></p></div>')
    new = (f'<section class="blk mn"><div class="wrap"><div class="mn-stores" role="tablist" aria-label="{T("店舗", "Restaurants")}">{tabs}</div>{body}'
           f'<div class="mn-note" id="notice" tabindex="-1">{note.replace("<b>", "<h2>").replace("</b>", "</h2>")}</div></div></section>\n</main>')
    x = sub(r'<section class="blk menu-sec">.*?</main>', new, x)
    x = sub(r'<div class="lightbox" id="lightbox" hidden>.*?</div>\s*<script>\s*\(function\(\)\{\s*var U=.*?</script>', "", x)
    # 最初に見える原宿店の料理だけ、先に読み始める（スマホは左半分、PCは全体）
    first = MENU["harajuku"][0]; f = first[2] if i else first[1]; v = "?v=" + bp.ver((R / f"assets/img/menu/{f}.webp").read_bytes())
    pre = ('<script>/^#(harajuku-(?!dish)|roppongi|ueno)/.test(location.hash)||document.write(\'<link rel="preload" as="image" fetchpriority="high" href="' + img + f
           + '\'+(matchMedia("(max-width:767px)").matches?"-l":matchMedia("(min-width:1101px)").matches?"":"-l")+\'.webp' + v + '">\')</script>')
    # 最初に見せない店舗・種類は、動きの script が届くまで隠しておく（画像を全部読みに行かないように）
    wait = "<script>/^#(harajuku-(?!dish)|roppongi|ueno)/.test(location.hash)&&document.documentElement.classList.add('mn-wait')</script>"
    return x.replace("</head>", f"<style>{css}</style>{wait}{pre}</head>", 1)

# ---------- そのほかのページ ----------
def news_page(x, lang):
    x = sub(r'<section class="awards-band".*?</section>\n?', "", x)
    # チラシ：最初に出る画像なので先に読む。画面の細かさに合わせて小さい版も選べるように（tools/demo_images.js）
    def flyer(m):
        up, name, w = m.group(2), m.group(3), m.group(5)
        small = P / "img" / f"{name}-800.webp"; must(small.exists(), f"{small} がない（node tools/demo_images.js）")
        return (f'<img class="nw-img" fetchpriority="high" src="{up}assets/img/news/{name}.webp" srcset="{up}assets/pub-demo/img/{name}-800.webp 800w, {up}assets/img/news/{name}.webp {w}w"'
                f' sizes="(max-width:767px) calc(100vw - 40px), 520px"{m.group(4)}width="{w}"')
    x = re.sub(r'<img (class="nw-img") src="([./]*)assets/img/news/([\w-]+)\.webp"([^>]*?)width="(\d+)"', flyer, x)
    # 原宿店のお知らせからは、原宿店の予約ページへ
    return sub(r'(<a class="nw-btn" href=")https://www\.tablecheck\.com/[^"]+(")', lambda m: m.group(1) + top_new.TC.format(lang=lang, slug="glutenfree-harajuku") + m.group(2), x)

def privacy_page(x, lang):
    a = x.index('<div class="pv-in">'); k = [0]; toc = []
    def h(m): k[0] += 1; toc.append(re.sub(r"</?span[^>]*>", "", m.group(1))); return f'<h2 id="s{k[0]}">{m.group(1)}</h2>'
    x = x[:a] + re.sub(r"<h2>(.*?)</h2>", h, x[a:], flags=re.S); must(k[0] == 10, "規約の章の数")
    nav = (f'<details class="pv-toc"><summary>{("目次", "Contents")[lang == "en"]}</summary><nav aria-label="{("目次", "Contents")[lang == "en"]}"><ul>'
           + "".join(f'<li><a href="#s{n}">{t}</a></li>' for n, t in enumerate(toc, 1)) + "</ul></nav></details>")
    return x.replace('<div class="pv-in">', nav + '<div class="pv-in">', 1)

def media_page(x, lang, up):
    T = lambda j, e: (j, e)[lang == "en"]; tc = re.search(r'href="(https://www\.tablecheck\.com/[^"]+)"', x).group(1)
    x = sub(r'(<div class="page-hero"><div class="wrap">.*?</p>)', lambda m: f'{m.group(1)}\n  <p class="ct-links"><a href="{tc}">{T("予約する", "Book a table")}</a><a href="{up}#stores">{T("店舗・営業時間", "Locations &amp; Hours")}</a></p>', x)
    return sub(r'(<form class="cf7 wc3"[^>]*>)', lambda m: f'{m.group(1)}\n    <p class="f-note ct-req">{T("* は必須項目です。", "* Required")}</p>', x)

def products_page(x, lang, up):
    T = lambda j, e: (j, e)[lang == "en"]
    x = sub(r'<a class="pd-ws-btn pd-sp" href="[^"]*">.*?</a>', "", x)
    return sub(r'(<p class="pd-jump">)', lambda m: f'{m.group(1)}<a class="pd-go" href="{up}#stores">{T("店舗・営業時間", "Locations &amp; Hours")}</a>', x)

def about_page(x, lang, up):
    # 企業理念と「食の多様化を広げる。」と実績の数字を1つの章に（文章はそのまま、置く場所だけ）
    cv = re.search(r'<section class="blk"><div class="wrap cv">\s*(<div class="cv-box">.*?</div>)\s*</div></section>\s*', x, re.S); num = re.search(r'<section class="numbers"><div class="wrap (nums nums2)">(.*?)\n</div></section>\s*', x, re.S); must(cv and num, "会社概要の章")
    x = x.replace(cv.group(0), "", 1).replace(num.group(0), "", 1)
    x = sub(r'<section class="blk philosophy"><div class="wrap">(.*?)</div>\s*</div></section>', lambda m: f'<section class="blk philosophy"><div class="wrap ph2"><div class="ph-a">{m.group(1)}</div></div><div class="ph-b">{cv.group(1)}<div class="ab-nums">{num.group(2)}\n</div></div></div></section>', x)
    m = re.search(r"<li>((?:企業コンサルティング|[^<]*[Cc]onsulting[^<]*))</li>", x); must(m, "事業内容のコンサルティング")
    return x.replace(m.group(0), f'<li><a href="{up}consulting/">{m.group(1)}</a></li>', 1)

# コンサルの文章の重複を減らす（2026-12-22 yuga 承認。理由は docs/CONSULTING_TEXT_PLAN.md）。(今の文章, 変更後)。None は消す。今の文章が変わっていたら止まる
CONS = {"ja": [
    ("初回30分は無料 ・ オンライン相談OK", "オンライン相談OK"),
    ("グルテンフリーは「特別な配慮」ではなく、売上・集客・ブランドに直結するビジネス戦略です。正しい知識を持ち、正しく取り組むことが、すべての出発点になります。", "グルテンフリーは「特別な配慮」ではなく、売上・集客・ブランドに直結するビジネス戦略です。"),
    ("大使館・省庁・大手企業が選ぶ専門家に、貴社も相談できます。", None),
    ("国際的なグルテンフリー認証の取得経験と、実際の店舗運営で培った専門知識を活かし、企業の認証取得をサポートします。", None),
    ("700以上のオリジナルレシピと商品開発（天ぷら粉・ホットソース等）の実証データ", "オリジナルレシピや商品開発（天ぷら粉・ホットソース等）を通じて蓄積した実証データ"),
    ("アジア初のGIG認証レストランを創業し、東京都内でグルテンフリー専門店3店舗を運営。2025年レシピ本出版、10年以上にわたる研究開発と店舗経営の実績を活かし、企業のグルテンフリー事業を支援しています。",
     "アジア初のGIG認証レストランを創業し、東京都内でグルテンフリー専門店を運営。10年以上にわたる研究開発と店舗経営の実績を活かし、企業のグルテンフリー事業を支援しています。"),
    ("2015年からの独自研究と700以上のレシピ開発を凝縮。グルテンフリーのプロが、おいしさと栄養を両立した米粉料理を体系的に解説。", "独自研究の成果を一冊に凝縮。グルテンフリーのプロが、おいしさと栄養を両立した米粉料理を体系的に解説。"),
    ("初回無料相談30分 ・ オンライン相談対応 ・ 返信は通常2営業日以内", "オンライン相談対応 ・ 返信は通常2営業日以内"),
], "en": [
    ("First 30 minutes free · Online consultations available", "Online consultations available"),
    ('Gluten-free is not a "special accommodation." It is a business strategy that ties directly to sales, foot traffic and your brand. It starts with the right knowledge and doing it properly.', 'Gluten-free is not a "special accommodation." It is a business strategy that ties directly to sales, foot traffic and your brand.'),
    ("Talk to the expert that embassies, ministries and major companies turn to.", None),
    ("We help companies earn certification, drawing on our own experience of international gluten-free certification and the expertise we have built running restaurants.", None),
    ("Proven results from over 700 original recipes and product development (tempura mix, hot sauce and more)", "Real-world data gathered through developing original recipes and products (tempura mix, hot sauce and more)"),
    ("Founder of Asia's first GIG-certified restaurant, now running three gluten-free restaurants in Tokyo. With a recipe book published in 2025 and more than ten years of R&amp;D and restaurant management behind us, we help companies build their gluten-free business.",
     "Founder of Asia's first GIG-certified restaurant, now running gluten-free restaurants in Tokyo. With more than ten years of R&amp;D and restaurant management behind us, we help companies build their gluten-free business."),
    ("Distills independent research since 2015 and more than 700 recipes. A gluten-free professional explains, step by step, how to cook rice-flour dishes that balance flavor and nutrition.", "This book brings together the findings of Iino's independent research. A gluten-free professional explains, step by step, how to cook rice-flour dishes that balance flavor and nutrition."),
    ("Free 30-minute first consultation · Online consultations available · We usually reply within 2 business days", "Online consultations available · We usually reply within 2 business days"),
]}

def consulting_page(x, lang):
    x = x.replace("\r\n", "\n")
    for old, new in CONS[lang]:
        pat = r'<span lang="' + lang + r'">' + r"(?:<wbr data-p>)?".join(re.escape(c) for c in old) + "</span>"
        if new is None: pat = r"[ \t]*<(p|b)(?: class=\"body-lg\")?>" + pat + r"</\1>\s?"
        x = sub(pat, "" if new is None else phrase.add(f'<body><span lang="{lang}">{new}</span>')[6:] if lang == "ja" else f'<span lang="{lang}">{new}</span>', x)
    return x

# ---------- まとめる ----------
JS = {"top": bp.JS + ["assets/demo/site.js"], "sub": ["assets/speed.js", "src/script.js", "assets/renew.js", "assets/renew2.js", "assets/renew4.js", "assets/renew5.js", "assets/renew6.js", "assets/renew14.js", "assets/warm-c.js", "assets/news.js", "assets/demo/menu.js", "assets/demo/site.js"]}
STRONG = ":not(" + "#_" * 16 + ")"   # assets/demo/*.css の「~~」。今までの指定（:not(#_) を重ねたもの）より必ず優先させる

def fonts(kind, files, js):
    """このページの組で使う文字だけのフォント。ページ・CSS・JS が変わった時だけ調べ直す"""
    cf, css = P / f"chars-{kind}.json", P / f"fonts-{kind}.css"; old = json.loads(cf.read_text(encoding="utf-8")) if cf.exists() else {}
    mark = bp.ver(("".join(x for *_, x in files) + js).encode())
    have = css.exists() and all((P / u).exists() for u in re.findall(r"url\((fonts/[^)]+)\)", css.read_text(encoding="utf-8")))
    if have and (old.get("_page") == mark or os.environ.get("TK_FONTS") == "skip"): return False
    env = {**os.environ, "TK_DIR": "assets/pub-demo", "TK_SET": kind, "TK_PAGES": ";".join(f"{l}:{f.relative_to(R).as_posix()}" for f, l, *_ in files), "PYTHONUTF8": "1"}
    def run(*c):
        try: subprocess.run(c, cwd=R, check=True, env=env)
        except (OSError, subprocess.CalledProcessError) as e: raise SystemExit(f"build_demo: {c[:2]} が動かない（{e}）")
    run("node", "tools/page_assets.js", "--chars"); new = json.loads(cf.read_text(encoding="utf-8"))
    if kind == "sub":   # フォームの確認画面など、JS が出す言葉
        extra = "".join(re.findall(r"[　-ヿ一-鿿＀-￯]", "".join(re.findall(r"'((?:\\.|[^'\\\n])*)'", bp.strip_comments((R / "assets/warm-c.js").read_text(encoding="utf-8"))))))
        extra += "".join(re.findall(r"<option[^>]*>(.*?)</option>", "".join(x for *_, x in files), re.S))
        first = [x for f, l, _, x in files if l == "ja" and f.parent.name not in ("about", "consulting", "privacy")]   # 早く出したいページで使う文字を先のファイルに
        env["TK_FIRST"] = str(P / "_first.txt"); (P / "_first.txt").write_text(extra + "".join(re.sub(r"<(script|style)\b.*?</\1>|<[^>]+>", "", x, flags=re.S) for x in first), encoding="utf-8")
        for k in ("Zen Kaku Gothic New|400", "Zen Kaku Gothic New|500", "Zen Kaku Gothic New|700"): new["ja"][k] = "".join(sorted(set(new["ja"].get(k, "") + extra)))
    grew = not have or any(set(t) - set(old.get(l, {}).get(k, "")) for l in ("ja", "en") for k, t in new[l].items())
    if not grew: new = old
    cf.write_text(json.dumps({**new, "_page": mark}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    if grew: run(sys.executable, "tools/build_page_fonts.py")
    (P / "_first.txt").unlink(missing_ok=True)
    return grew

def sub_html(x, up, man, css_tag, js_tag):
    """下層ページの読み込みを、まとめた CSS・JS に置き換える"""
    x = sub(r'<link rel="stylesheet" href="[^"]*fonts\.css[^>]*>\s*<link rel="stylesheet" href="[^"]*src/style\.css[^>]*>\s*<script>.*?</script>\s*', css_tag, x)
    x = re.sub(r'<link rel="stylesheet" href="(?!(?:\.\./)+assets/pub-demo/)[^"]*\.css\?v=[^"]*">', "", x)
    x = sub(r'<script>(?:\(function\(\)\{var r=document\.documentElement,q=new URLSearchParams.*?|document\.documentElement\.setAttribute\("data-bg","b"\))</script>', "<script>document.documentElement.classList.add('js')</script>" + js_tag, x)
    x = re.sub(r'<script src="[^"]*assets/news\.js[^"]*"></script>\s*', "", x)
    x = sub(r'\n?<script src="[^"]*src/script\.js[^"]*"></script>.*?(?=</body>)', "\n", x)
    x = x.replace("<html ", '<html class="lang-stable" ' + " ".join(f'{k}="{v}"' for k, v in bp.ROOT.items()) + " ", 1)
    x = re.sub(r'<img (?=[^>]*award-)(?![^>]*loading=)', '<img loading="lazy" decoding="async" ', x)   # 受賞マークは下の方なので後から
    return images(x, up, man)

def images(x, up, man):
    pub = up + "assets/pub/"
    def img(m):
        tag = m.group(0); src = re.search(r'\bsrc="([^"]+)"', tag).group(1); o = man.get(src.replace(up, "", 1))
        if not o or "srcset=" in tag: return tag
        v = o["v"]
        if "/logo.png" in src: tag = tag.replace(f'src="{src}"', f'src="{pub}{v[0][1]}" srcset="{pub}{v[0][1]}, {pub}{v[1][1]} 2.4x"')
        elif len(v) == 1 and v[0][0] <= 540: tag = tag.replace(f'src="{src}"', f'src="{pub}{v[0][1]}"')
        return tag
    return re.sub(r"<img [^>]*>", img, x)

def main():
    shutil.rmtree(D, ignore_errors=True); P.mkdir(parents=True, exist_ok=True)
    man = json.loads((R / "assets/pub/img.json").read_text(encoding="utf-8"))
    groups = {"top": [], "sub": []}
    for lang in ("ja", "en"):
        base, out, root = (C, D, "../") if lang == "ja" else (C / "en", D / "en", "../../")
        for page in [""] + PAGES:
            depth = page.count("/") + 1 if page else 0; up = "../" * depth
            x = common((top_new.pages(lang)[1] if not page else (base / page / "index.html").read_text(encoding="utf-8")), lang, page, up)
            if page == "menu": x = menu_page(x, lang, up)
            elif page.startswith("news"): x = news_page(x, lang)
            elif page == "privacy": x = privacy_page(x, lang)
            elif page == "media": x = media_page(x, lang, up)
            elif page == "products": x = products_page(x, lang, up)
            elif page == "about": x = about_page(x, lang, up)
            elif page == "consulting": x = consulting_page(x, lang)
            f = out / page / "index.html"; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(x, encoding="utf-8")
            groups["top" if not page else "sub"].append((f, lang, root + up, x))
    rest = bp.strip_comments((R / "assets/fonts.css").read_text(encoding="utf-8")).replace("url(fonts/", "url(../fonts/").replace("\n", "").encode("utf-8")
    rest = re.sub(rb'(font-family:"Zen [^}]*?unicode-range:)((?:U\+[01]?[0-9A-F]{2}(?:-[01]?[0-9A-F]{2})?,)+)', rb"\1", rest); (P / "fonts-rest.css").write_bytes(rest)
    for kind, files in groups.items():
        js = "".join(f"/* {f} */\n{(R / f).read_text(encoding='utf-8').strip()}\n;" for f in JS[kind])
        js = js.replace('link[href*="assets/pub/top.css"]', 'link[href*="assets/pub-demo/"]').replace("/top\\.css.*$/", f"/{kind}\\.css.*$/").replace("@@REST@@", "fonts-rest.css?v=" + bp.ver(rest))
        head = files[0][3][:files[0][3].index("</head>")]; css_files = [re.sub(r"^(\.\./)+", "", u) for u in re.findall(r'<link rel="stylesheet" href="([^"?]+\.css)', head)]
        css_files = [f for f in css_files if f != "assets/fonts.css"]
        css_files += [f for f in (["assets/speed.css"] if kind == "top" else ["assets/products.css", "assets/news.css"]) if f not in css_files] + ["assets/demo/site.css"] + (["assets/demo/menu.css", "assets/demo/pages.css"] if kind == "sub" else [])
        conv = (lambda x, up, c, j: bp.html_for(x, up, man, "<!--css-->", j).replace("<!--css-->", c)) if kind == "top" else (lambda x, up, c, j: sub_html(x, up, man, c, j))
        w = bp.Words([x for *_, x in files] + [conv(x, up, "", "") for _, _, up, x in files], js); w.cls.add('mn-wait')   # <head> の script が付ける印
        for k, f in enumerate(css_files):   # assets/demo/ のCSSは「~~」を置き換えた写しを、同じ場所に一時的に置いて読む
            if f.startswith("assets/demo/"):
                css_files[k] = "assets/demo/_" + Path(f).name; (R / css_files[k]).write_text((R / f).read_text(encoding="utf-8").replace("~~", STRONG), encoding="utf-8")
        try: css, stat = bp.css_for(css_files, w)
        finally:
            for t in css_files:
                if t.startswith("assets/demo/_"): (R / t).unlink(missing_ok=True)   # 自分が置いた写しだけ消す
        js = js.encode("utf-8"); (P / f"{kind}.js").write_bytes(js); fc = P / f"fonts-{kind}.css"
        def emit():
            mine = bp.strip_comments(fc.read_text(encoding="utf-8")).replace("\n", "") if fc.exists() else ""; c = (mine + css).encode("utf-8"); (P / f"{kind}.css").write_bytes(c)
            for f, _, up, x in files:
                f.write_text(conv(x, up, f'<link rel="stylesheet" href="{up}assets/pub-demo/{kind}.css?v={bp.ver(c)}">', f'<script src="{up}assets/pub-demo/{kind}.js?v={bp.ver(js)}" defer onerror="{bp.FAIL}"></script>'), encoding="utf-8")
        emit()   # できあがったページを実際に開いて文字を調べるので、先に一度書き出す
        if fonts(kind, files, css + js.decode("utf-8")): emit()
        print("demo", kind, len(files), "ページ css", len(css) // 1024, "KB", stat, "js", len(js) // 1024, "KB")

if __name__ == "__main__": main()
