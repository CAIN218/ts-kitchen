"""トップの公開用ビルド：開発用に分かれた CSS・JS を、このページで使う分だけまとめて assets/pub/ に出す。
元のファイル（src/・assets/*.css・*.js）は今まで通り分けたまま直す。ここで作ったものは手で直さない。
 - CSS：読み込む順番はそのまま。このページ（日英）と JS に出てこないクラス・別の案（data-fv など）の指定だけを外し、余白とコメントを取る
 - JS：順番はそのまま1つにし、HTML の読み込みを止めない（defer）
 - フォント：このページの文字だけのもの（assets/pub/fonts.css）を優先し、無い文字は全体のフォントから読む
 - 画像：assets/pub/img.json にある小さい版を srcset に足す。画面に出ない画像は外す
ファイル名の後ろの ?v= は中身から決まるので、中身が変わった時だけ読み直される（長く保存させてよい）"""
import hashlib, json, os, re, subprocess, sys
from pathlib import Path

R = Path(__file__).resolve().parent.parent
P = R / "assets" / "pub"
# トップで動くものだけ。form.js（デモのフォーム）・renew5/6.js（書籍、コンサル、画像の拡大）・warm.js（別の案）はトップでは何もしない
JS = ["assets/speed.js", "src/script.js", "assets/renew.js", "assets/renew2.js", "assets/renew4.js", "assets/renew14.js", "assets/warm-c.js"]
# <html> の印。別の案の指定（data-fv="1" など）を外す時に使う
ROOT = {"data-mode": "renew14", "data-accent": "orange", "data-hero": "a", "data-bg": "b", "data-fv": "8"}

# top.js が届かなかった時は、script の無い時と同じ表示にする（見出しとボタンは最初から見え、読まない写真の枠は出さない）
FAIL = "document.documentElement.classList.remove('js','fv-wait')"

# CSS の中の画像を、小さい版に置き換える（店舗一覧の小さな写真とロゴ）
CSS_IMG = {"src/images/harajuku.jpg": "assets/pub/img/harajuku-480.webp", "src/images/logo.png": "assets/pub/img/logo-200.webp"}

def must(ok, what="HTML の形が変わったので、置き換えの条件を見直す"):
    """思った形でなければ、途中のものを出さずに止める（python -O でも効く）"""
    if not ok: raise SystemExit(f"build_public: {what}")

