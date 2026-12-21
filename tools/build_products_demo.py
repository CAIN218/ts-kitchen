#!/usr/bin/env python3
"""商品ページのデモ（warm-c/products/・warm-c/en/products/）を作り、warm-c の各ページに入口とナビを足す（2回目：2026-11-25 作り直し）。
- warm-c/media/ をひな形にし、<main> だけを差し替える。何度実行しても同じ結果になる
- 画像は tools/build_products_images.py が assets/img/products/ に書き出したもの
- 仮の文・数字には <span class="draft" data-draft>仮</span>（英語は Draft）。公開前に data-draft で一括検索して消す
- FV は2案：?fv=a（既定・紺の舞台）／?fv=b（2商品分割）。選んだものは localStorage（wc-pdfv）に残し、html[data-pdfv] で切り替える
- 店舗の住所・電話はフッター（既存）から読み取って使う（書き写さない）"""
import re, json, pathlib, shutil
import html as _html
import phrase, news
R = pathlib.Path(__file__).resolve().parent.parent
C = R / "warm-c"
V = "20261222a"

# 商品の文章（日本語はお店から届いたもの。書き換えない）
CONTENT = json.loads((R / "tools" / "products_content.json").read_text(encoding="utf-8"))

NAV = {"ja": ("商品", "会社概要", "卸売・お取り扱い"), "en": ("Products", "About us", "Wholesale")}

# 商品の写真（ファイル, 幅, 高さ）。ホットソースと天ぷら粉はトップと同じ写真（天ぷら粉は同じ写真の大きいもの）。唐揚げ粉・たこ焼き粉はパッケージの画像（日英とも同じ。2026-12-21 yuga）
PHOTO = {"hotsauce": ("src/images/hotsauce.png", 276, 328), "tempura": ("assets/img/products/tempura-bag.webp", 481, 810),
         "karaage": ("assets/img/products/karaage-pack.jpg", 800, 1000), "takoyaki": ("assets/img/products/takoyaki-pack-front.jpg", 800, 1000)}


def mix_names(lang):
    i = int(lang == "en")
    return [(k, n[i]) for k, n in (("tempura", ("天ぷら粉", "Tempura batter mix")), ("karaage", ("唐揚げ粉", "Karaage mix")), ("takoyaki", ("たこ焼き粉", "Takoyaki mix")))]

