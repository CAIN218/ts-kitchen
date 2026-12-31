"""完成候補（demo/ の日英20ページと assets/pub-demo/）から、WordPress に入れる一式を wp-site/ に作る。2026-12-23。手順は docs/WP_SITE.md。
今の tools/build_wp.py と wp/ は、公開中の古いデザイン用なので触らない。demo/・base/・warm-c/・assets/ にも何も書かない。

  python tools/build_wp_site.py                         置き換え前の印（{{IMG:…}}・{{ASSETS}}）のまま wp-site/ に作る
  python tools/build_wp_site.py --media-base <URL> --out <フォルダ>   写真を入れた後、そのアドレスを埋めた「貼るだけの形」を作る

wp-site/pages/<言語>/*.html  固定ページの本文に貼る（<!-- wp:html --> で包んである）
wp-site/snippet/tsk-site.php WPCode の PHP スニペット。印（tsk:page=…）のあるページにだけ、<html> の印・head・読み込みを入れる
wp-site/tsk/                 CSS・JS・フォント。tools/build_wp_plugin.py で zip にして入れる
wp-site/media/               メディアに入れる写真（tsk-v2-…）
"""
import argparse, html, json, posixpath, re, shutil
from pathlib import Path
import build_public as bp

R = Path(__file__).resolve().parent.parent
D, P, W = R / "demo", R / "assets" / "pub-demo", R / "assets" / "wp"
CONF = json.loads((R / "tools/wp_site.json").read_text(encoding="utf-8"))
PAGES = list(CONF["paths"]["pages"])
must = lambda ok, what: bp.must(ok, f"build_wp_site: {what}")

def sub(pat, rep, x, n=1):
    x, c = re.subn(pat, rep if callable(rep) else lambda m: rep, x, flags=re.S)
    must(c == n, f"{pat[:80]} が {c} か所（{n} のはず）"); return x

# テーマ・Bootstrap・Font Awesome・Elementor と名前がぶつかるクラス。HTML・CSS・JS の3つで同じように tk- を付ける
CLASH = "btn|fab|lead|card|about|nav|row|media"
rename_class = lambda s: re.sub(r"(?<!\S)(" + CLASH + r")(?!\S)", r"tk-\1", s)   # 前後の空白は残す（JS が 'car-b '+… のようにつなぐため）
rename_sel = lambda s: re.sub(r"\.(" + CLASH + r")(?![\w-])", r".tk-\1", s)
rename_attr = lambda s: re.sub(r'class="([^"]*)"', lambda m: f'class="{rename_class(m.group(1))}"', s)
ROOT = "(document.querySelector('.tsk-root')||document.body)"

# ---------- 写真（メディアへ） ----------
IMG = {}   # 元のファイル → メディアでの名前
NEW = CONF["replaced"]   # 後から差し替えた写真：元のファイル → メディアに入れ直した後のアドレス（wp_site.json）
def media(path):
    """assets/… か src/… の写真を {{IMG:tsk-v2-…}} に。v2 = 前に入れた tsk- の写真と名前が重ならないように"""
    f = R / path; must(f.is_file(), f"写真がない：{path}")
    if path not in IMG:
        group = {"menu": "menu-", "news": "news-"}.get(f.parent.name, "")
        name = NEW[path].rsplit("/", 1)[-1] if path in NEW else f"tsk-v2-{group}{f.stem}{f.suffix}"; must(re.fullmatch(r"tsk-[\w-]+" + re.escape(f.suffix), name), f"写真の名前：{name}"); must(name not in IMG.values(), f"写真の名前が重なる：{name}"); IMG[path] = name
    return "{{IMG:" + IMG[path] + "}}"

# ---------- CSS ----------
def split_top(s, sep=","):
    out, depth, a = [], 0, 0
    for i, c in enumerate(s):
        depth += (c in "([") - (c in ")]")
        if c == sep and not depth: out.append(s[a:i]); a = i + 1
    return out + [s[a:]]

