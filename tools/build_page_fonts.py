"""トップの公開用フォント：このページで使っている文字だけを1つにまとめる（assets/pub/fonts/ と assets/pub/fonts.css）。
使い方：python tools/build_page_fonts.py <元のフォント（Zen*.ttf）のフォルダ>   先に node tools/page_assets.js で文字の一覧を作る
必要なもの：pip install fonttools brotli（文章を大きく変えた時だけ。ふだんのビルドには要らない）
ここに無い文字が後から増えても、assets/fonts/ の全体のフォントが自動で読まれるので表示は崩れない（少し遅くなるだけ）。"""
import json, re, sys, shutil, tempfile
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

R = Path(__file__).resolve().parent.parent
SRC, P = Path(sys.argv[1]), R / "assets" / "pub"
OUT = Path(tempfile.mkdtemp())   # 全部できてから assets/pub/fonts に入れ替える（途中で止まっても今のフォントは消えない）
FILES = {"Zen Old Mincho|500": "ZenOldMincho-Medium", "Zen Old Mincho|700": "ZenOldMincho-Bold",
         "Zen Kaku Gothic New|400": "ZenKakuGothicNew-Regular", "Zen Kaku Gothic New|500": "ZenKakuGothicNew-Medium", "Zen Kaku Gothic New|700": "ZenKakuGothicNew-Bold"}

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

chars = json.loads((P / "chars.json").read_text(encoding="utf-8"))
css = "/* tools/build_page_fonts.py が作る。手で直さない */\n"
for key, file in FILES.items():
    fam, w = key.split("|"); ttf = SRC / f"{file}.ttf"; have = set(TTFont(ttf).getBestCmap())
    # 半角の英数字は Figtree / Fraunces が先に使われるので入れない
    need = {l: {ord(c) for c in chars[l].get(key, "") if ord(c) > 0x7E} & have for l in ("ja", "en")}
    both, ja = need["en"], need["ja"] - need["en"]   # 英語ページでも使う記号は別にして、英語ページで日本語のフォントを読まない
    for tag, cps in (("ja", ja), ("sym", both)):
        if not cps: continue
        name = f"{file}-top-{tag}.woff2"; kb = cut(ttf, cps, name, ["*"]); print(name, len(cps), f"{kb}KB")
        css += f'@font-face{{font-family:"{fam}";font-style:normal;font-weight:{w};font-display:swap;src:url(fonts/{name}) format("woff2");unicode-range:{ranges(cps)}}}\n'
# 英字：基本の英数字と記号だけにする（太さの変化はそのまま使える）
base = (R / "assets" / "fonts.css").read_text(encoding="utf-8")
USED = {ord(c) for l in chars.values() for k in ("Figtree", "Fraunces") for c in l.get(k, "") if 0x7E < ord(c) < 0x2E80}
LAT = {*range(0x20, 0x7F), *USED, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026}
for fam in ("Figtree", "Fraunces"):
    faces = re.findall(r'@font-face\{font-family:"' + fam + r'";font-style:normal;font-weight:(\d+);font-display:swap;src:url\(fonts/([\w.-]+-latin-\d+\.woff2)\)', base)
    files = {f for _, f in faces}; 
    if len(files) != 1: raise SystemExit(f'{fam}: {faces}')
    src = R / "assets" / "fonts" / files.pop(); have = set(TTFont(src).getBestCmap()); name = f"{fam}-top.woff2"
    print(name, f"{src.stat().st_size // 1024}KB →", f"{cut(src, LAT & have, name, ['*'], (min(int(w) for w, _ in faces), max(int(w) for w, _ in faces)))}KB")
    for w, _ in faces: css += f'@font-face{{font-family:"{fam}";font-style:normal;font-weight:{w};font-display:swap;src:url(fonts/{name}) format("woff2");unicode-range:{ranges(LAT & have)}}}\n'
DST = P / "fonts"; DST.mkdir(parents=True, exist_ok=True)
for old in DST.glob("*.woff2"): old.unlink()
for new in OUT.glob("*.woff2"): shutil.copy(new, DST / new.name)
shutil.rmtree(OUT)
(P / "fonts.css").write_text(css, encoding="utf-8", newline="\n")
