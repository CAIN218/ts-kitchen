"""お知らせ：トップの最新3件、一覧ページ（warm-c/news/）、個別ページ（warm-c/news/<id>/）の中身を日英で作る。build_products_demo.py から呼ぶ。
内容は tools/news.json、見た目は assets/news.css、絞り込み・開閉・ページ切り替えは assets/news.js。JS が無い時は全件を開いた状態で読める。"""
import datetime, json, pathlib, re
from html import escape

ITEMS = json.loads((pathlib.Path(__file__).with_name("news.json")).read_text(encoding="utf-8"))["items"]
CATS = {"important": ("重要", "Important"), "menu": ("メニュー", "Menu"), "": ("お知らせ", "News")}
# 絞り込み（値, 日本語, 英語）。営業時間のことは「重要」に入れる。cat の無いものは「お知らせ」（2026-12-21 yuga）
TABS = (("all", "すべて", "All"), ("important", "重要", "Important"), ("menu", "メニュー", "Menu"), ("news", "お知らせ", "News"))
assert len({n["id"] for n in ITEMS}) == len(ITEMS), "news.json: id が重複"
for _n in ITEMS:
    assert re.fullmatch(r"\d{4}(-\d{2}(-\d{2})?)?", _n["date"]) and _n.get("cat", "menu") in CATS and re.fullmatch(r"[a-z0-9-]+", _n["id"]), _n["id"]
    assert _n["type"] in ("page", "open", "text") and (_n["type"] == "text") == (not (_n.get("body") or _n.get("links"))), _n["id"]
    assert _n["type"] != "page" or _n.get("body"), _n["id"]
    datetime.date.fromisoformat((_n["date"] + "-01-01")[:10])  # 2026-13-40 のような日付はここで止まる

def ordered():
    return sorted(ITEMS, key=lambda n: n["date"], reverse=True)

def _meta(n, i):
    # コメントは、文節の改行の印（tools/phrase.py）がバッジと題名の間に入らないようにする区切り
    return (f'<span class="nw-meta"><time datetime="{n["date"]}">{n["date"].replace("-", ".")}</time>'
            f'<span class="nw-cat is-{n.get("cat") or "news"}">{CATS[n.get("cat", "")][i]}</span></span><!--/-->')

def top(lang):
    i = int(lang == "en")
    li = ""
    for n in ordered()[:3]:
        row = f'{_meta(n, i)}<span class="nw-t" lang="{lang}">{escape(n[lang], quote=False)}</span>'
        href = {"page": f'news/{n["id"]}/', "open": f'news/#{n["id"]}'}.get(n["type"])
        li += f'<li><a class="nw-line" href="{href}">{row}</a></li>' if href else f'<li><span class="nw-line">{row}</span></li>'
    return (f'<section class="news" id="news" aria-labelledby="news-h"><div class="wrap"><h2 id="news-h"><span lang="{lang}">{("お知らせ", "News")[i]}</span></h2>'
            f'<div><ul class="nw-top">{li}</ul><p class="nw-more"><a href="news/"><span lang="{lang}">{("一覧を見る", "View All")[i]}</span><span class="nw-gt" aria-hidden="true">&gt;</span></a></p></div></div></section>\n')

def _href(page, reserve):
    return {"reserve": reserve, "menu-harajuku": "../menu/#harajuku", "contact": "../media/", "catering": "../media/?type=catering#contact"}.get(page) or f"../{page}/"

def _compare(c, lang):
    """前と後の比較表。セルは行の配列で、| の後ろは次の行に小さく出す。"""
    cell = lambda ls: "".join("<span>" + escape(a) + (f"<small>{escape(b)}</small>" if b else "") + "</span>" for a, _, b in (l.partition("|") for l in ls))
    head = "<td></td>" + "".join(f'<th scope="col">{escape(h)}</th>' for h in c["head"][1:])
    rows = "".join(f'<tr><th scope="row">{cell([d])}</th><td>{cell(x)}</td><td>{cell(y)}</td></tr>' for d, x, y in c["rows"])
    return f'<table class="nw-cmp" lang="{lang}"><caption>{escape(c["title"])}</caption><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table>'

