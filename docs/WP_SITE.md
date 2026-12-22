# 新しいサイトを WordPress に入れるための一式（2026-12-23）

完成候補 `demo/`（日英20ページ）から、WordPress に入れるものを `wp-site/` に作る。**ここまではパソコンの中だけの作業。** 公開中のサイトへ入れるのは、yuga の OK のあと（手順の全体は `RELEASE_CHECKLIST.md`）。

## 1. 作り方
```
python tools/build_wp_site.py                 # wp-site/ を作る（GitHub には入れない。何度でも同じものができる）
node tools/wp_check.js                        # 手元の「WordPress に似せたページ」で、demo/ と同じかを確かめる
```
`demo/` を直した時は、いつもの順番（`docs/BUILD.md` の4）で `demo/` を作り直してから、この2つを動かす。`demo/`・`base/`・`warm-c/`・`assets/pub*`・古い `wp/` には何も書かない。

| できるもの | 中身 | 入れる場所 |
|---|---|---|
| `wp-site/media/` | 写真74枚（`tsk-v2-…`。前に入れた `tsk-…` と名前が重ならないように） | メディア |
| `wp-site/tsk/` | CSS 2つ・JS 2つ・フォント・アイコン | サーバーの `wp-content/uploads/tsk/`（フォルダごと） |
| `wp-site/snippet/tsk-site.php` | `<html>` の印、title、head、読み込み | WPCode の PHP スニペット |
| `wp-site/snippet/cf7-form.txt` | フォームのひな形 | Contact Form 7 |
| `wp-site/pages/ja/`・`en/` | 本文（`<!-- wp:html -->` で包んである） | 固定ページ（テンプレートは Elementor Canvas） |

写真を入れたあと、アドレスを埋めた「貼るだけの形」を作る（埋める前のものには `{{IMG:…}}` が残っているので貼らない）：
```
python tools/build_wp_site.py --media-base https://glutenfree.co.jp/wp-content/uploads/2027/01/ --out .shots/wp-final
```
`2027/01` は実際に入れた年月に。写真は同じ月にまとめて入れる。置き場所・ページのアドレス・フォームの番号は `tools/wp_site.json` で変える。

### 写真を1枚だけ差し替える（入れたあと。例：原宿のデザートのメニュー）
1. `assets/img/menu/` の写真を新しくして `demo/` を作り直す（いつもの順番）。
2. `tools/wp_site.json` の `replaced` に、元のファイルと新しいアドレスを書く。**名前は必ず変える**（同じ名前だと WordPress が `-1` を付け、見る人の端末に古い写真も残る）。メニューは大きい写真と、名前に `-1200` が付く写真の2枚：
   `"assets/img/menu/harajuku-dessert.webp": "https://glutenfree.co.jp/wp-content/uploads/2027/02/tsk-v2-menu-harajuku-dessert-2.webp"`
3. 「貼るだけの形」を作り直す（`--media-base` は前と同じ）。`wp-site/media/` に新しい名前の写真ができるので、それだけをメディアに入れ、`menu` の日英2ページを貼り直す。トップなどほかのページに同じ写真が出ていれば、そのページも（出来上がりを前のものと比べると分かる）。
4. yuga の OK をもらってから。

## 2. 入れる順番
**スニペットを先に入れても、今の公開中のページには何も起きない**（本文に `tsk:page=…` の印があるページにだけ効く）。
1. UpdraftPlus でバックアップ
2. 写真をメディアへ。2560px より大きい画像は WordPress が `-scaled` を作るが、使うのは元の名前のほう（道具はそのアドレスを書く）。名前の後ろに `-1` が付いたものが無いか見る
3. `tsk/` をサーバーへ → スニペットを入れて有効に
4. ページを**下書き**で入れて、プレビューで確かめる（印は本文を見て決めるので、下書きでも同じ見た目になる）
5. yuga の OK → 公開の切り替え

**戻し方**：スニペットを止めると新しいページの見た目が全部外れるので、先にページを元に戻す（UpdraftPlus か、固定ページのリビジョン）→ それからスニペットを止める。

## 3. デモと変えてあるところ（見た目と文章は同じ）
- **名前の衝突**：`btn`・`fab`・`lead`・`card`・`about`・`nav`・`row`・`media` のクラスに `tk-` を付けた（HTML・CSS・JS）。
- **テーマの CSS**：スニペットが新しいページでだけ、テーマ・Elementor・ほかのプラグインの CSS と JS を外す（残すのは管理バーと、お問い合わせページのフォーム・reCAPTCHA）。外れなかった時のために、CSS の中でも打ち消してある（`assets/wp/wp.css`）。
- **`body` の代わりの箱**：`body` のすぐ下にある前提だった指定は、`.tsk-root` という箱に付け替えた。Elementor が外側に箱を足しても、短いページのフッターが画面の下まで届く。
- **`<html>` の印・head**：本文には script を入れず、全部スニペットから出す（本文の script は WordPress が壊すことがあるため）。
- **記号**：WordPress が `'` や `"` を別の字に替えないよう、文字の番号で書いてある。
- **お知らせのアドレス**：`?cat=`・`?page=` は WordPress が別の意味で使うので、`?tk_cat=`・`?tk_page=` に変えた。
- **足したもの**：canonical、hreflang、OGP（画像は今のトップの料理写真を切ったもの）、レストラン3店舗の構造化データ、favicon（今のロゴ）。構造化データは、トップに出ている住所・電話・営業時間と違っていると作る時に止まる。原宿店は 12月31日までと 1月1日からの両方が入っている。
- **外したもの**：`noindex`、送信しないフォーム、「これはデモです」の文。

### お問い合わせ
画面に出るのはデモと同じ3段階のフォーム。Contact Form 7 の本物は隠してあり、「送信する」を押した時に中身を写して送る。項目の名前は `tk-type`（種類）・`tk-company`（企業名）・`your-name`・`your-email`・`your-subject`・`your-message`・`tk-agree`（同意）。**メールのひな形に `[tk-type]` と `[tk-company]` を入れる。** script が動かない時は、Contact Form 7 のフォームがそのまま出る。
種類の言葉を変える時は、`assets/wp/cf7-form.txt` と WordPress のフォームの両方をそろえる（違っていると送れない。道具もここで止まる）。

## 4. 確かめたこと・まだのこと
`tools/wp_check.js`：375・390・430・768・1440px、日英20ページで、全部の要素の位置・大きさ・見た目の指定、画面の画像、リンク先、文章を `demo/` と1つずつ比べる。script を切った時、メニュー・スライド・店舗の切り替え・拡大・お知らせ・フォーム・1月1日の切り替えも同じように比べる。テーマの CSS が外れた時と、残ってしまった時の両方で行う。

まだ確かめていないこと：
- **本物の WordPress・Hestia・Elementor・Contact Form 7 では動かしていない。** 手元のページは、覚えている範囲で強めに似せたもの。
- **`tsk-site.php` は PHP として動かしていない**（この PC に PHP が無い）。引用符とかっこの対応、入れた文字が元と同じことだけ、道具が見ている。
- iPhone の Safari。スニペットを入れた下書きを、実機で見る。