def main_html(lang, up):
    t = (lambda a, b: a if lang == "ja" else b)
    esc = lambda s: _html.escape(s, quote=True)
    ps = lambda c: "".join(f'<p class="pd-tx">{esc(p)}</p>' for p in c["p"])
    # スマホの特徴は2列。半分に入らない長さのものは pd-w で1行使う
    wide = lambda x: ' class="pd-w"' if len(x) > t(10, 16) else ""
    ul = lambda cls, xs: f'<ul class="{cls}">' + "".join(f"<li{wide(x)}>{esc(x)}</li>" for x in xs) + "</ul>"
    def slot(k, n):
        f, w, h = PHOTO[k]
        size = f' width="{w}" height="{h}"' if w else ""
        return f'<div class="pd-slot" data-slot="{k}"><img src="{up}{f}" alt="{n}{t("のパッケージ", " package")}"{size} loading="lazy" decoding="async"></div>'
    mix, hot = CONTENT["mix"][lang], CONTENT["hotsauce"][lang]
    lis = "".join(f'<li class="pd-item">{slot(k, n)}<h3 class="pd-name">{n}</h3></li>' for k, n in mix_names(lang))
    # スマホだけ：冒頭の4商品（画面の端まで。押すとその商品へ）と、画面の下に出しておく卸売のボタン（出し入れは warm-c.js の .fab）
    form = "../media/?type=wholesale#contact"
    line = "".join(f'<li><a href="#{"hotsauce" if k == "hotsauce" else "mix"}"><span class="pd-ph is-{k}"><img src="{up}{PHOTO[k][0]}" alt="" width="{PHOTO[k][1]}" height="{PHOTO[k][2]}" decoding="async"></span><span class="pd-cap">{n}</span></a></li>'
                   for k, n in [*mix_names(lang), ("hotsauce", esc(hot["h"]))])
    return f'''<main id="top" class="pd">
<section class="pd-fv" aria-labelledby="pd-h1">
  <div class="pd-wrap pd-fv-tx">
    <h1 id="pd-h1" class="pd-h1">{t("お店で買える商品", "Available at Our Restaurants")}</h1>
    <p class="pd-lead">{t("T&#39;sオリジナルの商品です。販売は店頭のみです。", "Original T&#39;s products. Sold at our restaurants only.")}</p>
    <p class="pd-jump"><a class="pd-b2b" href="#wholesale">{t("卸売をご希望の事業者様へ", "For wholesale inquiries")}</a><a class="pd-ws-btn pd-sp" href="{form}">{t("卸売のお問い合わせ", "Wholesale inquiries")}</a></p>
  </div>
  <ul class="pd-line pd-sp">{line}</ul>
</section>
<section class="pd-mix" id="mix" aria-labelledby="pd-mix-h"><div class="pd-wrap">
  <div class="pd-mix-in">
    <h2 class="pd-h2" id="pd-mix-h">{esc(mix["h"])}</h2>
    <div>{ps(mix)}</div>
    {ul("pd-spec", mix["spec"])}
  </div>
  <ul class="pd-grid">{lis}</ul>
  <p class="pd-end">{esc(mix["end"])}</p>
</div></section>
<section class="pd-hot" id="hotsauce" aria-labelledby="pd-hot-h"><div class="pd-wrap pd-hot-in">
  {slot("hotsauce", esc(hot["h"]))}
  <div class="pd-hot-tx">
    <h2 class="pd-h2" id="pd-hot-h">{esc(hot["h"])}</h2>
    <p class="pd-sub">{esc(hot["sub"])}</p>
    {ul("pd-award", hot["award"])}
    {ps(hot)}
    {ul("pd-spec", hot["spec"])}
    <p class="pd-end">{esc(hot["end"])}</p>
  </div>
</div></section>
<section class="pd-ws" id="wholesale" aria-labelledby="pd-ws-h"><div class="pd-wrap">
  <div class="pd-ws-tx"><h2 class="pd-ws-h" id="pd-ws-h">{t("お取り扱いをご希望の事業者様へ", "For businesses interested in stocking T&#39;s products")}</h2>
  <p class="pd-ws-p">{t("T&#39;sの商品を取り扱いたい事業者様を募集しています。", "We are looking for businesses who would like to carry T&#39;s products.")}</p>
  <a class="pd-ws-btn" href="{form}">{t("卸売のお問い合わせ", "Wholesale inquiries")}</a></div>
  <div class="pd-ws-ph" aria-hidden="true">{"".join(f'<img src="{up}{PHOTO[k][0]}" alt="" loading="lazy" decoding="async">' for k in ("tempura", "karaage", "takoyaki", "hotsauce"))}</div>
</div></section>
</main>
<a class="fab pd-fab" href="{form}"><span lang="{lang}">{t("卸売のお問い合わせ", "Wholesale inquiries")}</span></a>'''

HEAD_JS = ('<script>document.documentElement.setAttribute("data-bg","b")</script>')

def shell(lang, page, main, title, desc, css):
    """お問い合わせのページをひな形に、<main>・題名・説明・CSS だけを差し替えたページを作る（商品、お知らせ一覧）。main は (up, ひな形) を受け取って <main> を返す関数"""
    up = "../../" if lang == "ja" else "../../../"
    src = (C / ("media" if lang == "ja" else "en/media") / "index.html").read_text(encoding="utf-8")
    html = re.sub(r'<main id="top">.*?</main>', lambda m: main(up, src), src, flags=re.S)
    t = (lambda a, b: a if lang == "ja" else b)
    html = re.sub(r"<title>.*?</title>", lambda m: f"<title>{title}</title>", html)
    html = re.sub(r'<meta name="description" content="[^"]*">', lambda m: f'<meta name="description" content="{desc}">', html)
    html = html.replace('data-page="media"', f'data-page="{page}"')
    # 背景・FV の小さなスクリプト（トップの wc-fv は読まない）
    html = re.sub(r'<script>\(function\(\)\{var r=document\.documentElement,q=new URLSearchParams.*?</script>', lambda m: HEAD_JS, html, count=1, flags=re.S)
    html = re.sub(r'(<link rel="stylesheet" href="[./]*assets/warm-c\.css[^"]*">)', r'\1<link rel="stylesheet" href="%sassets/%s?v=%s">' % (up, css, V), html, count=1)
    # ナビの現在地（お問い合わせ → 商品）
    html = html.replace(' class="on" aria-current="page"', "").replace(' aria-current="page"', "")
    if page == "products":
        html = html.replace(f'<a href="../products/"><span lang="{lang}">{NAV[lang][0]}</span></a>',
                            f'<a href="./" aria-current="page"><span lang="{lang}">{NAV[lang][0]}</span></a>')
    # お問い合わせのリンク（ひな形では ./ になっている）を media へ
    html = re.sub(r'<a href="\./"><span lang="%s">(%s)</span></a>' % (lang, t("お問い合わせ", "Contact")), r'<a href="../media/"><span lang="%s">\1</span></a>' % lang, html)
    if lang == "ja":
        html = html.replace('href="../en/media/"', f'href="../en/{page}/"')
    else:
        html = html.replace('href="../../media/"', f'href="../../{page}/"')
    return html