def selector(s):
    """1つの指定を WordPress 用に。(1) body の印をクラスに (2) body のすぐ下 → .tsk-root のすぐ下 (3) 全体を同じだけ（ID 2つ分）強くする"""
    s = re.sub(r'\[data-page="?([\w-]+)"?\]', r".tk-p-\1", s).replace("[data-page]", ".tk-p")
    s = s.replace("body:has(>footer.fx)", ".tsk-root:has(>footer.fx)")
    s = re.sub(r"(?<![\w-])(body(?:\.[\w-]+|:not\([^()]*\)|:is\([^()]*\))*)\s*>", r"\1 :where(.tsk-root)>", s)
    must(not re.search(r"\[data-page|:has\(body\s*>|body\s*>", s), f"CSS の body の書き方：{s[:120]}")
    s = rename_sel(s); at, depth = len(s), 0
    for i, c in enumerate(s):   # 最後の要素の、::before などの手前に入れる
        depth += (c in "([") - (c in ")]")
        if c == ":" and not depth and re.match(r"::|:(?:before|after|first-line|first-letter)(?![\w-])", s[i:]): at = i; break
    return s[:at] + ":not(#_#_)" + s[at:]

def css_wp(s):
    out, i = [], 0
    while i < len(s):
        a = s.find("{", i)
        if a < 0: out.append(s[i:]); break
        head = s[i:a]; k = head.rfind("}") + 1; out.append(head[:k]); head = head[k:]; depth, j = 1, a + 1
        while depth: depth += (s[j] == "{") - (s[j] == "}"); j += 1
        body = s[a + 1:j - 1]
        if re.match(r"\s*@(media|supports)", head): out.append(head + "{" + css_wp(body) + "}")
        elif head.lstrip().startswith("@"): out.append(head + "{" + body + "}")
        else: out.append(",".join(selector(x.strip()) for x in split_top(head)) + "{" + body + "}")
        i = j
    return "".join(out)

# ---------- JS ----------
def js_wp(j, kind):
    def one(old, new, n=1): nonlocal j; must(j.count(old) == n, f"{kind}.js の「{old[:60]}」が {j.count(old)} か所（{n} のはず）"); j = j.replace(old, new)
    sub_only = int(kind == "sub")
    one("d.body.getAttribute('data-page')", "d.documentElement.getAttribute('data-page')", 3)
    j = re.sub(r"(?<=[',])body>", ".tsk-root>", j); must(not re.search(r"body\s*>", bp.strip_comments(j)), f"{kind}.js に body> が残る")
    j, n = re.subn(r"\bd\.body\.appendChild\(", ROOT + ".appendChild(", j); must(n == 2 + sub_only, f"{kind}.js の body への追加が {n} か所")
    one("d.querySelector('link[href*=\"assets/pub-demo/\"]')", "d.getElementById('tsk-css')")   # 予備のフォント（speed.js）は、まとめた CSS を手がかりに探す
    # お問い合わせ：送ったふりをやめて、Contact Form 7 で送る（assets/wp/form.js）
    a = "setTimeout(function(){c.remove();f.reset();var dn="; z = "body.appendChild(dn);step(3);dn.querySelector('h2').focus({preventScroll:true})},900)})"
    # サーバー側の入力もれ：Contact Form 7 の文はフォーム1つにつき1つの言語なので、デモにある日英の文で知らせる
    says = re.findall(r"tip\((?:el|cb),(L\('[^']*','[^']*'\))\)", j); must(len(says) == 4, "入力もれの文の数")
    say = re.search(r"o\.textContent=(L\('入力内容をご確認ください。','[^']*'\))", j).group(1)
    msg = f"el.type==='checkbox'?{says[3]}:el.tagName==='SELECT'?{says[0]}:!el.value.trim()?{says[1]}:el.type==='email'?{says[2]}:{say}"
    one(a, "tkSend(f,function(){c.remove();f.reset();var dn=")
    one(z, "body.appendChild(dn);step(3);dn.querySelector('h2').focus({preventScroll:true})},"
        "function(fs){c.remove();step(1);clear();var bad=[];fs.forEach(function(x){var el=f.querySelector('[data-f=\"'+x.field+'\"]');tip(el,{msg});bad.push(el)});bad[0].focus()},".replace("{msg}", msg) +
        "function(){b.disabled=false;b.classList.remove('sending');b.textContent=L('送信する','Send');var o=c.querySelector('.wpcf7-response-output');if(o)o.remove();"
        "o=d.createElement('div');o.className='wpcf7-response-output ng';o.setAttribute('role','alert');o.textContent=L('送信できませんでした。あとでお試しください。それでも送信できなかった場合はお手数ですが、61@glutenfree.co.jp へ直接メールでご連絡ください。','Your message could not be sent. Please try again later. If it still cannot be sent, please email us directly at 61@glutenfree.co.jp.');b.parentNode.appendChild(o);b.focus()})})")
    j, n = re.subn(r"\+'</p><p class=\"wc3-demo\">'\+L\('[^']*','[^']*'\)\+'</p>'", "+'</p>'", j); must(n == 1, "デモの文")
    one("d=document,f=d.querySelector('form.cf7.wc3');if(!f)return;", "d=document,f=d.querySelector('form.cf7.wc3');if(!f)return;f.addEventListener('submit',function(e){e.preventDefault()});")
    if sub_only:   # ?cat= と ?page= は WordPress が別の意味で使う（カテゴリ・ページ分割）ので、名前を変える
        for k in ("cat", "page"):
            one(f"q.delete('{k}')", f"q.delete('tk_{k}')"); one(f"q.set('{k}'", f"q.set('tk_{k}'"); one(f"q.get('{k}')", f"q.get('tk_{k}')")
    j = rename_sel(j); j = rename_attr(j); j = re.sub(r"className='([^']*)'", lambda m: f"className='{rename_class(m.group(1))}'", j)
    # 制作のメモ（名前や日付の入ったコメント）は公開用から取る
    clean = lambda s: re.sub(r"('(?:\\.|[^'\\\n])*'|\"(?:\\.|[^\"\\\n])*\")|/\*.*?\*/", lambda m: m.group(1) or "", s, flags=re.S)
    j = clean(j); must("yuga" not in j, f"{kind}.js に制作のメモが残る")
    if sub_only: j = f"/* assets/wp/form.js */\n{clean((W / 'form.js').read_text(encoding='utf-8')).strip()}\n" + j
    left = [w for w in ("デモです", "This is a demo", "pub-demo") if w in j]; must(not left, f"{kind}.js にデモのものが残る：{left}")
    return j

