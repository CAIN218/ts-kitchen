"""たかちゃん（お店）に見せているページ warm-c/ を、確認用デモ demo/ と同じ内容にする。yuga の OK が出た時だけ動かす： python tools/share.py
- demo/ を作り直しても、これを動かすまで warm-c/ は変わらない。CSS・JS・フォントとメニュー画像も写し（assets/pub-share/）を使う
- 前に見せていた demo.html・new.html は、トップへの案内だけ残す（リンク切れにしない）
warm-c/ と assets/pub-share/ は手で直さない（2026-12-23）"""
import re, shutil
from pathlib import Path

R = Path(__file__).resolve().parent.parent
D, W, P, S = R / "demo", R / "warm-c", R / "assets" / "pub-demo", R / "assets" / "pub-share"

def move(t):   # 読み込み先を、写しのほうに替える
    return t.replace("assets/pub-demo/", "assets/pub-share/").replace("assets/img/menu/", "assets/pub-share/menu/")

def main():
    pages = sorted(D.rglob("index.html"))
    if len(pages) != 20: raise SystemExit(f"share: demo/ が {len(pages)} ページ（20 のはず）。先に tools/build_demo.py")
    for d in (W, S): shutil.rmtree(d, ignore_errors=True)
    shutil.copytree(P, S, ignore=shutil.ignore_patterns("chars-*.json", "fonts-top.css", "fonts-sub.css"))
    shutil.copytree(R / "assets/img/menu", S / "menu", ignore=shutil.ignore_patterns("menu.json"))
    for f in [*S.glob("*.css"), *S.glob("*.js")]: f.write_bytes(move(f.read_bytes().decode("utf-8")).encode("utf-8"))
    for f in pages:
        o = W / f.relative_to(D); o.parent.mkdir(parents=True, exist_ok=True); o.write_bytes(move(f.read_bytes().decode("utf-8")).encode("utf-8"))
    for lang, d in (("ja", W), ("en", W / "en")):
        for n in ("demo.html", "new.html"):
            (d / n).write_text(f'<!doctype html>\n<html lang="{lang}">\n<head>\n<meta charset="utf-8">\n<meta name="robots" content="noindex, nofollow">\n<title>Gluten Free T\'s Kitchen</title>\n<meta http-equiv="refresh" content="0; url=./">\n<script>location.replace("./"+location.search+location.hash)</script>\n</head>\n<body><p><a href="./">Gluten Free T\'s Kitchen</a></p></body>\n</html>\n', encoding="utf-8", newline="\n")
    # 写しを使うページが、写しの元（作業中のファイル）を読んでいないか・読み込み先が全部あるか
    for f in [*W.rglob("*.html"), *S.glob("*.css"), *S.glob("*.js")]:
        t = f.read_text(encoding="utf-8")
        if "pub-demo" in t or "assets/img/menu/" in t: raise SystemExit(f"share: {f} に作業中のファイルへの参照が残っている")
        if f.suffix == ".html":
            for u in set(re.findall(r'(?:href|src)="((?:\.\./)+(?:assets|src)/[^"?#]+)', t)):
                if not (f.parent / u).resolve().exists(): raise SystemExit(f"share: {f} の {u} がない")
    print("warm-c/", len(pages), "ページ。assets/pub-share/", sum(x.stat().st_size for x in S.rglob("*") if x.is_file()) // 1024, "KB")

if __name__ == "__main__": main()