def make_page(lang):
    t = (lambda a, b: a if lang == "ja" else b)
    return shell(lang, "products", lambda up, src: main_html(lang, up), t("商品｜Gluten Free T's Kitchen", "Products | Gluten Free T's Kitchen"), t(
        "Gluten Free T's Kitchen のオリジナル商品（天ぷら粉、ホットソースほか）のご紹介。販売は店頭のみ。卸売・お取り扱いのご相談も受け付けています。",
        "Original products from Gluten Free T's Kitchen: tempura batter mix, hot sauce and more. Sold in store only. Wholesale inquiries welcome."), "products.css")

def make_privacy(lang):
    """プライバシーポリシー（tools/privacy_content.json）。お問い合わせの同意のチェックと、フッターから開く。"""
    c = json.loads((R / "tools" / "privacy_content.json").read_text(encoding="utf-8"))[lang]
    def tx(x):
        x = _html.escape(x, quote=False).replace("\n", "<br>")
        x = x.replace("61@glutenfree.co.jp", '<a href="mailto:61@glutenfree.co.jp">61@glutenfree.co.jp</a>')
        x = re.sub(r"\{\{(.+?)\}\}", r'<span class="pv-chk">\1</span>', x)   # {{…}} ＝ お店に確認中のところ
        vh = "（新しいタブで開きます）" if lang == "ja" else " (opens in a new tab)"
        return re.sub(r"\[([^\]]+)\]\((https://[^)]+)\)", lambda m: f'<a href="{m.group(2)}" target="_blank" rel="noopener">{m.group(1)}<span class="vh">{vh}</span></a>', x)
    sp = lambda x: f'<span lang="{lang}">{x}</span>'
    out = ""
    for i, (h, ps) in enumerate(c["s"], 1):
        body = "".join(f"<li>{sp(tx(p[2:]))}</li>" if p.startswith("- ") else f"<h3>{sp(tx(p[4:]))}</h3>" if p.startswith("### ") else f"<p>{sp(tx(p))}</p>" for p in ps)
        out += f'<h2>{sp(f"{i}. " + tx(h))}</h2>' + re.sub(r"(?:<li>.*?</li>)+", lambda m: f"<ul>{m.group(0)}</ul>", body)
    def body(up, src):
        return (f'<main id="top">\n<div class="page-hero"><div class="wrap"><h1>{sp(c["h1"])}</h1></div></div>\n<section class="blk pv"><div class="wrap"><div class="pv-in">'
                + (f'<p class="pv-draft" data-draft>{sp(c["draft"])}</p>' if c["draft"] else "")
                + f'<p>{sp(tx(c["intro"]))}</p>{out}<p class="pv-date">{sp(c["date"])}</p></div></div></section>\n</main>')
    name = c["h1"]
    html = shell(lang, "privacy", body, f"{name}｜Gluten Free T's Kitchen" if lang == "ja" else f"{name} | Gluten Free T's Kitchen",
                 "Gluten Free T's Kitchen のプライバシーポリシー。" if lang == "ja" else "Privacy policy of Gluten Free T's Kitchen.", "products.css")
    html, k = re.subn(r'<section class="awards-band".*?</section>\n?', "", html, count=1, flags=re.S)
    return html

