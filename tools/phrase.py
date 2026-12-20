"""日本語の改行位置をそろえる：文節の区切りに <wbr data-p> を入れる（文字は1字も変えない）。

CSS の word-break:auto-phrase は Chrome 系だけで、iPhone の Safari では効かない。そこでビルド時に BudouX で文節を求めて印を入れ、
スマホ幅だけ word-break:keep-all（assets/warm-c.css の最後）にして、印の位置でだけ折り返す。PC の改行は今までどおり。
番地・電話番号のような「7-8-5」は <span class="nb"> で包み、途中で折らない。
準備：python -m pip install -r tools/requirements.txt"""
import re, html as H
try:
    import budoux
except ImportError as e:
    raise SystemExit("budoux がありません。python -m pip install -r tools/requirements.txt を実行してください") from e

MARK = "<wbr data-p>"
_P = budoux.load_default_japanese_parser()
_TOK = re.compile(r"(<!--.*?-->|<(?:script|style|svg|title|select|textarea|noscript)\b.*?</(?:script|style|svg|title|select|textarea|noscript)>|<[^>]+>)", re.S | re.I)
_INLINE = re.compile(r"</?(?:span|b|strong|em|i|a|small|u)\b", re.I)
_JA = re.compile(r"[぀-ヿ一-鿿]")
_NUM = re.compile(r"(?<![A-Za-z0-9-])\d+(?:-\d+)+(?![A-Za-z0-9-])")
_UNIT = re.compile(r"&(?:#\d+|#x[0-9a-fA-F]+|\w+);|.", re.S)
# 文の最後の「ノウハウ・知識」のような短い並びは、「・」で割らずにまとめて送る
_TAIL = re.compile(r"([ァ-ヺー一-鿿]{1,6}・[ァ-ヺー一-鿿]{1,4})(?=[。]?\s*$)")
NO_HEAD = "、。，．・：；？！」』）〉》】”’ー～〜…—％%,.)ぁぃぅぇぉっゃゅょァィゥェォッャュョ"
NO_TAIL = "「『（〈《【“‘("


def _kind(c):
    return "k" if "゠" <= c <= "ヿ" else "j" if "一" <= c <= "鿿" else ""


def breaks(t):
    """t のどの位置（その文字の前）で折り返してよいか"""
    out, pos = set(), 0
    for c in _P.parse(t):
        out.add(pos)
        pos += len(c)
    # 漢字と漢字の間では割らない（「笑／顔」のような誤りを防ぐ）
    out -= {i for i in out if 0 < i < len(t) and _kind(t[i - 1]) == _kind(t[i]) == "j"}
    for i in range(1, len(t)):
        a, b = t[i - 1], t[i]
        if a in "、。・／」』）" or b in "「『（" or t[max(0, i - 2):i] in ("——", "――"):
            out.add(i)
    # 長いひとかたまり（例：グルテンフリー専門コンサルタント）は、カタカナと漢字の境目でも折ってよい
    cut = sorted(out | {0, len(t)})
    for s, e in zip(cut, cut[1:]):
        if e - s > 12:
            for i in range(s + 3, e - 1):
                if {_kind(t[i - 1]), _kind(t[i])} != {"k", "j"}:
                    continue
                # 漢字1字だけの側では折らない（「アジア／初」のように割れるため）
                kan = t[i:i + 2] if _kind(t[i]) == "j" else t[i - 2:i]
                kat = t[i - 4:i] if _kind(t[i]) == "j" else t[i:i + 4]
                if len(kan) == 2 and all(_kind(c) == "j" for c in kan) and len(kat) == 4 and all(_kind(c) == "k" for c in kat):
                    out.add(i)
    # 「として」「による」「について」「につき」は割らない
    out -= {i for i in out if 0 < i < len(t) and t[i - 1] in "とに" and re.match("して|した|する|よる|より|よって|ついて|つき|おいて|とって", t[i:])}
    # 閉じかっこの直後の助詞（「…」を）と、ひとまとまりの言葉は割らない
    out -= {i for i in out if 0 < i < len(t) and t[i - 1] in "」』）" and "ぁ" <= t[i] <= "ん"}
    for a, b in (("その", "他"), ("取り", "入れ"), ("可能な", "限り"), ("ご覧", "ください")):
        out -= {m.start() + len(a) for m in re.finditer(a + b, t)}
    # 最後の行に2〜3文字だけ残さない（「…にも／対応」）
    out -= {i for i in out if len(re.sub(r"[、。！？」』）\s]", "", t[i:])) < 5}
    return {i for i in out if 0 < i < len(t) and t[i] not in NO_HEAD and t[i - 1] not in NO_TAIL
            and not t[i].isspace() and not t[i - 1].isspace()}


def strip(x):
    return re.sub(r'<span class="nb" data-p>([^<]*)</span>', r"\1", x.replace(MARK, ""))


def add(x):
    x = strip(x)
    head, sep, body = x.partition("<body")
    parts = _TOK.split(body)
    parts[0], lead = "", parts[0]
    # parts[0] は <body の続き（属性と > を含む）なので触らない
    m = re.match(r"[^>]*>", lead)
    pre, parts[0] = (lead[:m.end()], lead[m.end():]) if m else (lead, "")
    run = []

    def flush():
        units = [(p, u) for p in run for u in _UNIT.findall(parts[p])]
        run.clear()
        t = "".join(H.unescape(u) if len(u) > 1 else u for _, u in units)
        if len(t) != len(units) or not _JA.search(t):
            return
        ok, new = breaks(t), {}
        for i, (p, u) in enumerate(units):
            new.setdefault(p, []).append((MARK if i in ok else "") + u)
        nb = lambda m: f'<span class="nb" data-p>{m.group(0)}</span>'
        last = max(new)
        for p, us in new.items():
            s = _NUM.sub(nb, "".join(us))
            s = re.sub(r"[ぁ-ん]{1,8} →", nb, s)  # 行末の矢印だけが次の行に落ちないように
            parts[p] = _TAIL.sub(nb, s) if p == last and len(t) > 12 else s

    for i, s in enumerate(parts):
        if i % 2 == 0:
            if s:
                run.append(i)
        elif not _INLINE.match(s) or (re.match(r"<a\s", s, re.I) and not parts[i - 1].strip() and i > 1 and parts[i - 2].lower() == "</a>"):
            flush()  # 段落などの区切りと、並んだリンク（ナビ）の境目
    flush()
    return head + sep + pre + "".join(parts)
