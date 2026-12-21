"""サイトの文字（フォント）を assets/fonts/ と assets/fonts.css に作る。Google Fonts へ通信しないため（2026-12-21 yuga）。
使い方：python tools/build_fonts.py <元のフォントを置くフォルダ>
  - 元のフォント（すべて OFL）が無ければ Google Fonts の公式配布元からダウンロードする。
  - 日本語は、今のデモで使っている文字を1つにまとめた軽いファイル（core）と、残りの文字（r01〜）に分ける。
    文章を変えて新しい漢字が出ても、残りのファイルから自動で読まれるので表示は崩れない。大きく文章を変えたら作り直すと軽くなる。
必要なもの：pip install fonttools brotli（ふだんのビルドには要らない）
"""
import re, sys, urllib.request
from html import unescape
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

R = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]); SRC.mkdir(parents=True, exist_ok=True)
OUT = R / "assets" / "fonts"; OUT.mkdir(exist_ok=True)
RAW = "https://raw.githubusercontent.com/google/fonts/main/ofl/"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"}
JP = [("Zen Old Mincho", "zenoldmincho", "ZenOldMincho-Medium", 500), ("Zen Old Mincho", "zenoldmincho", "ZenOldMincho-Bold", 700),
      ("Zen Kaku Gothic New", "zenkakugothicnew", "ZenKakuGothicNew-Regular", 400), ("Zen Kaku Gothic New", "zenkakugothicnew", "ZenKakuGothicNew-Medium", 500),
      ("Zen Kaku Gothic New", "zenkakugothicnew", "ZenKakuGothicNew-Bold", 700)]
LATIN = "https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&display=swap"
CHUNK = 520

def get(url, path):
    if not path.exists():
        path.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read())
    return path

def used():
    t = "".join(re.sub(r"<style.*?</style>|<[^>]+>", " ", p.read_text(encoding="utf-8"), flags=re.S) for p in (R / "warm-c").rglob("*.html"))
    t += (R / "assets" / "warm-c.js").read_text(encoding="utf-8")
    kana = "".join(map(chr, [*range(0x20, 0x7F), *range(0x3000, 0x3030), *range(0x3041, 0x3100), *range(0xFF01, 0xFF5F)]))
    return {ord(c) for c in unescape(t) + kana if ord(c) >= 0x20}

def sjis():
    """JIS 第1・第2水準の漢字など"""
    out = []
    for a in [*range(0x81, 0xA0), *range(0xE0, 0xEB)]:
        for b in range(0x40, 0xFD):
            try: out.append(ord(bytes([a, b]).decode("cp932")))
            except (UnicodeDecodeError, TypeError): pass
    return out

def ranges(cps):
    s, out = sorted(cps), []
    for c in s:
        if out and c == out[-1][1] + 1: out[-1][1] = c
        else: out.append([c, c])
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in out)

def cut(ttf, cps, name):
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["*"]; o.hinting = False
    f = subset.load_font(str(ttf), o); s = subset.Subsetter(o); s.populate(unicodes=cps); s.subset(f)
    subset.save_font(f, str(OUT / name), o)

def face(fam, w, name, rng):
    return f'@font-face{{font-family:"{fam}";font-style:normal;font-weight:{w};font-display:swap;src:url(fonts/{name}) format("woff2");unicode-range:{rng}}}\n'

def main():
    css = "/* tools/build_fonts.py が作る。手で直さない。フォントはすべて SIL Open Font License（assets/fonts/OFL-*.txt） */\n"
    for fam, d, file, w in JP:
        ttf = get(f"{RAW}{d}/{file}.ttf", SRC / f"{file}.ttf")
        get(f"{RAW}{d}/OFL.txt", OUT / f"OFL-{d}.txt")
        have = set(TTFont(ttf).getBestCmap()); core = used() & have
        rest = sorted({c for c in sjis() if c in have} - core)
        # 後に書いた @font-face が優先されるので、予備（r01〜）を先、core を最後に置く。予備の範囲は「ここからここまで」と短く書ける
        for i, cps in [*enumerate((rest[k:k + CHUNK] for k in range(0, len(rest), CHUNK)), 1), (0, core)]:
            name = f"{file}-{'core' if i == 0 else f'r{i:02d}'}.woff2"
            cut(ttf, cps, name); css += face(fam, w, name, ranges(cps) if i == 0 else f"U+{cps[0]:X}-{cps[-1]:X}")
        print(file, "core", len(core), f"{(OUT / f'{file}-core.woff2').stat().st_size // 1024}KB", "rest", len(rest))
    gf = urllib.request.urlopen(urllib.request.Request(LATIN, headers=UA), timeout=60).read().decode()
    blocks, seen = re.findall(r"/\* ([\w-]+) \*/\s*@font-face \{(.*?)\}", gf, re.S), {}
    assert blocks, "latin css"
    for sub, b in blocks:
        fam = re.search(r"font-family: '([^']+)'", b).group(1); w = re.search(r"font-weight: (\d+)", b).group(1)
        url = re.search(r"url\((https://fonts\.gstatic\.com/[^)]+\.woff2)\)", b).group(1); rng = re.search(r"unicode-range: ([^;]+);", b).group(1)
        if url not in seen:
            n = f"{fam}-{sub}" + ("" if not any(v.startswith(f"{fam}-{sub}") for v in seen.values()) else f"-{w}") + ".woff2"
            (OUT / n).write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()); seen[url] = n
        css += face(fam, w, seen[url], rng.replace(" ", ""))
    for d in ("figtree", "fraunces"): get(f"{RAW}{d}/OFL.txt", OUT / f"OFL-{d}.txt")
    (R / "assets" / "fonts.css").write_text(css, encoding="utf-8", newline="\n")

main()