def make_news(lang):
    t = (lambda a, b: a if lang == "ja" else b)
    def body(up, src):
        return news.main(lang, up, re.search(r'href="(https://www\.tablecheck\.com/[^"]+)"', src).group(1), V)
    return shell(lang, "news", body, t("お知らせ一覧｜Gluten Free T's Kitchen", "What's New | Gluten Free T's Kitchen"),
                 t("Gluten Free T's Kitchen からのお知らせ一覧。", "News from Gluten Free T's Kitchen."), "news.css")

def make_news_detail(lang, n):
    """お知らせの個別ページ（news/<id>/）。一覧ページと同じ形で作ってから、相対リンクを1段深くする。"""
    def body(up, src):
        return news.detail(n, lang, up, re.search(r'href="(https://www\.tablecheck\.com/[^"]+)"', src).group(1))
    title = _html.escape(n[lang], quote=True)
    html = shell(lang, "news", body, f"{title}｜Gluten Free T's Kitchen" if lang == "ja" else f"{title} | Gluten Free T's Kitchen",
                 _html.escape(" ".join(n["body"][lang]), quote=True), "news.css")
    html = re.sub(r'(<link rel="alternate" hreflang="[^"]*" href=")\./"', r'\1@self"', html)
    html = re.sub(r'((?:href|src)=")(?:\./|(?=\.\./))', r'\1../', html).replace('href="@self"', 'href="./"')
    other = "../../en/news/" if lang == "ja" else "../../../news/"
    return html.replace(f'href="{other}"', f'href="{other}{n["id"]}/"')

# 今いる場所（ホーム / …）。フォルダ名 → 名前（ナビと同じ言葉）
CRUMB = {"menu": ("メニュー", "Menu"), "products": ("商品", "Products"), "about": ("会社概要", "About us"),
         "consulting": ("コンサルティング", "Consulting"), "media": ("お問い合わせ", "Contact"), "news": ("お知らせ一覧", "What's New"),
         "privacy": ("プライバシーポリシー", "Privacy Policy")}

def crumb(path, lang, base):
    i = int(lang == "en"); parts = path.parent.relative_to(base).parts
    names = [CRUMB[parts[0]][i]] + [_html.escape(n[lang], quote=False) for n in news.ITEMS if n["id"] in parts[1:]]
    li = f'<li><a href="{"../" * len(parts)}">{("ホーム", "Home")[i]}</a></li>'
    for k, name in enumerate(names):
        li += f'<li><span aria-current="page">{name}</span></li>' if k == len(names) - 1 else f'<li><a href="{"../" * (len(parts) - 1 - k)}">{name}</a></li>'
    s = re.sub(r'<nav class="crumb".*?</nav>\n?', "", path.read_text(encoding="utf-8"), flags=re.S)
    s, k = re.subn(r'(<main\b[^>]*>\n?)', lambda m: m.group(1) + f'<nav class="crumb" aria-label="{("今いる場所", "Breadcrumb")[i]}"><ol>{li}</ol></nav>\n', s, count=1)
    assert k == 1 and len(names) == len(parts), path
    path.write_text(s, encoding="utf-8")

# スマホ・タブレットのメニュー（右から出るパネル）。(行き先, 日本語, 英語, 中の項目)。フォルダ名が今のページと同じなら aria-current を付ける
MENU = (("", "ホーム", "Home", ()), ("news/", "お知らせ", "News", ()), ("#stores", "店舗・営業時間", "Locations & Hours", ()),
        ("menu/", "メニュー", "Menu", (("menu/#harajuku", "原宿店", "Harajuku"), ("menu/#roppongi", "六本木店", "Roppongi"), ("menu/#ueno", "上野広小路店", "Ueno-Hirokoji"))),
        ("products/", "商品", "Products", (("products/#wholesale", NAV["ja"][2], NAV["en"][2]),)), ("#catering", "ケータリング・お弁当", "Catering & Bento", ()), ("about/", "会社概要", "About us", ()),
        ("consulting/", "コンサルティング", "Consulting", ()), ("media/", "お問い合わせ", "Contact", ()))