# ---------- HTML ----------
# 古い題名・名前（docs/HANDOFF.md で直したもの）。新しいページに混ざっていたら止まる
OLD = ["シェフが教える", "GFFS", "Iino Co.,", "グランプリ", "MSG", "28品目", "28 allergens"]
def site_path(lang, page): return posixpath.join(CONF["paths"][lang], CONF["paths"]["pages"][page])

def link(href, lang, page):
    """demo/ の中の相対の行き先 → サイトのアドレス（/menu/ など）"""
    if re.match(r"(https?:|mailto:|tel:|#|\{\{)", href): return href
    m = re.match(r"([^?#]*)(.*)", href); base = posixpath.join("en" if lang == "en" else "", page)
    t = posixpath.normpath(posixpath.join("/", base, m.group(1))).strip("/")
    to = "en" if t == "en" or t.startswith("en/") else "ja"; key = t[2:].strip("/") if to == "en" else t
    must(key in PAGES, f"行き先が分からない：{lang}/{page} の {href}")
    return site_path(to, key) + m.group(2)

def safe_text(x):
    """WordPress が文章の記号（' " -- … など）を勝手に別の字に替えないよう、替わる記号を文字の番号で書く。タグの中と script は触らない"""
    def t(s):
        s = s.replace("'", "&#39;").replace('"', "&#34;").replace("--", "&#45;&#45;").replace("...", "&#46;&#46;&#46;").replace("``", "&#96;&#96;").replace("[", "&#91;").replace("]", "&#93;")
        s = re.sub(r"(?<=\d)x(?=\d)", "&#120;", s); return re.sub(r"&(?!#?\w+;)", "&amp;", s)
    return "".join(p if i % 2 else t(p) for i, p in enumerate(re.split(r"(<script\b.*?</script>|<style\b.*?</style>|<[^>]+>)", x, flags=re.S)))

