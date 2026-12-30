"""wp-site/tsk/（CSS・JS・フォント）を、WordPress の管理画面から入れられる zip にする： python tools/build_wp_plugin.py （先に tools/build_wp_site.py）
中身はファイルを置くだけのプラグインで、PHP の処理は入れない（説明の文は 2026-12-31 に入れたものと同じ）。中身を変えて入れ直す時は Version を上げる。できるもの：wp-site/tsk-assets.zip"""
import zipfile
from pathlib import Path

R = Path(__file__).resolve().parent.parent; T, O = R / "wp-site/tsk", R / "wp-site/tsk-assets.zip"
PHP = """<?php
/**
 * Plugin Name: 【消さないでください】新しいサイトのデザイン用ファイル
 * Description: 新しいサイトの見た目に使うファイル（CSS・JS・文字の形）を置いてあるだけのプラグインです。動くプログラムは入っていません。停止・削除すると、サイトの見た目が崩れます。
 * Version: 1.0.1
 * Author: Gluten Free T's Kitchen
 * Update URI: false
 */
"""
need = [T / n for n in ("top.css", "top.js", "sub.css", "sub.js", "fonts-rest.css")]
if any(not f.is_file() or not f.stat().st_size for f in need): raise SystemExit("CSS・JS が足りない。先に tools/build_wp_site.py")
files = sorted(f for f in T.rglob("*") if f.is_file())
if len(files) < 100 or any(not f.stat().st_size or f.suffix not in {".css", ".js", ".woff2", ".webp", ".jpg", ".png", ".svg", ".txt"} for f in files): raise SystemExit("入れてよいファイルか、空でないか確かめる： " + str({f.suffix for f in files}))
with zipfile.ZipFile(O, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("tsk-assets/tsk-assets.php", PHP)
    for f in files: z.write(f, "tsk-assets/" + f.relative_to(T).as_posix())
print(f"wp-site/tsk-assets.zip ファイル {len(files)}＋1、{O.stat().st_size/1e6:.1f}MB")
