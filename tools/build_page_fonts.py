"""トップの公開用フォント：このページで使っている文字だけを1つにまとめる（assets/pub/fonts/ と assets/pub/fonts.css）。
ふだんは手で動かさない：build_public.py が、このページに新しい文字が増えたのを見つけた時に自動で動かす。
元のフォント（OFL）は .fonts-src/ に置く（git には入れない）。無ければ公式の配布元の決まった版から取り、中身を照合してから使う。
必要なもの：pip install -r tools/requirements.txt
ここに無い文字がページに出ても（WordPress の管理画面で直した時など）、assets/fonts/ の全体のフォントから読まれるので同じ書体で出る。"""
import hashlib, json, os, re, sys, shutil, tempfile, urllib.request
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

R = Path(__file__).resolve().parent.parent
SRC, P = R / ".fonts-src", R / os.environ.get("TK_DIR", "assets/pub")
SET = os.environ.get("TK_SET", ""); TAG, SUF = SET or "top", f"-{SET}" if SET else ""   # 確認用デモ（build_demo.py）から呼ぶ時の、ページの組の名前
OUT = Path(tempfile.mkdtemp())   # 全部できてから assets/pub/fonts に入れ替える（途中で止まっても今のフォントは消えない）
FILES = {"Zen Old Mincho|500": "ZenOldMincho-Medium", "Zen Old Mincho|700": "ZenOldMincho-Bold",
         "Zen Kaku Gothic New|400": "ZenKakuGothicNew-Regular", "Zen Kaku Gothic New|500": "ZenKakuGothicNew-Medium", "Zen Kaku Gothic New|700": "ZenKakuGothicNew-Bold"}

RAW = "https://raw.githubusercontent.com/google/fonts/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/"
SHA = {"ZenOldMincho-Medium": "e60c7961e5110d0f08f902de43fe60865f1538845ff2092c779837257efac3bf",
       "ZenOldMincho-Bold": "d6b95c1ff45c8dac153d28961e4c37d7d03b648330c71f884d124dc652a13c0d",
       "ZenKakuGothicNew-Regular": "b840cd07a67d89cacca44249ae49aa99ee7640eb5ce623be8d8983d6aabac801",
       "ZenKakuGothicNew-Medium": "651a3f7280b7f36262601ee76d8388a8dc4372dcc67aff025a608939a562b525",
       "ZenKakuGothicNew-Bold": "0081cedabc4921982fcd061f845a005664ac7fb642af2dd34b4007bc63ccd235"}

def source(name):
    """元のフォント。照合が合わないものは使わない"""
    p = SRC / f"{name}.ttf"
    if not p.exists():
        SRC.mkdir(exist_ok=True); print("元のフォントを取得:", name)
        d = urllib.request.urlopen(RAW + name.split("-")[0].lower() + f"/{name}.ttf", timeout=60).read()
        if hashlib.sha256(d).hexdigest() != SHA[name]: raise SystemExit(f"build_page_fonts: {name} の中身が決めた版と違う")
        p.write_bytes(d)
    if hashlib.sha256(p.read_bytes()).hexdigest() != SHA[name]: raise SystemExit(f"build_page_fonts: {p} が壊れている。消してやり直す")
    return p

def ranges(cps):
    out = []
    for c in sorted(cps):
        if out and c == out[-1][1] + 1: out[-1][1] = c
        else: out.append([c, c])
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in out)

def cut(src, cps, name, features, wght=None):
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = features; o.hinting = False
    f = subset.load_font(str(src), o)
    if wght: f = instancer.instantiateVariableFont(f, {'wght': wght}, inplace=True)   # 使う太さの範囲だけ残す
    s = subset.Subsetter(o); s.populate(unicodes=cps); s.subset(f); subset.save_font(f, str(OUT / name), o)
    return (OUT / name).stat().st_size // 1024

chars = json.loads((P / f"chars{SUF}.json").read_text(encoding="utf-8")); chars.pop("_page", None)
FIRST = {ord(c) for c in Path(os.environ["TK_FIRST"]).read_text(encoding="utf-8")} if os.environ.get("TK_FIRST") else set()   # 先に読む文字（それ以外は別のファイルに）
css = "/* tools/build_page_fonts.py が作る。手で直さない */\n"
for key, file in FILES.items():
    fam, w = key.split("|"); ttf = source(file); have = set(TTFont(ttf).getBestCmap())
    none = {c for l in ("ja", "en") for c in chars[l].get(key, "") if ord(c) > 0x7E and ord(c) not in have}
    if none: print(f"  {file} に無い文字（端末の書体か英字の書体で出る）:", "".join(sorted(none)))
    # 半角の英数字は Figtree / Fraunces が先に使われるので入れない
    need = {l: {ord(c) for c in chars[l].get(key, "") if ord(c) > 0x7E} & have for l in ("ja", "en")}
    both, ja = need["en"], need["ja"] - need["en"]   # 英語ページでも使う記号は別にして、英語ページで日本語のフォントを読まない
    parts = (("ja", ja & FIRST), ("more", ja - FIRST), ("sym", both)) if FIRST else (("ja", ja), ("sym", both))
    for tag, cps in parts:
        if not cps: continue
        name = f"{file}-{TAG}-{tag}.woff2"; kb = cut(ttf, cps, name, ["*"]); print(name, len(cps), f"{kb}KB")
        css += f'@font-face{{font-family:"{fam}";font-style:normal;font-weight:{w};font-display:swap;src:url(fonts/{name}) format("woff2");unicode-range:{ranges(cps)}}}\n'
# 英字：基本の英数字と記号だけにする（太さの変化はそのまま使える）
base = (R / "assets" / "fonts.css").read_text(encoding="utf-8")
USED = {ord(c) for l in chars.values() for k in ("Figtree", "Fraunces") for c in l.get(k, "") if 0x7E < ord(c) < 0x2E80}
LAT = {*range(0x20, 0x7F), *USED, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026}
for fam in ("Figtree", "Fraunces"):
    faces = re.findall(r'@font-face\{font-family:"' + fam + r'";font-style:normal;font-weight:(\d+);font-display:swap;src:url\(fonts/([\w.-]+-latin-\d+\.woff2)\)', base)
    files = {f for _, f in faces}; 
    if len(files) != 1: raise SystemExit(f'{fam}: {faces}')
    src = R / "assets" / "fonts" / files.pop(); have = set(TTFont(src).getBestCmap()); name = f"{fam}-{TAG}.woff2"
    print(name, f"{src.stat().st_size // 1024}KB →", f"{cut(src, LAT & have, name, ['*'], (min(int(w) for w, _ in faces), max(int(w) for w, _ in faces)))}KB")
    for w, _ in faces: css += f'@font-face{{font-family:"{fam}";font-style:normal;font-weight:{w};font-display:swap;src:url(fonts/{name}) format("woff2");unicode-range:{ranges(LAT & have)}}}\n'
DST = P / "fonts"; DST.mkdir(parents=True, exist_ok=True)
for old in DST.glob(f"*-{TAG}*.woff2"): old.unlink()
for new in OUT.glob("*.woff2"): shutil.copy(new, DST / new.name)
shutil.rmtree(OUT)
(P / f"fonts{SUF}.css").write_text(css, encoding="utf-8", newline="\n")