# スマホのメニューの SNS：白い丸に、それぞれの色の印（2026-12-21 yuga。subway.co.jp と同じ見せ方）
SNS_ICON = {
    "Instagram": '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="url(#dwig)" stroke-width="2" aria-hidden="true"><defs><linearGradient id="dwig" gradientUnits="userSpaceOnUse" x1="4" y1="22" x2="20" y2="2"><stop offset="0" stop-color="#fdc04b"/><stop offset=".3" stop-color="#f5522f"/><stop offset=".6" stop-color="#d42b86"/><stop offset="1" stop-color="#6a4bd6"/></linearGradient></defs><rect x="3" y="3" width="18" height="18" rx="5.4"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.2" cy="6.8" r="1.2" fill="#b531a0" stroke="none"/></svg>',
    "YouTube": '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><rect x="1.5" y="4.5" width="21" height="15" rx="4.4" fill="#f00"/><path d="M9.8 8.6v6.8l6-3.4z" fill="#fff"/></svg>'}

def header(path, lang, base):
    """ヘッダーの言語切り替え（JP / EN）と、スマホのメニューを全ページ同じ形にする。"""
    i = int(lang == "en"); s = path.read_text(encoding="utf-8")
    parts = path.parent.relative_to(base).parts; pre = "../" * len(parts)
    def a(to, name, cls=""):
        href = (pre + to) or "./"
        cur = ' aria-current="page"' if to == ("/".join(parts) + "/" if parts else "") else ""
        return f'<a{cls} href="{href}"{cur}>{_html.escape(name)}</a>'
    li = "".join(f'<li>{a(m[0], m[1 + i])}' + ("<ul>" + "".join(f"<li>{a(x[0], x[1 + i])}</li>" for x in m[3]) + "</ul>" if m[3] else "") + "</li>" for m in MENU)
    hd = re.search(r'<header class="hd">.*?</header>', s, flags=re.S).group(0)
    logo = re.search(r'<a class="logo"[^>]*>.*?</a>', hd, flags=re.S).group(0).replace('class="logo"', f'class="dw-logo" aria-label="Gluten Free T&#39;s Kitchen {("ホーム", "Home")[i]}"')
    sns = "".join(f'<a class="dw-s" href="{u}" aria-label="{n}" target="_blank" rel="noopener">{SNS_ICON[n]}</a>' for u, n in
                  re.findall(r'<a class="sns[^"]*" href="([^"]+)" aria-label="([^"]+)"', hd[:hd.index('id="menuBtn"')]))
    assert sns.count("<a ") == 2, path
    btn = re.search(r'<a class="btn sm [^"]*hd-rsv[^"]*" href="([^"]*)">(.*?)</a>', hd, flags=re.S)
    dw = (f'<div class="drawer" id="drawer">{logo}<nav aria-label="{("メニュー", "Menu")[i]}"><ul class="dw-list">{li}</ul></nav>'
          f'<div class="dw-sns">{sns}</div><p class="dw-foot"><a class="dw-btn" href="{btn.group(1)}">{btn.group(2)}</a></p></div>\n</header>')
    new = re.sub(r'<div class="drawer" id="drawer">.*?</header>', lambda m: dw, hd, flags=re.S)
    def sw(m):
        here = f'<span aria-current="true">{("JP", "EN")[i]}</span>'
        other = (f'<a href="{m.group(1)}" lang="{("en", "ja")[i]}" hreflang="{("en", "ja")[i]}" '
                 f'aria-label="{("EN – Switch to English", "JP – 日本語に切り替える")[i]}">{("EN", "JP")[i]}</a>')
        return f'<div class="lg-sw">{here + other if lang == "ja" else other + here}</div>'
    new = re.sub(r'<a class="lang" href="([^"]*)"[^>]*>.*?</a>', sw, new, flags=re.S)
    assert new.count('class="lg-sw"') == 1 and new.count('id="drawer"') == 1, path
    # フッターにも卸売への入口を置く（会社概要の前）
    s = FT_WS.sub("", s.replace(hd, new))
    s, k = re.subn(r'(<nav class="ft-nav".*?)(<a[^>]*><span lang="%s">%s</span></a>)' % (lang, NAV[lang][1]),
                   lambda m: f'{m.group(1)}<a class="ft-ws" href="{pre}products/#wholesale"><span lang="{lang}">{NAV[lang][2]}</span></a>{m.group(2)}', s, count=1, flags=re.S)
    assert k == 1, path
    s, k = re.subn(r'(<nav class="ft-nav".*?)(</nav>)', lambda m: f'{m.group(1)}<a class="ft-pv" href="{pre}privacy/"><span lang="{lang}">{CRUMB["privacy"][i]}</span></a>{m.group(2)}', s, count=1, flags=re.S)
    assert k == 1, path
    path.write_text(s, encoding="utf-8")

