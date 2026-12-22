"""たかちゃん（お店）に見せているページ warm-c/ を、確認用デモ demo/ と同じ内容にする。yuga の OK が出た時だけ動かす： python tools/share.py
- demo/ を作り直しても、これを動かすまで warm-c/ は変わらない。CSS・JS・フォントとメニュー画像も写し（assets/pub-share/）を使う
- 前に見せていた demo.html・new.html は、トップへの案内だけ残す（リンク切れにしない）
warm-c/ と assets/pub-share/ は手で直さない（2026-12-23）"""
import os, re, shutil
from pathlib import Path

R = Path(__file__).resolve().parent.parent
D, W, P, S = R / "demo", R / "warm-c", R / "assets" / "pub-demo", R / "assets" / "pub-share"

def move(t):   # 読み込み先を、写しのほうに替える
    return t.replace("assets/pub-demo/", "assets/pub-share/").replace("assets/img/menu/", "assets/pub-share/menu/")

def main():
    pages = sorted(D.rglob("index.html"))
    if len(pages) != 20: raise SystemExit(f"share: demo/ が {len(pages)} ページ（20 のはず）。先に tools/build_demo.py")
    # 一時フォルダに作って確かめてから入れ替える（途中で失敗しても、今のページは消えない）
    T = R / ".share-new"; w, s = T / "warm-c", T / "pub-share"
    if (T / "old").exists() and any((T / "old").iterdir()): raise SystemExit("share: 前回の入れ替えが途中で止まり、前の版が .share-new/old/ に残っている。warm-c/ と assets/pub-share/ に戻してから、もう一度")
    if T.exists(): shutil.rmtree(T)
    shutil.copytree(P, s, ignore=shutil.ignore_patterns("chars-*.json", "fonts-top.css", "fonts-sub.css"))
    shutil.copytree(R / "assets/img/menu", s / "menu", ignore=shutil.ignore_patterns("menu.json"))
    for f in [*s.glob("*.css"), *s.glob("*.js")]: f.write_bytes(move(f.read_bytes().decode("utf-8")).encode("utf-8"))
    for f in pages:
        o = w / f.relative_to(D); o.parent.mkdir(parents=True, exist_ok=True); o.write_bytes(move(f.read_bytes().decode("utf-8")).encode("utf-8"))
    for lang, d in (("ja", w), ("en", w / "en")):
        for n in ("demo.html", "new.html"):
            (d / n).write_text(f'<!doctype html>\n<html lang="{lang}">\n<head>\n<meta charset="utf-8">\n<meta name="robots" content="noindex, nofollow">\n<title>Gluten Free T\'s Kitchen</title>\n<meta http-equiv="refresh" content="0; url=./">\n<script>location.replace("./"+location.search+location.hash)</script>\n</head>\n<body><p><a href="./">Gluten Free T\'s Kitchen</a></p></body>\n</html>\n', encoding="utf-8", newline="\n")
    check(w, s)
    old = T / "old"; old.mkdir(); done = []
    try:
        for new, now in ((s, S), (w, W)):
            if now.exists(): now.rename(old / now.name); done.append((old / now.name, now))
            new.rename(now)
    except OSError:
        for back, now in done:   # 前の版に戻す
            if now.exists(): shutil.rmtree(now)
            back.rename(now)
        raise
    shutil.rmtree(T)
    print("warm-c/", len(pages), "ページ。assets/pub-share/", sum(x.stat().st_size for x in S.rglob("*") if x.is_file()) // 1024, "KB")

def check(w, s):
    """作業中のファイルを読んでいないか、読み込み先（画像の srcset、CSS の中のフォントと画像も）が全部あるか"""
    def there(page_dir, u):   # 置いたあとの場所で見て、写しの中のものは一時フォルダで確かめる
        f = Path(os.path.normpath(page_dir / u.split("?")[0].split("#")[0]))
        return (s / f.relative_to(S) if f.is_relative_to(S) else f).exists()
    n = 0
    for f in [*w.rglob("*.html"), *s.glob("*.css"), *s.glob("*.js")]:
        t = f.read_text(encoding="utf-8")
        if "pub-demo" in t or "assets/img/menu/" in t: raise SystemExit(f"share: {f.name} に作業中のファイルへの参照が残っている")
        at = (W / f.relative_to(w) if f.is_relative_to(w) else S / f.relative_to(s)).parent
        if f.suffix == ".html":
            us = re.findall(r'(?:href|src)="((?:\.\./)+(?:assets|src)/[^"]+)"', t) + [x.split()[0] for v in re.findall(r'srcset="([^"]+)"', t) for x in v.split(",")]
        elif f.suffix == ".css": us = [u.strip("\"'") for u in re.findall(r"url\(([^)]+)\)", t) if not u.strip("\"'").startswith(("data:", "#", "http"))]
        else: us = []
        for u in set(us):
            n += 1
            if not there(at, u): raise SystemExit(f"share: {f.relative_to(w if f.is_relative_to(w) else s)} の {u} がない")
    print("読み込み先", n, "か所を確認")

if __name__ == "__main__": main()