FIELDS = ["tk-type", "tk-company", "your-name", "your-email", "your-subject", "your-message", "tk-agree"]
def kinds():
    opts = lambda f: {k: html.unescape(re.sub(r"<[^>]+>", "", v)) for k, v in re.findall(r'<option value="(\w+)">(.*?)</option>', (D / f).read_text(encoding="utf-8"))}
    ja, en = opts("media/index.html"), opts("en/media/index.html"); out = {k: f"{ja[k]} / {en[k]}" for k in ja}
    return out

def cf7_form():
    """Contact Form 7 のひな形。種類の言葉・注意書き・同意の文は、demo/ のお問い合わせのページから写す（日本語 / 英語）"""
    src = {l: (D / f).read_text(encoding="utf-8") for l, f in (("ja", "media/index.html"), ("en", "en/media/index.html"))}
    def pick(pat):
        out = []
        for l, x in src.items():
            m = re.search(pat, x, re.S); must(m, f"お問い合わせの文（{l}）：{pat}")
            out.append(f'<span lang="{l}">' + re.sub(r'href="([^"]*)"', lambda h: f'href="{posixpath.join(CONF["site"] + "/", link(h.group(1), l, "media")) if "://" not in h.group(1) else h.group(1)}"', re.sub(r"<wbr[^>]*>", "", m.group(1))) + "</span>")
        t = "<br>".join(out); must(not re.search(r"[\[\]{}]", t), "ひな形で意味を持つ記号"); return t
    t = (W / "cf7-form.txt").read_text(encoding="utf-8")
    for k, v in {"KINDS": " ".join(f'"{x}"' for x in kinds().values()), "NOTE": pick(r'id="msg-note"><span[^>]*>(.*?)</span></p>'), "AGREE": pick(r'<p class="chk"><label><input type="checkbox"> <span[^>]*>(.*?)</span></label>'), "CAPTCHA": pick(r'<p class="f-note"><span[^>]*>([^<]*(?:<wbr[^>]*>[^<]*)*Cloudflare Turnstile.*?)</span></p>')}.items(): t = t.replace("{{" + k + "}}", v)
    must("{{" not in t, "ひな形に印が残る"); return t

def contact(b):
    a, z = b.index("<!--CF7-->"), b.index("<!--/CF7-->"); f = sub(r' onsubmit="return false"', "", b[a:z]); names = iter(FIELDS)
    f, n = re.subn(r"<(select|input|textarea)(?=[ >])", lambda m: f'<{m.group(1)} data-f="{next(names)}"', f); must(n == len(FIELDS), "お問い合わせの項目の数")
    for pat, name in [(r'<select [^>]*name="type"', 0), (r'<input [^>]*autocomplete="organization"', 1), (r'<input [^>]*autocomplete="name"', 2), (r'<input [^>]*type="email"', 3), (r"<textarea ", 5), (r'<input [^>]*type="checkbox"', 6)]:
        m = re.search(pat + "[^>]*>", f); must(m and f'data-f="{FIELDS[name]}"' in m.group(0), f"お問い合わせの項目の順番：{FIELDS[name]}")
    # 種類：日英どちらのページからも、同じ言葉（日本語 / 英語）で届くように
    f, n = re.subn(r'<option value="(\w+)">', lambda m: f'<option value="{m.group(1)}" data-send="{html.escape(kinds()[m.group(1)])}">', f); must(n == len(kinds()) == 5, "お問い合わせの種類の数")
    return b[:a] + f + '<div class="tk-cf7">{{CF7}}</div>' + b[z:]