def founder_first(path):
    """コンサルティング：飯野さんの写真（と名前）を、下の「founder」から冒頭の紺の帯へ移す。文章は変えない（2026-12-21 yuga 承認）。"""
    s = path.read_text(encoding="utf-8")
    cut = s.index("</div></div>", s.index('class="page-hero cons-hero"')); head, rest = s[:cut], s[cut + len("</div></div>"):]
    if '<figure class="owner">' in head: return
    fig = re.search(r'\s*<figure class="owner">.*?</figure>', rest, flags=re.S).group(0)
    path.write_text(head.rstrip() + fig + "\n</div></div>" + rest.replace(fig, "", 1), encoding="utf-8")

FT_WS = re.compile(r'<a class="ft-(?:ws|pv)".*?</a>', re.S)

def add_nav(path, lang, prefix):
    s = FT_WS.sub("", path.read_text(encoding="utf-8")); nav, about, _ = NAV[lang]
    if f'aria-current="page"><span lang="{lang}">{nav}</span>' in s: return
    # 会社概要のリンクの直前に「商品」を足す。会社概要のページでは class="on" が href の後ろに付くので、その形も拾う。
    # すでに「商品」が直前にあるリンクには足さない（ヘッダー・ドロワー・フッターのどれか1つだけ足りない場合もあるため、1か所ずつ見る）
    link = f'<a href="{prefix}products/"><span lang="{lang}">{nav}</span></a>'
    pat = re.compile(r'(?<!%s)(<a(?! class="nw-btn")(?: class="[^"]*")? href="[^"]*"(?: class="[^"]*")?(?: aria-current="page")?><span lang="%s">%s</span></a>)' % (re.escape(link), lang, about))
    s, n = pat.subn(lambda m: link + m.group(1), s)
    path.write_text(s, encoding="utf-8"); print(path, "nav", n)

def entry(lang, up):
    """TOP の商品の章：4つの商品（それぞれ商品ページのその商品へ）→「商品を見る」→ 事業者向けの入口。言葉は商品ページと同じもの"""
    t = (lambda a, b: a if lang == "ja" else b); sp = lambda x: f'<span lang="{lang}">{x}</span>'
    li = "".join(f'<li><a href="products/#{to}"><img src="{up}{PHOTO[k][0]}" alt="" loading="lazy" decoding="async">{sp(n)}</a></li>' for k, to, n in
                 [(k, "mix", n) for k, n in mix_names(lang)] + [("hotsauce", "hotsauce", _html.escape(CONTENT["hotsauce"][lang]["h"]))])
    return (f'<section class="shop-top" id="shop" aria-labelledby="shop-h"><div class="shop-in">'
            f'<h2 id="shop-h">{sp(t("お店で買える商品", "Available at Our Restaurants"))}</h2>'
            f'<p>{sp(t("お店で販売している、T&#39;sオリジナルの商品です。", "Original T&#39;s products, sold at our restaurants."))}</p>'
            f'<ul class="shop-list">{li}</ul>'
            f'<div class="shop-act"><a class="shop-go" href="products/">{sp(t("商品を見る", "See the products"))}</a>'
            f'<div class="shop-ws"><p>{sp(t("T&#39;sの商品を取り扱いたい事業者様を募集しています。", "We are looking for businesses who would like to carry T&#39;s products."))}</p>'
            f'<a class="shop-ws-go" href="products/#wholesale">{sp(t("卸売をご希望の事業者様へ", "For wholesale inquiries"))}</a></div></div></div></section>\n')

def ja_pages():
    return [p for p in [C / "index.html"] + sorted(C.glob("*/index.html")) + sorted(C.glob("news/*/index.html")) if p.parent.name != "en"]

