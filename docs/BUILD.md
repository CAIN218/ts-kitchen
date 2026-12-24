# トップの公開用ビルド：仕組みと更新の手順

対象は `base/demo.html` と `base/en/demo.html`（トップページの完成候補）。ほかのページは開発用のファイルをそのまま読む。

## 1. ふだんの更新（文章・写真・見た目を変える時）
1. 元を直す：文章は `src/`・`tools/top_new.py`・`tools/news.json` など、見た目は `assets/*.css`、動きは `assets/*.js`。
2. いつもの順番でビルドする。
   ```
   python -m pip install -r tools/requirements.txt   # 初回だけ
   npm install --no-save playwright                  # 初回だけ
   python tools/build_preview.py
   python tools/build_products_demo.py
   python tools/build_products_demo.py
   ```
3. `assets/pub/` と `base/` もいっしょにコミットする。**この2つは手で直さない。**

公開用のファイルは、最後の命令の中で `tools/build_public.py` が自動で作る。別に動かす命令はない。

| 変えたもの | 自動でされること | 手ですること |
|---|---|---|
| 文章（新しい漢字を含む） | 文字を調べ直し、足りなければフォントを作り直す | なし |
| CSS・JS | まとめ直し、`?v=` が変わる | なし |
| 今ある写真を同じ名前で差し替え | 小さい版を作り直す | WordPress では名前を変える（古い写真が残るため） |
| 新しい写真を足す | 元の写真のまま出る（崩れない） | 軽くするなら `tools/page_assets.js` の `JOBS` と `tools/build_public.py` の `SIZES` に1行ずつ足す |
| 章を足す・並べ替える | なし | `assets/speed.css` の章の高さの見込みを直す（ずれても数秒で正しい高さになる） |

新しい CSS・JS のファイルを足した時：CSS は自動で入る。JS は `tools/build_public.py` の `JS` に足す。

## 2. 仕組み
- **CSS**：約20ファイルを読む順番のまま1つ（`assets/pub/top.css`）にし、このページ（日英）と JS に出てこない指定を外す。JS で名前を組み立てて付けるクラスは見つけられないので、クラス名は文字列でそのまま書く。
- **JS**：1つ（`assets/pub/top.js`）にして `defer`。届かなかった時は `onerror` で script の無い表示に切り替わる。
- **フォント**：このページで使う文字だけのもの（`assets/pub/fonts/`）を先に読む。
  - ビルドのたびにページが変わったかを確かめ、変わっていれば実際に表示して、書体と太さごとに使う文字を調べる。増えていれば作り直す。
  - 元の書体（OFL）は `.fonts-src/`（git には入れない）。無ければ公式の配布元の決まった版から取り、照合してから使う。
  - 道具が無い時はビルドが止まり、入れるものが表示される。急ぐ時は環境変数 `TK_FONTS=skip` で飛ばせる（写真の作り直しは飛ばさない）。
  - 一覧に無い文字がページに出ても（WordPress の管理画面で直した時など）、全体のフォント（`fonts-rest.css`）から同じ書体で出る。
- **写真**：表示の幅に合う版を `srcset` で選ばせる。スライドの2枚目からは近づいてから読む。
- **下の章の配置**：最初の画面を先に出し、読み込みが終わって約0.6秒後から、残りを1章ずつ配置する（操作・ページ内リンク・Tab・End・検索・印刷の時はすぐ）。Safari では使わない（25以前はページ内検索で見つからないため）。

## 3. 変えた時に確かめること
- 375・390・430・768・1440 の日英。スライド、メニューの開閉、ページ内リンク、1月1日の切り替え。
- 読み上げの内容・Tab の順番・ページ内検索が、変更前と同じか。script を切っても文章・予約ボタン・写真が見えるか。
- 速度は公開デモを Lighthouse で3回測り、中央値で見る。**90点を下回った時だけ直す**（それ以上の点数は追わない。2026-12-22 yuga）。
  - スマホの点数は、最初の画面を「写真いっぱい → 1.4秒後に帯」にしてから下がって見える。Lighthouse は画面いっぱいの写真を背景とみなして LCP に数えず、後から出る帯の文字を測るため。**写真が出る時間そのもので判断する**（手前の画像の大きさ・`top.css`・フォントの量が増えていないか）。

## 4. 全ページの確認用デモ（demo/。2026-12-22）

> この `demo/` から WordPress に入れる一式を作るのは `tools/build_wp_site.py`（`docs/WP_SITE.md`）。
お店に見せているページ（`warm-c/`。下の5）とは別のフォルダ。公開の場所は https://cain218.github.io/ts-kitchen/demo/
1. いつもの順番で `base/` を作る（`build_preview.py` → `build_products_demo.py` を2回）。
2. `python3 tools/build_demo.py` を1回。日英20ページと `assets/pub-demo/`（CSS・JS・フォント）ができる。ページや文字が変わった時だけ、Playwright と fonttools でフォントを作り直す（約20秒）。見た目だけを直している間は `TK_FONTS=skip` を付けると早い。最後は必ず付けずに動かす。

| 変えたいもの | 直す場所 |
|---|---|
| ヘッダー・フッターの項目・順番・行き先 | `tools/build_demo.py` の `common` と `FT`（フッター）・`NAV`（PC）・`DRAWER`（スマホ）、見た目は `assets/demo/site.css` |
| メニューの画像 | 元の画像を `.menu-src/`（コミットしない）に置いて `node tools/menu_images.js`（分けずに1枚のまま。スマホ用の幅1200pxの版も作る） |
| 文章の直し（デモだけ） | `tools/demo_text.py`（変更前後と理由は `docs/TEXT_REVIEW.md`）。コンサルの8か所は `build_demo.py` の `CONS` |
| お知らせのチラシ | 元の画像を差し替えたら `node tools/demo_images.js`（スマホ用の小さい版。新しい画像は中の一覧に名前を足す） |
| メニューの切り替え・拡大 | `assets/demo/menu.js`、`menu.css` |
| 会社概要・商品・お知らせ・お問い合わせ・規約 | `tools/build_demo.py` の `about_page` など、見た目は `assets/demo/pages.css` |

- `assets/demo/*.css` の `~~` は、今までの指定より必ず優先させる印（組み立ての時に置き換わる）。
- 店舗別の予約リンクに `rsv` のクラスを付けない。`src/script.js` が共通の予約ページに書き換えてしまう。

## 5. お店に見せているページ（warm-c/。2026-12-23）
公開の場所は https://cain218.github.io/ts-kitchen/warm-c/ （前と同じ）。`demo/` と同じ内容の写し。
- **yuga の OK が出た時だけ** `python3 tools/share.py` を1回動かし、`warm-c/` と `assets/pub-share/` をいっしょにコミットする。動かすまでは、`demo/` を作り直しても変わらない。
- `warm-c/` の `demo.html`・`new.html`（前に見せていたリンク）は、トップへ移るだけのページにしてある。古い案の `base/new.html` は使わなくなったので 2026-12-24 に消した。
- 前の `warm-c/`（組み立ての材料）は `base/` に移した。