def _body(n, lang, reserve):
    body = "".join(f'<p lang="{lang}">{escape(p, quote=False)}</p>' for p in n.get("body", {}).get(lang, [])).replace("\n", "<br>")
    facts = "".join(f"<div><dt>{escape(f[lang][0])}</dt><dd>{escape(f[lang][1])}</dd></div>" for f in n.get("facts", []))
    if facts: body += f'<dl class="nw-facts" lang="{lang}">{facts}</dl>'
    if n.get("compare"): body += _compare(n["compare"][lang], lang)
    links = "".join(f'<a class="nw-btn" href="{escape(_href(l["page"], reserve))}"><span lang="{lang}">{escape(l[lang])}</span></a>' for l in n.get("links", []))
    return body + (f'<div class="nw-links">{links}</div>' if links else "")

def detail(n, lang, up, reserve):
    """個別ページ。リンクは一覧ページ（news/）から見た形で書く（build_products_demo.py が1段深くする）。"""
    i = int(lang == "en")
    im = n.get("image")
    fig = (f'<a class="nw-fig" href="{up}{im["src"]}" target="_blank" rel="noopener"><img class="nw-img" src="{up}{im["src"]}" alt="{escape(im[lang])}" width="{im["w"]}" height="{im["h"]}" decoding="async">'
           f'<span lang="{lang}">{("画像を大きく見る", "View larger image")[i]}</span></a>') if im else ""
    others = "".join(f'<li><a class="nw-line" href="{"./" + o["id"] + "/" if o["type"] == "page" else "./#" + o["id"]}">{_meta(o, i)}<span class="nw-t" lang="{lang}">{escape(o[lang], quote=False)}</span></a></li>'
                     for o in ordered() if o["id"] != n["id"])
    others = "".join(re.findall(r"<li>.*?</li>", others)[:3])
    return f'''<main id="top" class="nw">
<article class="nw-wrap nw-art{" has-fig" if fig else ""}">
  <div class="nw-head">{_meta(n, i)}<h1 class="nw-h1" lang="{lang}">{escape(n[lang], quote=False)}</h1></div>
  {fig}
  <div class="nw-body">{_body(n, lang, reserve)}</div>
</article>
<section class="nw-wrap nw-other" aria-labelledby="nw-o"><h2 id="nw-o"><span lang="{lang}">{("ほかのお知らせ", "More news")[i]}</span></h2>
  <ul class="nw-top">{others}</ul>
  <p class="nw-back"><a href="./"><span class="nw-gt" aria-hidden="true">&lt;</span><span lang="{lang}">{("お知らせ一覧へ戻る", "Back to What's New")[i]}</span></a></p>
</section>
</main>'''

def main(lang, up, reserve, v):
    i = int(lang == "en"); out = ""
    for n in ordered():
        row = f'{_meta(n, i)}<span class="nw-t" lang="{lang}">{escape(n[lang], quote=False)}</span>'
        if n["type"] == "page":
            row = f'<h2 class="nw-h"><a class="nw-row" href="./{n["id"]}/">{row}<span class="nw-go" aria-hidden="true">&gt;</span></a></h2>'
        elif n["type"] == "open":
            row = (f'<h2 class="nw-h"><button type="button" class="nw-row" id="b-{n["id"]}" aria-expanded="true" aria-controls="p-{n["id"]}">{row}<span class="nw-ic" aria-hidden="true"></span></button></h2>'
                   f'<div class="nw-panel" id="p-{n["id"]}"><div class="nw-in"><div class="nw-body">{_body(n, lang, reserve)}</div></div></div>')
        else:
            row = f'<h2 class="nw-h"><span class="nw-row is-plain">{row}</span></h2>'
        out += f'<li class="nw-item" id="{n["id"]}" data-cat="{n.get("cat") or "news"}">{row}</li>'
    tabs = "".join(f'<button type="button" data-f="{k}" aria-pressed="{"true" if k == "all" else "false"}">{(a, escape(b))[i]}</button>' for k, a, b in TABS)
    h1 = "お知らせ一覧" if lang == "ja" else "What's New"
    return f'''<main id="top" class="nw">
<div class="nw-wrap">
  <h1 class="nw-h1">{h1}</h1>
  <div class="nw-tabs" role="group" aria-label="{("カテゴリで絞り込む", "Filter by category")[i]}" hidden>{tabs}</div>
  <p class="nw-status" role="status"></p>
  <ul class="nw-list" id="nw-list">{out}</ul>
  <p class="nw-none" hidden>{("このカテゴリのお知らせは、まだありません。", "There is no news in this category yet.")[i]}</p>
  <nav class="nw-pager" aria-label="{("ページ切り替え", "Pages")[i]}" hidden></nav>
</div>
<script src="{up}assets/news.js?v={v}"></script>
</main>'''