def refresh(src, css_files, js):
    """写真か文章が変わっていたら、小さい写真・文字の一覧・フォントを自動で作り直す（変わっていなければ何もしない）。
    道具（node の playwright、fonttools）が無い時は止まる。TK_FONTS=skip を付けると飛ばせる（足りない文字は全体のフォントから出る。写真の作り直しは飛ばさない）"""
    def load(f):
        try: return json.loads((P / f).read_text(encoding="utf-8"))
        except (OSError, ValueError): return {}
    def made(f): return (P / f).exists() and (P / f).stat().st_size > 500   # 途中で切れた空のファイルも作り直す
    man, old, cf = load("img.json"), load("chars.json"), P / "chars.json"
    # 元の写真・小さい版のどれかが無い、中身が違う、または JOBS（作る大きさの一覧）が変わった
    jobs = ver(re.search(r"const JOBS = \[.*?\n\];", (R / "tools/page_assets.js").read_text(encoding="utf-8"), re.S).group(0).encode("utf-8"))
    photos = [k for k, v in man.items() if not (R / k).exists() or v.get("hash") != ver((R / k).read_bytes()) or not all(made(f) for _, f in v["v"])]
    if not man or old.get("_jobs") != jobs: photos = photos or ["写真の一覧"]
    css = (P / "fonts.css").read_text(encoding="utf-8") if (P / "fonts.css").exists() else ""
    faces = re.findall(r"url\((fonts/[^)]+)\)", css); ready = bool(faces) and all(made(f) for f in faces)
    look = "".join(re.sub(r"\?v=[0-9a-z]+", "", x) for _, _, x in src) + "".join((R / f).read_text(encoding="utf-8") for f in css_files) + js
    mark = ver(look.encode("utf-8"))
    skip = os.environ.get("TK_FONTS") == "skip"
    if not photos and (skip or (ready and old.get("_page") == mark)): return
    def run(*cmd, need):
        try: subprocess.run(cmd, cwd=R, check=True)
        except (OSError, subprocess.CalledProcessError) as e: raise SystemExit(f"build_public: {' '.join(map(str, cmd))} が動かない（{e}）。{need}")
    print("public: ページが変わったので、使っている文字を調べ直す" + (f"。写真も作り直す: {photos}" if photos else ""))
    try:
        run("node", "tools/page_assets.js", *([] if photos else ["--chars"]), need="npm install --no-save playwright が要る")
        new = json.loads(cf.read_text(encoding="utf-8"))
        more = {f"{l} {k}": "".join(sorted(set(t) - set(old.get(l, {}).get(k, "")))) for l in ("ja", "en") for k, t in new[l].items()}
        more = {k: t for k, t in more.items() if t}
        if skip: print("public: フォントの作り直しを飛ばした"); new, mark = old, old.get("_page")
        elif more or not ready:
            print("public: 増えた文字", more)
            run(sys.executable, "tools/build_page_fonts.py", need="pip install -r tools/requirements.txt が要る")
        else: new = old   # 減っただけなら、今のフォントのままでよい
    except BaseException:
        if old: cf.write_text(json.dumps(old, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
        raise
    cf.write_text(json.dumps({**new, "_page": mark, "_jobs": jobs}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")

# ---------- CSS ----------
def strip_comments(s):
    return re.sub(r'("(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\')|/\*.*?\*/', lambda m: m.group(1) or "", s, flags=re.S)

def blocks(s):
    """上から順に (前置き, 中身 または None) に分ける"""
    i, start, n = 0, 0, len(s)
    while i < n:
        c = s[i]
        if c in "\"'":
            j = i + 1
            while s[j] != c: j += 2 if s[j] == "\\" else 1
            i = j + 1; continue
        if c == ";":
            if s[start:i].strip(): yield s[start:i].strip(), None
            i += 1; start = i; continue
        if c == "{":
            head, d, j = s[start:i].strip(), 1, i + 1
            while d:
                if s[j] in "\"'":
                    q = s[j]; j += 1
                    while s[j] != q: j += 2 if s[j] == "\\" else 1
                elif s[j] == "{": d += 1
                elif s[j] == "}": d -= 1
                j += 1
            yield head, s[i + 1:j - 1]; i = start = j; continue
        i += 1
    must(not s[start:].strip(), s[start:][:80])

def split(s, sep=","):
    out, d, q, cur = [], 0, "", ""
    for c in s:
        if q: q = "" if c == q else q
        elif c in "\"'": q = c
        elif c in "([": d += 1
        elif c in ")]": d -= 1
        if c == sep and not d and not q: out.append(cur); cur = ""
        else: cur += c
    return out + [cur]

class Words:
    def __init__(self, pages, js):
        # JS は、文字列の中に出てくる言葉だけを見る（コメントと変数名、「.名前」で探しているだけのものは数えない）
        html = "\n".join(pages); js = strip_comments(js); lit = " ".join(a or b for a, b in re.findall(r"'((?:\\.|[^'\\\n])*)'|\"((?:\\.|[^\"\\\n])*)\"", js))
        self.js = set(re.findall(r"(?<![.#\w-])[A-Za-z_][\w-]*", lit)); made = set(re.findall(r"createElement\('(\w+)'\)", js)) | set(re.findall(r"<(\w+)", lit))
        self.cls = {c for v in re.findall(r'\bclass="([^"]*)"', html) for c in v.split()} | self.js | {"js", "fv-wait", "cv-later"}   # 後ろの3つは <head> の script が付ける
        self.ids = set(re.findall(r'\bid="([^"]*)"', html)) | self.js
        self.tags = {t.lower() for t in re.findall(r"<([a-zA-Z][\w-]*)", html)} | made | {"html", "body"}
        self.attrs = set(re.findall(r"[\s\"]([a-z][\w-]*)(?==|[\s>])", html)) | self.js | {"hidden", "open", "disabled", "tabindex", "style"}
        roots = [dict(re.findall(r'([\w-]+)="([^"]*)"', re.search(r"<html ([^>]*)>", p).group(1))) for p in pages]
        self.fixed = {k: {r.get(k) for r in roots} for k in ("data-warm", "data-stores", "data-acc", "data-new", "data-fb")}
        self.fixed.update({k: {v} for k, v in ROOT.items()})
        self.fixed["data-page"] = set(re.findall(r'<body [^>]*?data-page="([^"]*)"', html))

    def possible(self, sel):
        """このセレクタが、このページで当たる可能性があるか。迷ったら残す"""
        s = sel; m = re.search(r":(not|is|where|has|nth-[\w-]+|lang|dir)\(", s)
        while m:
            d, j = 1, m.end()
            while d: d += {"(": 1, ")": -1}.get(s[j], 0); j += 1
            inner = s[m.end():j - 1]
            if m.group(1) in ("is", "where", "has") and not any(self.possible(o) for o in split(inner)): return False
            s = s[:m.start()] + s[j:]; m = re.search(r":(not|is|where|has|nth-[\w-]+|lang|dir)\(", s)
        for name, op, val in re.findall(r"\[\s*([\w-]+)\s*(?:([~|^$*]?=)\s*[\"']?([^\"'\]]*)[\"']?\s*[is]?)?\]", s):
            if name in self.fixed:
                if op == "=" and val not in self.fixed[name]: return False
                if not op and self.fixed[name] == {None}: return False
            elif name not in self.attrs: return False
        s = re.sub(r"\[[^\]]*\]", "", s); s = re.sub(r"::?[\w-]+(\([^)]*\))?", "", s)
        if any(c not in self.cls for c in re.findall(r"\.(-?[A-Za-z_][\w-]*)", s)): return False
        if any(i not in self.ids for i in re.findall(r"#(-?[A-Za-z_][\w-]*)", s)): return False
        return all(t.lower() in self.tags for t in re.findall(r"(?:^|[\s>+~])([A-Za-z][\w-]*)", s))

def squeeze(s):
    """余白を詰める（文字列の中と calc() の中の空白は変えない）"""
    out = []
    for part in re.split(r'("(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\')', s):
        if part[:1] in "\"'" and part: out.append(part); continue
        part = re.sub(r"\s+", " ", part); out.append(re.sub(r"\s*([{};,])\s*", r"\1", part))
    return "".join(out).strip()

def shrink(s, w, stat):
    out = ""
    for head, body in blocks(s):
        if body is None: must(head.startswith("@charset"), head); continue
        if head.startswith(("@media", "@supports")):
            inner = shrink(body, w, stat)
            if inner: out += squeeze(head) + "{" + inner + "}"
        elif head.startswith("@"): out += squeeze(head) + "{" + squeeze(body).replace(";}", "}").rstrip(";") + "}"
        else:
            sel = [squeeze(x) for x in split(head)]; keep = [x for x in sel if w.possible(x)]
            stat[0] += len(sel); stat[1] += len(keep); b = re.sub(r"(^|;)\s*([\w-]+)\s*:\s*", r"\1\2:", squeeze(body)).rstrip(";")
            if keep and b: out += ",".join(keep) + "{" + b + "}"
    return out

def css_for(files, w):
    out, stat = "", [0, 0]
    for f in files:
        f = R / f; s = strip_comments(f.read_text(encoding="utf-8"))
        def url(m):
            u = m.group(2)
            if re.match(r"(https?:|data:|#)", u): return m.group(0)
            t = (f.parent / u.split("?")[0]).resolve(); k = t.relative_to(R).as_posix(); t = R / CSS_IMG.get(k, k); must(t.exists(), (f.name, u))
            return f'url("{Path(*[".."] * 2, *t.relative_to(R).parts).as_posix()}")'
        out += shrink(re.sub(r"url\(\s*([\"']?)([^\"')]+)\1\s*\)", url, s), w, stat)
    # 使わない動き（@keyframes）を外す
    for name in set(re.findall(r"@keyframes ([\w-]+)", out)):
        rest = re.sub(r"@keyframes " + re.escape(name) + r"\{(?:[^{}]*\{[^{}]*\})*\}", "", out)
        if not re.search(r"(?<![\w-])" + re.escape(name) + r"(?![\w-])", rest): out = rest
    return out, stat

# ---------- HTML ----------
def ver(b): return hashlib.sha256(b).hexdigest()[:10]

SIZES = {  # 写真ごとの、画面に出る幅（枠に合わせて切る分も入れる）
    "slide": "(max-width:767px) 87vw, (max-width:1023px) 50vw, 420px",
    "bento": "(max-width:767px) 100vw, (max-width:1023px) 90vw, 630px",
    "shop-basket": "(max-width:767px) 90vw, (max-width:1023px) 600px, 622px",
}

def html_for(x, up, man, css_tag, js_tag):
    def one(pat, rep):
        nonlocal x
        x, c = re.subn(pat, lambda m: rep(m) if callable(rep) else rep, x, flags=re.S); return c
    # 読み込み：<head> の CSS と、後から CSS を足していた script を1つに。印は <html> に直接付ける
    must(one(r'<link rel="stylesheet" href="[^"]*fonts\.css[^>]*>\s*<link rel="stylesheet" href="[^"]*src/style\.css[^>]*>\s*<script>.*?</script>\s*', css_tag) == 1)
    must(one(r'<link rel="stylesheet" href="(?!\.\./(?:\.\./)?assets/pub/)[^"]*\.css\?v=[^"]*">', "") == 4)
    must(one(r'<script>\(function\(\)\{var r=document\.documentElement,q=new URLSearchParams.*?</script>(?=</head>)', '<script>(function(){var c=document.documentElement.classList;c.add("js","fv-wait");/* 途中の場所を開いた時・戻ってきた時は、位置がずれないよう全部を先に配置する。Safari（今は overflow-anchor が無いことで見分ける）も：25以前は後回しにした所がページ内検索で見つからず、位置のずれも直してくれないため */var n=performance.getEntriesByType&&performance.getEntriesByType("navigation")[0];if(window.CSS&&CSS.supports("overflow-anchor","auto")&&!location.hash&&(!n||n.type==="navigate"))c.add("cv-later");setTimeout(function(){c.remove("fv-wait")},3000)})()</script>' + js_tag) == 1)
    must(one(r'\n?<script src="[^"]*src/script\.js[^"]*"></script>.*?(?=</body>)', "\n") == 1)
    x = x.replace("<html ", '<html class="lang-stable" ' + " ".join(f'{k}="{v}"' for k, v in ROOT.items()) + " ", 1)
    # 画面に出ない画像（別の案の写真、前の認証マーク）
    must(one(r'<div class="fv-pics" aria-hidden="true">.*?</div>\s*', "") == 1)
    must(one(r'<img class="fvx fvx-har"[^>]*>\s*|<img class="fvx-mark"[^>]*>\s*', "") == 2)
    must(one(r'<img src="https://glutenfree\.co\.jp/wp-content/uploads/2021/08/GIG1-1024x1024\.png"[^>]*>', "") == 1)
    # 画像の大きさの候補
    pub = up + "assets/pub/"
    def img(m):
        tag = m.group(0); src = re.search(r'\bsrc="([^"]+)"', tag).group(1); key = src.replace(up, "", 1)
        if key not in man or "srcset=" in tag: return tag
        o = man[key]; v = o["v"]
        if "/logo.png" in src:   # ロゴは34〜56pxで出るので、細かい画面の時だけ大きい方
            tag = tag.replace(f'src="{src}"', f'src="{pub}{v[0][1]}" srcset="{pub}{v[0][1]}, {pub}{v[1][1]} 2.4x"')
        elif len(v) == 1 and v[0][0] <= 540:   # 認証・人物：1枚で足りる
            tag = tag.replace(f'src="{src}"', f'src="{pub}{v[0][1]}"')
        else:
            name = "slide" if "data-car-img" in tag else Path(key).stem; must(name in SIZES, f"SIZES に {name} の幅を足す"); size = SIZES[name]
            cand = [(w, pub + f) for w, f in v if w > 480] + ([] if v[-1][0] >= o["w"] else [(o["w"], src)])
            tag = tag.replace(f'src="{src}"', f'src="{cand[-1][1]}" srcset="{", ".join(f"{u} {w}w" for w, u in cand)}" sizes="{size}"')
        if "loading=" not in tag and "/logo-" not in tag: tag = tag.replace("<img ", '<img loading="lazy" decoding="async" ', 1)
        return tag
    must(one(r"<img [^>]*>", img) > 10)
    v = man["assets/img/fv/food-sp-1649.webp"]["v"]; fv = up + "assets/img/fv/food-sp-"
    # スマホは写真が画面いっぱい（幅は画面の高さの約65%）。少しだけ小さめに伝えて、細かさ9割以上のまま軽い方を選ばせる
    new = f'srcset="{pub}{v[0][1]} {v[0][0]}w, {fv}1080.webp 1080w, {pub}{v[1][1]} {v[1][0]}w, {fv}1649.webp 1649w" sizes="max(100vw, 58vh)"'
    must(one(r'srcset="[^"]*food-sp-1080\.webp 1080w[^"]*" sizes="[^"]*"', new) == 1)
    # スライドの2枚目からは、近づいてから読む（speed.js）
    n = [0]
    def late(m):
        n[0] += 1
        if n[0] <= 1: return m.group(0)
        return re.sub(r' (src|srcset|sizes)="', r' data-\1="', m.group(0)) + "<noscript>" + m.group(0).replace(" data-car-img", "") + "</noscript>"   # script の無い環境では普通の写真を出す
    must(one(r"<img [^>]*data-car-img>", late) == 9)
    # 店舗一覧の小さな写真
    for n in ("roppongi", "ueno"):
        must(one(rf"url\('{re.escape(up)}assets/img/stores/{n}\.webp'\)", f"url('{pub}img/{n}-480.webp')") == 1)
    return x

def build(pages):
    """pages = [(ファイル, assets までの戻り方)]。日英で同じ CSS・JS を使う"""
    src = [(f, up, f.read_text(encoding="utf-8")) for f, up in pages]
    js = ("".join(f"/* {f} */\n{(R / f).read_text(encoding='utf-8').strip()}\n;" for f in JS)).encode("utf-8")
    head = src[0][2][:src[0][2].index("</head>")]
    files = [re.sub(r"^(\.\./)+", "", u) for u in re.findall(r'<link rel="stylesheet" href="([^"?]+\.css)', head)]
    files = [f for f in files if f != "assets/fonts.css"] + ["assets/speed.css"]
    refresh(src, files, js.decode("utf-8"))
    man = json.loads((P / "img.json").read_text(encoding="utf-8"))
    w = Words([x for _, _, x in src] + [html_for(x, up, man, "", "") for _, up, x in src], js.decode("utf-8"))
    css, stat = css_for(files, w)
    # フォント：このページの文字は最初に、全体のフォント（予備）の一覧は表示のあとに top.js から足す。同じ範囲なら後に書いた方が優先されるので、予備の範囲からこのページの文字を抜く必要はなく、先に差し込む
    mine = strip_comments((P / "fonts.css").read_text(encoding="utf-8")).replace("\n", "")
    rest = strip_comments((R / "assets/fonts.css").read_text(encoding="utf-8")).replace("url(fonts/", "url(../fonts/").replace("\n", "").encode("utf-8")
    # 日本語の書体から英数字の担当を外す（英字の書体を読んでいる途中に、念のため日本語の大きな書体まで読まれるため）
    rest = re.sub(rb'(font-family:"Zen [^}]*?unicode-range:)((?:U\+[01]?[0-9A-F]{2}(?:-[01]?[0-9A-F]{2})?,)+)', rb"\1", rest)
    (P / "fonts-rest.css").write_bytes(rest)
    js = js.replace(b"@@REST@@", b"fonts-rest.css?v=" + ver(rest).encode())
    css = (mine + css).encode("utf-8")
    (P / "top.css").write_bytes(css); (P / "top.js").write_bytes(js)
    for f, up, x in src:
        f.write_text(html_for(x, up, man, f'<link rel="stylesheet" href="{up}assets/pub/top.css?v={ver(css)}">', f'<script src="{up}assets/pub/top.js?v={ver(js)}" defer onerror="{FAIL}"></script>'), encoding="utf-8")
    print("public", len(files), "css →", len(css) // 1024, "KB, selectors", stat, "js", len(js) // 1024, "KB")