def page(lang, key):
    """1ページ分：(本文, head に入れるもの)"""
    x = (D / ("en" if lang == "en" else "") / key / "index.html").read_text(encoding="utf-8")
    x = re.sub(r"(?:\.\./)+((?:assets|src)/[\w./-]+\.(?:webp|jpg|png))", lambda m: media(m.group(1)), x)
    root = dict(re.findall(r'([\w-]+)="([^"]*)"', re.search(r"<html ([^>]*)>", x).group(1))); must(root.pop("data-demo", "") == "1" and root["lang"] == lang, "html の印")
    m = re.search(r'<body(?: class="([^"]*)")? data-page="(\w+)">(.*)</body>', x, re.S); must(m, "body")
    root["data-page"] = m.group(2); cls = " ".join(filter(None, [m.group(1), "tk-p", "tk-p-" + m.group(2)])); b = m.group(3)
    head = x[x.index("<head>"):x.index("</head>")]; kind = "top" if not key else "sub"
    title = re.search(r"<title>(.*?)</title>", head, re.S).group(1); desc = re.search(r'<meta name="description" content="([^"]*)">', head).group(1)
    must(len(re.findall(r'<meta name="robots" content="noindex, nofollow">', head)) == 1, "noindex")
    scripts = re.findall(r"<script>(.*?)</script>", head, re.S); must(len(scripts) == (3 if key == "menu" else 1), "head の script")
    scripts = [re.sub(r"/\*.*?\*/", "", s, flags=re.S) for s in scripts]
    if key == "media": b = contact(b)
    b = re.sub(r"<!--.*?-->", "", b, flags=re.S)
    must("<script" not in b and not re.search(r"\son\w+=", b), "本文に script がある")
    b = re.sub(r'\bhref="([^"]*)"', lambda m: f'href="{link(m.group(1), lang, key)}"', b)
    b = safe_text(rename_attr(b)); must(not re.search(r'href="[^"]*[?&](cat|page|p|s|m|name|year)=[^"]*"', re.sub(r'href="https?://(?!glutenfree\.co\.jp)[^"]*"', "", html.unescape(b))), "WordPress が別の意味で使う名前がリンクにある")
    left = re.findall(r'(?:href|src|srcset|data-\w+)="(?:\.\.?/|[a-z-]+/)[^"]*"|assets/|pub-demo|デモ', b); must(not left, f"{lang}/{key} に相対の行き先が残る：{left[:3]}")
    old = [w for w in OLD if w in b + title + desc]; must(not old, f"{lang}/{key} に古い言葉がある：{old}")
    body = (f"<!-- wp:html -->\n<!-- tsk:page={lang}/{key or 'home'} -->\n<!-- 手で直さない。元は GitHub の demo/（tools/build_wp_site.py で作る） -->\n"
            f'<div class="tsk-root">{b.strip()}\n</div>\n<!-- /wp:html -->\n')
    url = lambda l: CONF["site"] + site_path(l, key); e = lambda s: html.escape(html.unescape(s), quote=True); og = media("assets/wp/img/ogp.jpg")
    article = key.startswith("news/")
    meta = [f'<meta name="description" content="{e(desc)}">', f'<link rel="canonical" href="{url(lang)}">',
            *[f'<link rel="alternate" hreflang="{h}" href="{url(l)}">' for h, l in (("ja", "ja"), ("en", "en"), ("x-default", "ja"))],
            f'<meta property="og:type" content="{"article" if article else "website"}">', '<meta property="og:site_name" content="Gluten Free T&#039;s Kitchen">'.replace("&#039;", "&#x27;"),
            f'<meta property="og:title" content="{e(title)}">', f'<meta property="og:description" content="{e(desc)}">', f'<meta property="og:url" content="{url(lang)}">',
            f'<meta property="og:locale" content="{("ja_JP", "en_US")[lang == "en"]}">', f'<meta property="og:locale:alternate" content="{("en_US", "ja_JP")[lang == "en"]}">',
            f'<meta property="og:image" content="{og}">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta name="twitter:card" content="summary_large_image">',
            '<link rel="icon" href="{{ASSETS}}img/icon-48.png" sizes="48x48" type="image/png">', '<link rel="icon" href="{{ASSETS}}img/icon-192.png" sizes="192x192" type="image/png">', '<link rel="apple-touch-icon" href="{{ASSETS}}img/apple-touch-icon.png">']
    load = [f'<link rel="stylesheet" id="tsk-css" href="{{{{ASSETS}}}}{kind}.css?v={{{{V:{kind}.css}}}}">', *[f"<script>{s}</script>" for s in scripts],
            f'<script src="{{{{ASSETS}}}}{kind}.js?v={{{{V:{kind}.js}}}}" defer onerror="{bp.FAIL}"></script>']
    if not key: load.append('<script type="application/ld+json">' + json.dumps(restaurants(x, lang), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>")
    return body, {"title": title, "html": " ".join(f'{k}="{v}"' for k, v in root.items()), "body": cls, "head": "\n".join(meta + load) + "\n"}

# ---------- 構造化データ（3店舗）。トップに出ている情報だけを使う。画面の文と違っていたら止まる ----------
ALL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
no = lambda *d: [x for x in ALL if x not in d]
SHOPS = [   # (id, 電話, 郵便番号, 市区, 番地 ja, en, [(曜日, 開く, 閉まる, いつから, いつまで)], 画面に出ているはずの文 ja)
    ("harajuku", "03-6812-9222", "150-0001", ("渋谷区", "Shibuya-ku"), ("神宮前4-28-14 シャンゼリゼ原宿 地下1階", "B1F Champs-Élysées Harajuku, 4-28-14 Jingumae"),
     [(no("Wednesday", "Saturday", "Sunday"), "12:00", "16:00", "", "2026-12-31"), (no("Wednesday", "Saturday", "Sunday"), "17:00", "22:00", "", "2026-12-31"), (["Saturday", "Sunday"], "12:00", "22:00", "", "2026-12-31"), (no("Wednesday"), "12:00", "22:00", "2027-01-01", "")],
     ["平日ランチ 12:00–16:00（", "平日ディナー 17:00–22:00（", "土・日 12:00–22:00（", "通し営業 12:00–22:00（", "定休日：水曜日"]),
    ("roppongi", "03-6874-7719", "106-0032", ("港区", "Minato-ku"), ("六本木7-8-5 2階", "2F, 7-8-5 Roppongi"), [(no("Tuesday"), "12:00", "16:00", "", ""), (no("Tuesday"), "17:00", "22:00", "", "")],
     ["ランチ 12:00–16:00（", "ディナー 17:00–22:00（", "定休日：火曜日"]),
    ("ueno", "03-5826-4548", "101-0021", ("千代田区", "Chiyoda-ku"), ("外神田5-3-3", "5-3-3 Sotokanda"), [(ALL, "07:00", "09:30", "", ""), (no("Wednesday"), "12:00", "16:00", "", ""), (no("Wednesday"), "17:00", "22:00", "", "")],
     ["モーニング 7:00–9:30（", "ランチ 12:00–16:00（", "ディナー 17:00–22:00（", "年中無休（水曜日はモーニングのみ）"])]
SHOP_IMG = {"harajuku": "assets/pub/img/harajuku-1448.webp", "roppongi": "assets/img/stores/roppongi.webp", "ueno": "assets/img/stores/ueno.webp"}

def restaurants(x, lang):
    i = int(lang == "en"); home = CONF["site"] + site_path(lang, ""); same = CONF["site"] + site_path("ja", ""); out = []
    for k, tel, zip_, city, street, hours, seen in SHOPS:
        a = x.index(f'id="store-{k}"'); block = x[a:x.index("</article>", a)]; plain = lambda s: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", s.replace("</td><td>", " ")))
        want = [tel, zip_] + ([street[1], city[1]] if i else seen + [city[0] + street[0]]); lost = [w for w in want if w not in plain(block)]; must(not lost, f"構造化データとトップの文が違う（{lang}/{k}）：{lost}")
        shown = set(re.findall(r"\d{1,2}:\d\d–\d{1,2}:\d\d", plain(block))); have = {f"{o.lstrip('0')}–{c.lstrip('0')}" for _, o, c, _, _ in hours}; must(shown == have, f"営業時間が違う（{lang}/{k}）：{shown ^ have}")
        spec = lambda d, o, c, f, u: {"@type": "OpeningHoursSpecification", "dayOfWeek": d, "opens": o, "closes": c, **({"validFrom": f} if f else {}), **({"validThrough": u} if u else {})}
        name = re.sub(r"<[^>]+>", "", re.search(r"<h3><span[^>]*>(.*?)</span>", block, re.S).group(1)); acts = re.findall(r'href="([^"]+)"', block[block.index('class="acts"'):])
        out.append({"@type": "Restaurant", "@id": f"{same}#store-{k}", "name": f"Gluten Free T's Kitchen {name}", "url": f"{home}#store-{k}", "image": media(SHOP_IMG[k]), "telephone": "+81-" + tel[1:],
                    "address": {"@type": "PostalAddress", "streetAddress": street[i], "addressLocality": city[i], "addressRegion": ("東京都", "Tokyo")[i], "postalCode": zip_, "addressCountry": "JP"},
                    "servesCuisine": ("グルテンフリー", "Gluten-free")[i], "hasMenu": f'{CONF["site"]}{site_path(lang, "menu")}#{k}', "acceptsReservations": next(h for h in acts if "tablecheck.com" in h),
                    "hasMap": next(h for h in acts if "maps." in h), "openingHoursSpecification": [spec(*h) for h in hours]})
    return {"@context": "https://schema.org", "@graph": out}

# ---------- PHP ----------
def php(heads, vers):
    q = lambda s: "'" + s.replace("\\", "\\\\").replace("'", "\\'") + "'"
    rows = "".join(f"\t\t{q(k)} => array(\n" + "".join(f"\t\t\t{q(n)} => {q(v)},\n" for n, v in h.items()) + "\t\t),\n" for k, h in heads.items())
    out = (W / "tsk-site.php").read_text(encoding="utf-8").replace("/*@@PAGES@@*/", "\n" + rows + "\t")
    # この PC に PHP が無くても分かる間違い（引用符・かっこの閉じ忘れ、文字の化け）を見る
    code = re.sub(r"'(?:\\.|[^'\\])*'|/\*.*?\*/|//[^\n]*", "''", out, flags=re.S); must("'" not in code.replace("''", "") and all(code.count(a) == code.count(b) for a, b in ("()", "{}", "[]")), "PHP の引用符かかっこ")
    back = [re.sub(r"\\([\\'])", r"\1", v) for v in re.findall(r"\t\t\t'\w+' => '((?:\\.|[^'\\])*)',\n", out)]; must(back == [v for h in heads.values() for v in h.values()], "PHP に入れた文字が元と違う"); return out

# ---------- まとめる ----------
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--media-base", default=CONF["media_base"]); ap.add_argument("--assets-base", default=CONF["assets_base"]); ap.add_argument("--cf7", default=CONF["cf7"]); ap.add_argument("--out"); o = ap.parse_args()
    must(all(u.startswith("https://") for u in NEW.values()), "replaced には https:// からのアドレスを書く")
    for u in filter(None, (o.media_base, o.assets_base, *NEW.values())): must(re.fullmatch(r"(?:https://[\w.-]+/|/)?[\w./-]+", u), f"アドレスの形：{u}")
    must(not o.out or (o.cf7 and not re.search(r'id="(394|8a2859b)"', o.cf7) and re.fullmatch(r'\[contact-form-7 id="\w+" title="[^"\[\]\\]*"\]', o.cf7)), "新しく作ったフォームのショートコードを、wp_site.json の cf7 か --cf7 に入れる（今のフォーム 394 は使わない）")
    out = R / "wp-site"; must(not o.out or o.media_base, "--out には写真のアドレスが要る（--media-base か wp_site.json の media_base）"); shutil.rmtree(out, ignore_errors=True)
    T = out / "tsk"; [(out / d).mkdir(parents=True) for d in ("pages/ja", "pages/en", "snippet", "tsk/fonts", "tsk/fonts-all", "tsk/img", "media")]
    put = lambda f, s: f.write_text(s, encoding="utf-8", newline="\n")
    # CSS・JS・フォント
    def css_img(m):
        f = (P / m.group(1)).resolve(); must(f.exists(), f"CSS の画像がない：{m.group(1)}"); shutil.copyfile(f, T / "img" / f.name); return f'url("img/{f.name}")'
    vers = {}
    reset = css_wp_free(bp.strip_comments((W / "wp.css").read_text(encoding="utf-8")))
    for kind in ("top", "sub"):
        c = re.sub(r'url\("(\.\./\.\./[^"]+)"\)', css_img, (P / f"{kind}.css").read_text(encoding="utf-8")); must("../" not in c, f"{kind}.css に ../ が残る")
        face = "".join(re.findall(r"@font-face\{[^}]*\}", c)); c = re.sub(r"@font-face\{[^}]*\}", "", c)
        for name, s in ((f"{kind}.css", face + reset + css_wp(c)), (f"{kind}.js", js_wp((P / f"{kind}.js").read_text(encoding="utf-8"), kind))): put(T / name, s); vers[name] = bp.ver(s.encode("utf-8"))
        for f in re.findall(r"url\(fonts/([^)]+)\)", face): shutil.copyfile(P / "fonts" / f, T / "fonts" / f)
    rest = (P / "fonts-rest.css").read_text(encoding="utf-8")
    for f in set(re.findall(r"url\(\.\./fonts/([^)]+)\)", rest)): shutil.copyfile(R / "assets/fonts" / f, T / "fonts-all" / f)
    put(T / "fonts-rest.css", rest.replace("url(../fonts/", "url(fonts-all/"))
    for f in ("icon-48.png", "icon-192.png", "apple-touch-icon.png"): shutil.copyfile(W / "img" / f, T / "img" / f)
    # ページ
    heads = {}
    fname = lambda k: (k or "home").replace("/", "-") + ".html"
    for lang in ("ja", "en"):
        for key in PAGES: body, heads[f"{lang}/{key or 'home'}"] = page(lang, key); put(out / "pages" / lang / fname(key), body)
    for h in heads.values(): h["head"] = re.sub(r"\{\{V:([\w.]+)\}\}", lambda m: vers[m.group(1)], h["head"])
    put(out / "snippet/tsk-site.php", php(heads, vers))
    put(out / "snippet/cf7-form.txt", cf7_form())
    man = {}; must(set(NEW) <= set(IMG), f"差し替えの元の写真が使われていない：{set(NEW) - set(IMG)}"); full = {IMG[k]: v for k, v in NEW.items() if "://" in v}
    for src, name in sorted(IMG.items(), key=lambda t: t[1]): b = (R / src).read_bytes(); (out / "media" / name).write_bytes(b); man[name] = {"from": src, "ver": bp.ver(b), "kb": round(len(b) / 1024)}
    put(out / "media.json", json.dumps(man, ensure_ascii=False, indent=1) + "\n")
    put(out / "heads.json", json.dumps(heads, ensure_ascii=False, indent=1) + "\n")
    print(f"wp-site/ ページ {len(heads)}、写真 {len(man)}枚（{sum(m['kb'] for m in man.values()) // 1024}MB）、CSS {[len((T / (k + '.css')).read_bytes()) // 1024 for k in ('top', 'sub')]}KB")
    if o.out:   # アドレスを埋めた「貼るだけの形」
        to = (R / o.out).resolve(); must(to != out and out not in to.parents and to not in out.parents, "--out は wp-site/ の外に")
        slash = lambda u: u.rstrip("/") + "/"
        for f in [*sorted((out / "pages").rglob("*.html")), out / "snippet/tsk-site.php", out / "snippet/cf7-form.txt", out / "heads.json"]:
            s = re.sub(r"\{\{IMG:([\w.-]+)\}\}", lambda m: full.get(m.group(1), slash(o.media_base) + m.group(1)), f.read_text(encoding="utf-8")).replace("{{ASSETS}}", slash(o.assets_base)).replace("{{CF7}}", o.cf7); must("{{" not in s, f"{f.name} に印が残る")
            t = to / f.relative_to(out); t.parent.mkdir(parents=True, exist_ok=True); put(t, s)
        print("貼るだけの形：", to)
        if any(re.search("公開する日を入れ|date to be added on publication", re.sub(r"<[^>]+>", "", f.read_text(encoding="utf-8"))) for f in (to / "pages").glob("*/privacy.html")): print("注意：プライバシーポリシーの制定日が、まだ仮の文のまま（公開の前に tools/privacy_content.json を直して作り直す）")

def css_wp_free(s):
    """assets/wp/wp.css は、強さを自分で書いてあるので、余白だけ取る"""
    return re.sub(r"\s*([{};,>])\s*", r"\1", re.sub(r"\s+", " ", s)).replace(";}", "}").strip()

if __name__ == "__main__": main()
