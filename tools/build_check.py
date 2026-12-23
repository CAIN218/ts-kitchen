"""LINE の中でスクロールががくがくする原因を、実際のスマホで切り分けるための一時的なページ check/ を作る（2026-12-23）。
demo/about/ を材料に読むだけ。demo/・warm-c/ には何も書かない。原因が分かったら check/ とこのファイルを消す。

  python tools/build_check.py
"""
import re
from pathlib import Path
R = Path(__file__).resolve().parent.parent; O = R / "check"
src = (R / "demo/about/index.html").read_text(encoding="utf-8")
assert 'content="noindex, nofollow"' in src and src.count("</body>") == 1
src = re.sub(r'href="\.\./(?!\.\./)', 'href="../../demo/', src)   # ほかのページへのリンクはデモへ
tag = '<script src="../check.js" data-n="{}"></script></body>'
noscript = re.sub(r"<script\b.*?</script>", "", src, flags=re.S)
line = "これは、LINE の中のスクロールを確かめるための文章です。ふつうに読む時のように、上へ下へと動かしてください。"
plain = ('<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>スクロールの確認</title>'
         '<style>body{margin:0;padding:24px;font:16px/2 sans-serif;color:#1c2b45;background:#f3ebdc}</style></head><body>' + f"<p>{line * 3}</p>" * 40 + "</body></html>")
for n, page in enumerate((plain, src, src, noscript), 1):   # 1 文字だけ 2 そのまま 3 固定の部品なし 4 script なし
    d = O / str(n); d.mkdir(parents=True, exist_ok=True); (d / "index.html").write_text(page.replace("</body>", tag.format(n)), encoding="utf-8", newline="\n")
(O / "index.html").write_text('''<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>スクロールの確認</title>
<style>body{margin:0;padding:40px 24px;font:16px/1.9 sans-serif;color:#1c2b45;background:#f3ebdc}h1{font-size:22px;line-height:1.5;margin:0 0 16px}a{display:block;margin:32px 0;padding:16px;border-radius:999px;background:#1c2b45;color:#fff;text-align:center;text-decoration:none;font-weight:700}</style></head>
<body><h1>スクロールの確認</h1><p>LINE の中で、このまま開いてください。画面が4つ出ます。それぞれで、いつものように上下にスクロールしてください。スクロールを始めて10秒たつと、次へ進むボタンが出ます。</p><p>最後に出る結果の画面を、スクリーンショットで送ってください。測った数字を、このページが自動でどこかへ送ることはありません。</p>
<a href="1/" onclick="try{sessionStorage.removeItem('tkcheck')}catch(e){}window.name=''">はじめる</a></body></html>
''', encoding="utf-8", newline="\n")
print("check/ を作りました")