def main():
    # 文節の改行位置（tools/phrase.py）は、外してから組み立て、最後に日本語の全ページへ入れ直す（何度実行しても同じ結果）
    for p in ja_pages():
        p.write_text(phrase.strip(p.read_text(encoding="utf-8")), encoding="utf-8")
    for lang in ("ja", "en"):
        out = C / ("products" if lang == "ja" else "en/products"); out.mkdir(parents=True, exist_ok=True)
        (out / "index.html").write_text(make_page(lang), encoding="utf-8")
        out = C / ("privacy" if lang == "ja" else "en/privacy"); out.mkdir(parents=True, exist_ok=True)
        (out / "index.html").write_text(make_privacy(lang), encoding="utf-8")
        out = C / ("news" if lang == "ja" else "en/news"); out.mkdir(parents=True, exist_ok=True)
        (out / "index.html").write_text(make_news(lang), encoding="utf-8")
        for old in out.iterdir():  # 消したお知らせのページを残さない（中身が index.html だけの、ここで作ったフォルダに限る）
            if old.is_dir() and [f.name for f in old.iterdir()] == ["index.html"]: shutil.rmtree(old)
        for n in news.ITEMS:
            if n["type"] == "page":
                (out / n["id"]).mkdir(exist_ok=True); (out / n["id"] / "index.html").write_text(make_news_detail(lang, n), encoding="utf-8")
    for lang, base in (("ja", C), ("en", C / "en")):
        for p in [base / "index.html"] + sorted(base.glob("*/index.html")):
            if lang == "ja" and p.parent.name == "en": continue
            if p.parent.name == "products": continue
            add_nav(p, lang, "" if p.parent == base else "../")
        for p in sorted(base.glob("news/*/index.html")): add_nav(p, lang, "../../")
        for p in sorted(base.glob("*/index.html")) + sorted(base.glob("news/*/index.html")):
            if p.parent != C / "en": crumb(p, lang, base); header(p, lang, base)
            if p.parent.name == "consulting": founder_first(p)
        header(base / "index.html", lang, base)
    # お問い合わせの種類に「卸売・お取り扱い」を足す
    for lang, p in (("ja", C / "media/index.html"), ("en", C / "en/media/index.html")):
        s = p.read_text(encoding="utf-8")
        if 'value="wholesale"' not in s:
            s = re.sub(r'(<option value="catering">[^<]*</option>)', lambda m: m.group(1) + f'<option value="wholesale">{NAV[lang][2]}</option>', s, count=1)
            p.write_text(s, encoding="utf-8")
    # TOP の入口（前の版の入口、またはオンラインショップ準備中の帯を置き換える）
    for lang, p, up in (("ja", C / "index.html", "../"), ("en", C / "en/index.html", "../../")):
        s = p.read_text(encoding="utf-8")
        # 前の版の入口（SNS の帯の中）を消し、SNS の帯（div.shop-sns）の直前に独立の帯として置く
        s, n = re.subn(r'<section class="(?:blk )?(?:shop|pd-entry|shop-top)" id="shop".*?</section>\n?', "", s, count=1, flags=re.S)
        s = s.replace('<div class="shop-sns">', entry(lang, up) + '<div class="shop-sns">', 1)
        # 並び（2026-12-21 yuga）：お知らせ → 私たちのレストランについて（＋受賞・認証） → 店舗・営業時間 → ケータリング…
        s = re.sub(r'<section class="news" id="news".*?</section>\n?', "", s, count=1, flags=re.S)
        m = re.search(r'<section class="blk stores" id="stores">.*?</section>\n?', s, flags=re.S); stores = m.group(0)
        s = s.replace(stores, "", 1)
        s, a = re.subn(r'(?=<section class="blk"><div class="wrap about">)', lambda m: news.top(lang), s, count=1)
        s, b = re.subn(r'(<section class="awards-band".*?</section>\n?)', lambda m: m.group(1) + stores, s, count=1, flags=re.S)
        assert a == b == 1, "index: news / stores"
        s = re.sub(r'<link rel="stylesheet" href="[./]*assets/(?:products|news)\.css[^"]*">', "", s)
        s = re.sub(r'(<link rel="stylesheet" href="[./]*assets/warm-c\.css[^"]*">)', r'\1<link rel="stylesheet" href="%sassets/products.css?v=%s"><link rel="stylesheet" href="%sassets/news.css?v=%s">' % (up, V, up, V), s, count=1)
        p.write_text(s, encoding="utf-8"); print(p, "entry", n)
    # 英語の会社名はお店の返事で Iino Corporation に（2026-12-21）。src/ は公開中サイトの元なので、公開の時にそろえる
    for p in C.rglob("index.html"):
        p.write_text(p.read_text(encoding="utf-8").replace("Iino Co., Ltd.", "Iino Corporation"), encoding="utf-8")
    for p in ja_pages():
        p.write_text(phrase.add(p.read_text(encoding="utf-8")), encoding="utf-8")

if __name__ == "__main__": main()
