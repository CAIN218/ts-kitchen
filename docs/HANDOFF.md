# 引き継ぎ資料（2026-12-20）クラウドのプロジェクト → Windows の Claude Code

このファイルは、これまでクラウドの「Claude プロジェクト」で進めてきた作業を、yuga の Windows PC（`D:\Repos\ts-kitchen`）の Claude Code に移すためのものです。パスワードや秘密情報は書いていません（ログインは yuga 本人が行う）。

- 第1部：Windows 移行の手順（先にこれを読む）
- 第2部：サイトと作業の現状
- 第3部：未解決・要確認の一覧
- 第4部：これまでの決定の記録

---

# 第1部　Windows 移行の手順

## 0. 新しい作業の形
```
yuga ↔ Claude Code（総括）→ 必要な担当だけサブエージェント → Playwright で動作テスト
     → Codex が読み取り専用で独立レビュー → 問題あれば Claude が修正 → 再確認
     → yuga に報告 → GitHub にマージ → yuga の OK → WordPress の本番に反映
```
ルールの詳細は同じリポジトリの `CLAUDE.md`。専門家9人の定義は `.claude/agents/`。

## 1. 道具を入れる（初回だけ）
PowerShell で順に実行します（すでに入っているものは飛ばす）。

1. **Git**：`winget install --id Git.Git -e`
2. **Node.js（LTS）**：`winget install --id OpenJS.NodeJS.LTS -e` → 新しい PowerShell を開き `node -v`
3. **Python 3**：`winget install --id Python.Python.3.12 -e` → `python --version`（ビルドスクリプト用。`python3` が無ければ `python` で読み替える）
4. **GitHub CLI**：`winget install --id GitHub.cli -e` → `gh auth login`（ブラウザで CAIN218 としてログイン）
5. **Claude Code**：公式の手順に従う（`winget install Anthropic.ClaudeCode`、または `npm install -g @anthropic-ai/claude-code`）。入れたら `claude` で起動し、ログイン。うまくいかないときは https://docs.claude.com/ の Claude Code のセットアップを見る。
6. **Codex CLI**：`npm install -g @openai/codex` → `codex` を一度起動して ChatGPT アカウントでログイン。
   - Windows ネイティブでサンドボックスが動かない場合は **WSL** を使う：管理者 PowerShell で `wsl --install` → 再起動 → WSL の中で Node と Codex を入れ直す（`npm install -g @openai/codex`）。レビューは `cd /mnt/d/Repos/ts-kitchen` で実行する。
7. **Playwright**（動作テスト・撮影用）：リポジトリ内で
   ```
   npm init -y        # package.json が無い場合のみ。コミットはしない
   npm install -D playwright
   npx playwright install chromium
   ```
   `tools/shots.js` は `require('playwright')` を使う。（クラウド版では `/opt/node-tools` を探していたが、Windows では上の install でよい。）

## 2. リポジトリを用意する
```
cd D:\Repos
git clone https://github.com/CAIN218/ts-kitchen.git     # 既にあれば: cd ts-kitchen; git pull
cd ts-kitchen
git log --oneline -3                                      # 最新の main か確認
```
この引き継ぎの PR がマージされていれば、`CLAUDE.md` と `docs/HANDOFF.md` が入っています。

## 3. 動作確認（5分）
```
python tools/build_preview.py
python tools/build_products_demo.py
python tools/build_products_demo.py
node tools/shots.js --pages index --widths 390 --langs ja --out .shots/check
```
`.shots/check/index-ja-390.png` ができ、コンソールに横スクロール・エラーが出なければOK。ローカルで見るなら `npx serve .` などで `warm-c/` を開く。`.shots/` は Git に入れない（`.gitignore` を確認）。

## 4. Claude Code に最初に貼る文
`claude` をリポジトリの一番上で起動し、次を貼ります。

```
このリポジトリ（Gluten Free T's Kitchen のサイト）の作業を、クラウドのプロジェクトからこのPCに移した。
まず CLAUDE.md と docs/HANDOFF.md を最後まで読んで、次を日本語で短く答えて：
1) 今の状態（本番は何で、warm-c はどこまで進んでいるか）
2) 未解決・要確認の事項の上位5つ
3) 守るルール（文章・紺#1c2b45・カード/角丸禁止・pill・WPは確認してから）の復唱
そのあと、ビルド（tools/build_preview.py → build_products_demo.py を2回）が通るか確認して、結果を報告して。
WordPress には何もしないこと。以後の作業は CLAUDE.md の流れ（総括→必要な担当→Playwright→Codexレビュー→報告）で進めて。
```

## 5. WordPress を触るとき
- Claude Code から本番のWPに入る操作は、**ブラウザで yuga 本人がログイン**したうえで行う（パスワードは共有しない）。Claude in Chrome 拡張を入れておくと、ログイン済みのChromeを操作できる。
- 反映の前に必ず：UpdraftPlus バックアップ → yuga に対象と変更内容を伝えて OK を取る → 1ページずつ反映 → PC・スマホで確認。

## 6. クラウド側に残るもの
- クラウドのプロジェクトのチャット・メモリ（この資料はそこから書き起こした）。参照だけで、以後の更新はこのリポジトリの資料に書く。
- クラウド上の `/mnt/project-files/`（Canva 写真の素材 `canva-photos/`、`warm-editorial/` 配下の作業メモ・撮影、請求書など）はリポジトリに入っていない。必要なものはプロジェクトの Library から手動でダウンロードして `D:\Repos\ts-kitchen-assets\` などに置く。（写真の台帳 `canva-photos/catalog.md`、FV検討 `warm-editorial/fv-r1/`、整理変更 `c-r15/r15-changes.md`、コスト監査 `cost-audit/report.md`、商品ページの `products/brief.md`。）

---

# 第2部　現状

## 2-1. サイト・ホスティング
- 公開サイト：https://glutenfree.co.jp/ （WordPress 7.1.3、テーマ Hestia、Polylang、Elementor、Contact Form 7）
- ホスティング：ロリポップ！（GMOペパボ）。PHP 8.3.37（CGI）に 2026-11-23 から切替済み（以前は 7.4.33）。戻すときはロリポップの PHP 設定。
- アクセスログ：ロリポップのログ（Analog / raw logs、90日）。10/23〜11/22 は1日 約1,631ページ、実人間は約200人/日と推定。ChatGPT からの流入が約1万、findmeglutenfree 約3千。
- お店は Google Search Console を使っていない。
- GA4：2026-11-23 から稼働。測定ID `G-L74K3W5D19`（公開ID）、プロパティ glutenfree.co.jp、Google アカウントは yuga の3つ目の Chrome アカウント。WPCode の PHP スニペット 4260（wp_head、ログイン中の編集者は除外）。同意バナーなし（yuga OK）。お店のスタッフを GA の管理者に追加するのは後日。
- お店：Gluten Free T's Kitchen（株式会社飯野）。原宿店（NEW）・六本木店・上野広小路店。予約は TableCheck の共通ページ（店舗別のページもある：原宿 `glutenfree-harajuku`／六本木 `glutenfree`／上野広小路 `glutenfree-uenohirokoji`。2026-12-22 確認）。

## 2-2. 本番の WordPress ページ（ID）
| ページ | ID | URL |
|---|---|---|
| トップ（英語・Polylang EN） | **4207** | `/` |
| トップ（日本語コピー） | **4258** | `/ja/home-ja/`（`/ja/` と `/?lang=ja` はここへ転送） |
| メニュー | 4208 | `/menu/` |
| 会社概要 | 4209 | `/about/` |
| コンサルティング | 4223 | `/consulting/` |
| メディア・取材 | 4224 | `/media/` |
| 問合せフォーム（CF7） | 394 | → 61@glutenfree.co.jp、自動返信ON、ボット対策なし |
- **トップを更新するときは 4207 と 4258 の両方**。
- 英語のスラッグは 2026-11-22 から有効。旧日本語URLは 301 転送（Redirection プラグイン）。旧ページ（about-us、about-en、contact-us など）は 11/22 にごみ箱へ。下書きの コンサルティング(旧) / メディア・取材(旧) は残している。`apple-touch-icon.png` と `/company/` の301も追加済み。
- 中身は `post_content` を `<!-- wp:html -->` で包んだもの。テンプレートは elementor_canvas。更新は REST（`/wp-json/wp/v2/pages/{id}`、`X-WP-Nonce`）で、画像は `{{IMG:file}}` を `tsk-` のメディアURLに置換。バックアップは UpdraftPlus（直近 2026-11-23 20:23 ほか）。

## 2-3. プラグイン・設定の状況
- 2026-10-19 のセキュリティ対応（yuga OK、**WPユーザーは追加しない**）：WP 6.9.10→7.1.3、Elementor 4.0.3→4.3.5、不要テーマ13個・Duplicate Page・Site Kit 削除。WPCode スニペット 4222（匿名の `/wp/v2/users` 遮断、X-Content-Type-Options、X-Frame-Options、Referrer-Policy）。
- WP Mail SMTP：停止中（旧設定は info@glutenfree.ciao.jp）。yuga は 61@glutenfree.co.jp（smtp.lolipop.jp、465 SSL）で有効にしたい。**アドレスの確認と、パスワードの入力は yuga 本人が行う**。今のフォームメールはサーバー既定で届く（11/23 yuga のテスト OK）。
- Instagram フィード：90日以上更新されていない。お店の Instagram アカウントでログインして、WPのプラグイン設定で再接続が必要。
- WPの「アクセシビリティ声明」の通知は無視してよい。
- 未実施：HSTS/CSP、readme.html/license.txt の非公開、Flamingo / WP Mail SMTP のログ記録（yuga の OK 待ち）。

## 2-4. 本番のデザイン（今、公開されているもの）
- Fraunces / Zen Old Mincho（見出し）、Figtree / Zen Kaku Gothic New（本文）、紺 #1c2b45 ＋ オレンジ。ふわっとしたアニメーション「A+」。10/21 に5ページへ反映済み。
- **不具合**：`src/` と `wp/` の Google Fonts URL の `Fraunces:opsz,wght@9..144,500;600;700` が HTTP 400 になり、4つの Web フォントが読み込まれていない可能性が高い（公開ページで要確認）。正しくは `9..144,500;9..144,600;9..144,700`。warm-c 側は直してある。本番の修正は yuga の OK が必要。

## 2-5. リポジトリ（CAIN218/ts-kitchen）
- `src/`：本番（WordPress）用の元データ（`index/menu/about/consulting/media.html`、`style.css`、`script.js`、`anim/`、`images/`）。
- `tools/build_wp.py`：`src/` から `wp/`（WPに貼る断片）を作る。
- `warm-c/`：**運用前の新デザイン**（日本語 `warm-c/`、英語 `warm-c/en/`、`warm-c/products/` は商品ページ）。`tools/build_preview.py` と `tools/build_products_demo.py` で `src/` ＋ `assets/` から生成。**手で直さない**。
- `assets/`：`warm-c.css`、`warm-c.js`、`warm.js`、`stores.css`、`form.js`、画像（`assets/img/` にFV用の `food-sp.jpg`、`stores/`、`catering.jpg` など）。
- `tools/shots.js`：Playwright の撮影（既定 `--site warm-c`、5幅、ja/en）。`--query`、`--top`、`--drawer` あり。
- `tools/langsplit.py`：JA/EN分割用。`tools/build_products_images.py`：商品画像。
- プレビュー：https://cain218.github.io/ts-kitchen/ （main → GitHub Pages、`warm-c/` へ転送、noindex）。
- `split/`、`warm-a/`、`warm-b/` は 2026-11-29 に削除（git の履歴から戻せる）。リモートのブランチは yuga が整理し、今は main のみ（`delete_branch_on_merge` 有効）。クラウド環境ではブランチ削除ができなかった。
- ビルドの順番（逆にすると商品ページ・ナビの「商品」が消える）：`build_preview.py` → `build_products_demo.py`（2回）。

## 2-6. warm-c（新デザイン）の到達点
採用の経緯：2026-11-24 に社長が「紺」を選び、warm-c（紺の誌面）が今後のデザインに。アクセントは金茶。
- **FV（トップのファーストビュー）**：fv8「全画面ふわっと」で確定。1枚の大きな料理写真が全画面、2秒かけてヘッダーが降り、見出し帯が写真下から上がる。スクロールは止めず、アニメは毎回2秒フルで再生（スキップなし）。SPは料理写真を90°回転した `food-sp.jpg`。
- **UI**：ボタンは pill。角は四角（ロゴ・認証の丸だけ円）。大文字のeyebrowは廃止。余計な横罫線は廃止（残すのは表の行・店舗の区切り・メニューの店舗タブ・年表）。
- **トップ**：店舗写真は全幅の 4:3 ストリップ（PC 3 枚 / タブレット 2 枚 / SP 1枚＋のぞき、無限ループ）。受賞の帯はトップと会社概要だけ。
- **メニュー**：店舗タブ → メニュー画像 → 注意書きの順。画像はピンチ・ダブルタップ・ホイール・ドラッグで拡大（.wc-zoom）。
- **お問い合わせ**：1つのフォームに統合。最初の項目が種類（取材／コンサル／ケータリング・お弁当／その他、必須）。3ステップ（入力→確認→送信・完了）。デモでは送信しない（**本番のCF7の変更は別の作業**）。コンサル系のリンクは `media/?type=consulting#contact` に統一。
- **会社概要**：会社情報を冒頭近くに。順番は 理念→経歴→数字（5万人／700+）→事業（リンク）→沿革（事業のみ）→プロフィール→受賞歴→Japan Times→ポリシー。
- **コンサル**：hero→選ばれる理由（8項目、yuga OK）→サービス→実績（数字＋実績）→なぜ→創業者→流れ→問い合わせ。
- **商品ページ**（ホットソース・天ぷら粉・たこ焼き・唐揚げのミックス、卸先募集）：別作業として `warm-c/products/` にデモあり。内容は `/mnt/project-files/products/brief.md` 参照。ナビに「商品」と、トップの `pd-entry`（商品｜SNS の2列）。
- **名称の確定（yuga OK）**：認証＝「GIG認証（Gluten Free Safe Spot・飲食店向け）」（GFFS→GIG。GIGは Gluten Intolerance Group）。カナダの賞＝「グルテンフリーオブザイヤー カナダ2020」／"Gluten-Free Canada Product of the Year 2020"。本の題名＝『グルテンフリーシェフが考えた 米粉レシピのヘルシープレート』。英語のコピーライト＝"© Iino Co., Ltd. / Tainoikako Co., Ltd."（ローマ字は未確認）。取引先の英語名＝Nippon Shurui Hanbai Co., Ltd. / Kokubu Group Corp. / Itsuji Shokusan / Niigata Seifun（Claude 判断）。上野の英語メニュー画像は日本語と同じ `2026/08/1.png`。「ご来店の店舗をお選びください。」は削除（yuga OK）。
- **JA/EN分割**（2026-11-23 yuga が案Aを選択）：`/` が日本語、`/en/...` が英語、言語ボタンのみ（英語ブラウザ向けのお知らせバーは無し）。warm-c でも同様。**お店がOKと言うまで WP には反映しない**。反映するときは Polylang の既定を日本語にし、EN ページを作り、`?lang=en`・`/ja/`・`/ja/home-ja/`（4258の扱い）・menu-en・home-en を 301 にする。英語の `<title>`/description 案は yuga の確認待ち。
- 写真：クラウド環境から glutenfree.co.jp の画像はダウンロードできなかった。WPの `tsk-*` は `src/images` と同一で、より大きい元画像は無い。きれいな元画像はお店のカメラのデータが必要。Canva の写真素材は `/mnt/project-files/canva-photos/`（台帳 `catalog.md`）。

## 2-7. 次にやること（順番の目安）
1. warm-c の最終確認（yuga が PC・スマホで見る）。
2. 本番化の前の整理：`warm-c.css` の約530個の `!important` を整理（WPの Hestia と共存させるため）。
3. 本番化：`src/` に warm-c を取り込む → `build_wp.py` を warm-c 対応にする → UpdraftPlus → ページごとに反映（トップは 4207 と 4258 の両方）→ PC・スマホで確認 → フォントURL（Fraunces）の修正も同時に。
4. お問い合わせフォームの統合を本番の CF7 に反映（種類の選択・3ステップ・転送先）。
5. 日英分割の本番反映（お店の承認後）。
6. 商品ページの公開。

---

# 第3部　未解決・要確認

yuga かお店に確認が要るもの。勝手に直さない。

## yuga の判断待ち
- プライバシーポリシー：下書き `docs/privacy-policy-draft.md`（2026-12-21）。お店の確認待ち。OK が出たらデモのフォームと専用ページに入れる。
- お問い合わせフォームは、公開時にデモどおり1つにまとめる（2026-12-21 yuga）。宛先は 61@glutenfree.co.jp。
- JA の会社名が英語ページに混ざっている点（英語のグループ名・コピーライト）。
- 日英分割の公開時期（題名は 2026-12-21 に確定）。
- 店舗写真・原宿店の写真の元データ（お店から）。
- 情報を減らす候補（`/mnt/project-files/warm-editorial/c-r7/reduce-candidates.md`、未回答）。
- WP Mail SMTP を 61@glutenfree.co.jp で有効化（アドレスの確認とパスワード入力は yuga）。
- Flamingo / メールログの導入、GA に店のスタッフを管理者追加、GAのデータを yuga と見る（11/30目安だった）。

## お店に確認（2026-12-21 yuga「いったん覚えといて」＝保留中。まとめて聞く）
- MSG：本番の英語メニュー（`src/menu.html`）にだけ「MSG 不使用」とある。warm-c の英語は 2026-11-25 に日本語に合わせたため、すでに MSG の記載なし。全店で不使用か、お店に確認（2026-12-21 yuga）。
- 英語の会社名（Iino Co., Ltd. / Tainoikako Co., Ltd.）が正しいか（2026-12-21 yuga「お店に確認」）。
- 商品の「28品目アレルゲン原材料不使用」：2026年4月の表示基準の改正で、対象は29品目（カシューナッツが義務表示へ、ピスタチオが推奨に追加。2028年3月末まで経過措置）。ピスタチオも不使用か、「28品目」のままでよいか。
- ミックス粉の「グルテンフリー専用工場で製造」と、トップの「一部の材料は、小麦を扱う工場で製造されています」の両方が正しいか。
- 商品の文章の英訳（`tools/products_content.json`）。
- 商品の販売は、今も「店頭のみ」か（Instagram に「ラーメンセットの配送開始」の投稿がある）。
- プライバシーポリシーの下書き（`docs/privacy-policy-draft.md`。最後に質問6つ）。
- たこ焼き粉のパッケージの「サクッと揚がる」は、たこ焼き粉の言葉として正しいか（天ぷら粉・唐揚げ粉の文の可能性）。
- 原宿店の通し営業のチラシ：「Jan 1 (Thu)」とあるが、2027年1月1日は金曜日。日付と曜日のどちらが正しいか。サイトの文には曜日を書いていない（チラシの画像には残っている）。（yuga がお店に聞く。2026-12-21）
- 原宿店のトップの営業時間（2026-12-21 yuga「1月より前に公開しそう。お知らせ以外は今まで通りで、1月1日に変更」）：デモは今までの時間を出し、**日本時間の1月1日 0時に自動で「通し営業 12:00–22:00（L.O. 21:00）」に替わる**（`tools/build_preview.py` の `_hours` と `assets/warm-c.js` の data-until / data-from）。WordPress でも warm-c.js が読み込まれていれば動く。1月になったら、古い行と仕組みを消して通し営業だけにする。新しいサイトの公開が1月1日に間に合わない時は、今の本番（4207・4258）を直す（yuga の OK が要る）。
- Instagram の再接続（お店のログインが必要。2026-12-21 yuga「待って」＝保留）。
- SNSリンクの文言。SP のドロワーに IG / YT のアイコンを置くか。
- メニュー画像・営業時間・定休日が最新か（定期的に。メニュー画像と L.O. は 2026-12-21 yuga 確認済み）。

## 技術的な宿題
- Fraunces の Google Fonts URL（上記）。
- warm-c の `!important` の整理。
- クラウドにしかない素材（`/mnt/project-files/`）の持ち出し。
- Windows 用に `tools/shots.js` のPlaywright読み込み（`/opt/node-tools` のフォールバック）を整えるなら npm で入れる。

---

# 第4部　これまでの決定（日付つき）

- 2026-10-19：セキュリティ対応。ユーザーを増やさない。
- 2026-10-20/21：アニメーション A+（小麦なし）と新フォント・紺×オレンジを本番に反映（yuga OK、1ページずつ）。
- 2026-10-28：作業の流れ（yuga が課題を1つ書く → 係に分ける）。**2026-12-20 に廃止**（Windows の Claude Code が総括）。
- 2026-11-03：文章・数字・情報は公開中サイトが正（書き換えない）。
- 2026-11-22：旧ページの整理、英語スラッグ公開、デモ整理。
- 2026-11-23：PHP 8.3 へ、GA4 開始、日英分割は案A、GitHub マージは確認なしで可。
- 2026-11-24：社長が紺を選択 → warm-c。専門家9人の運用を承認。
- 2026-11-25：クレジット削減（係ごとに企画〜修正まで一貫、小さい修正は1人）。FV は fv8、ボタンは pill、角は四角、横罫線を減らす、名称の確定。
- 2026-11-26：FV はスクロールを止めず、アニメを毎回2秒フルで再生。
- 2026-11-29：warm-a/b と split/ を削除、warm-c が運用前のプレビュー。
- 2026-12-20：Windows の Claude Code ＋ Playwright ＋ Codex レビュー（読み取り専用）へ移行。この引き継ぎ資料を作成。
- 2026-12-20：お問い合わせフォームの企業名は**任意で確定**（yuga）。warm-c は対応済み。`src/media.html` は必須（*）のまま、本番の CF7 は未確認。フォーム統合を本番に反映するときに任意にそろえる。
- 2026-12-20：本の題名は『グルテンフリーシェフが考えた 米粉レシピのヘルシープレート』で確定（yuga 再確認）。`src/about.html`・`src/consulting.html` は古い題名（「教える」）のまま。本番（4209・4223）は先に直さず、**warm-c の公開時にまとめて直す**（yuga）。
- 2026-12-21（yuga）：FV の動きは、少しでもスクロール・スワイプしたらすぐ終えて帯とヘッダーを出す（何もしなければ2秒）。メニューの一番上の料理写真はなし。PC のデザインは OK。
- 2026-12-21（yuga）：「5万人」・L.O.（原宿21:00、他20:30）・メニュー画像は正しい。問い合わせのメールはすべて 61@glutenfree.co.jp。店舗写真は Canva のものを使う。日英は分ける。公開はすべての作業が終わってから。
- 2026-12-21：スマホの日本語の改行は `tools/phrase.py`（BudouX）がビルド時に文節の印を入れて決める。`word-break:auto-phrase` は iPhone の Safari で効かないため。
- 2026-12-21 調査：GIG＝団体名。飲食店向けの認証は旧名 GFFS、2020年8月から "Validated Gluten-Free Safe Spot"。GFCO は商品向けの別の認証。今の表記「GIG認証（Gluten Free Safe Spot）」でよい。

## 専門家9人（`.claude/agents/`）
researcher・brand-strategist・art-director・ux-designer・ui-designer・content・frontend-engineer・design-critic・qa。必要なときだけ呼ぶ。小さな修正は総括1人で。critic と QA は Critical / High / Medium / Low で指摘し、Critical・High が残るうちはデモに出さない。モデルは art-director・frontend-engineer・design-critic が Opus、それ以外は Sonnet。
- 2026-12-21（yuga）：商品の見出しは「お店で買える商品」（トップと商品ページ。英語は一覧で決めるまで "T's Products" のまま）。カナダの賞は「グランプリ」を外す。ケータリングのチラシと、同じチラシが写った Instagram の1枚はサイトから外す。いずれも warm-c のみ反映済みで、`src/`・本番は公開時に直す。
- 2026-12-21（yuga）：商品ページの写真は新しく撮る。本の英題は "Healthy Rice-Flour Plates from a Gluten-Free Chef" で確定。商品の文章はお店から届いたので、yuga から受け取って `tools/products_content.json` に入れる。
- 2026-12-21（yuga）：公開後に、問い合わせの控えを WordPress に残す（Flamingo）ことと、セキュリティの追加設定を行う。実行の前に、あらためて yuga の確認を取る。
- 2026-12-21（yuga）：英語の言葉を確定。予約のボタンは Book a table、メニューは View menu、商品の見出しは Available at Our Restaurants、ケータリングは Ask us のまま、問い合わせの種類とアレルギー注意書きは今の英語のまま。検索結果に出るトップの題名・説明文は、日本語のものを英語にしたもの。
- 2026-12-21（yuga）：お店から届いた商品の文章（ミックス粉、T's HOT SAUCE）を商品ページに入れた。元の文は `tools/products_content.json`。てんぷら粉の表記は、お店の文章に合わせて「天ぷら粉」。
- 2026-12-21（yuga）：カナダの賞は「グランプリ」なしで確定（商品ページも「グルテンフリーオブザイヤー カナダ2020 パントリー部門 受賞」）。お店の文章には「調味料部門グランプリ受賞」とあったが、サイトの表記を優先する。
- 2026-12-21（yuga）：商品ページの写真は、ホットソースと天ぷら粉はトップと同じもの、唐揚げ粉（英語）とたこ焼き粉（日本語）はパッケージ画像を切り取って日英とも同じものを使う（いったん）。
- 2026-12-21（yuga）：トップに「お知らせ」（最新3件）を追加。内容は `tools/news.json`。今は会社概要の沿革から取った仮の3件で、yuga から届いたら差し替える。WordPress に反映するときに、お店が自分で書ける形（投稿）にするかを決める。
- 2026-12-21（yuga「がくんってなる」）：FV の動きを直した。ヘッダーの高さは固定（スマホ64px、PC 76px）でスクロールしても縮めない。写真の拡大は操作があっても速めない。`fv-wait` は head で付け、`warm-c.js` が外す。
- 2026-12-21（yuga）：お知らせを作り直した。トップは最新3件（日付・カテゴリ・題名・区切り線・一覧を見る）、一覧は `warm-c/news/`・`warm-c/en/news/`（絞り込み、その場で開閉、10件ごとのページ切り替え）。元は `tools/news.json`・`tools/news.py`・`assets/news.css`・`assets/news.js`。
  - カテゴリは 重要／営業時間／メニュー／ケータリング／メディア／店舗。「重要」だけ弁柄色 `#8e3b2c`。「店舗」は指定の絞り込みに無いので「すべて」にだけ出る。
  - `sample: true` の4件は見た目を確かめる見本。**本番に出す前に必ず消す**。ほかは会社概要の沿革・受賞歴の文（仮）。
  - 日付が月・年までしか分からないものは「2026.04」「2024」と出す。
  - WordPress では、お店が管理画面から書ける形（投稿）で同じ見た目を出すかを、公開時に決める。
- 2026-12-21（yuga）：お知らせの変更（上の内容より優先）。
  - カテゴリはいったん「すべて」「重要・営業時間」「メニュー」だけ。どれでもないものはバッジ無しで「すべて」にだけ出る。
  - 日本語の一覧の見出しは「お知らせ一覧」だけ（英語なし）。
  - ページ番号は 1 2 3 … 最大。
  - お知らせは `tools/news.json` の `type` で3通り：`page`（個別ページ `news/<id>/` へ飛ぶ）、`open`（一覧の中で開く）、`text`（文字だけ）。
- 2026-12-21（yuga）：トップ以外の全ページの左上に「ホーム / 今のページ」を出す（`tools/build_products_demo.py` の `crumb()`）。ページを増やしたら `CRUMB` に名前を足す。
- 2026-12-21（yuga）：
  - お知らせ：どのカテゴリでもないものは「お知らせ」（英語は News）のバッジ。見本は消し、チラシ2件（原宿店の通し営業・デザート）と「原宿に3店舗目オープン」の3件だけ。日付はチラシが届いた 2026-12-21。
  - FV の写真：同じ撮影の別カット `200720_GFC-104-1-scaled-1.jpg`（公開サイトのメディア、2560×1649）から作り直した `assets/img/fv/`。前の写真（1464×943）の元データは見つかっていない。左上と右の料理が違い、右上のパンがない。
  - トップの順番：お知らせ → 私たちのレストランについて（＋受賞・認証）→ 店舗・営業時間 → ケータリング…。PC のお知らせは見出しの下に全幅。
  - 言語の切り替え：箱をやめて「JP EN」（今の言語に金茶の下線）。スマホ・タブレットのメニュー：subway.co.jp を参考に、右から出るパネル。どちらも `tools/build_products_demo.py` の `header()` と `MENU`。
  - 卸売：Codex と相談。上は枠線のボタン、下は濃いクリームの全幅の帯（見出しとボタンが主役、4商品は小さく）。スマホのメニューには出さない。
- 2026-12-21 その2（yuga）：
  - お知らせ：バッジに色（重要＝弁柄、営業時間＝紺、メニュー＝青菜、お知らせ＝金茶）。文章はチラシの内容をもとに書き足した下書き。個別ページは PC で左にチラシ・右に文章と一覧表、下に「ほかのお知らせ」。
  - トップの写真：切り取らずに全部見せる。PC（1200px〜）は左に文章・右に写真、スマホは写真の下に文章。
  - 背景の色：トップで色を変えるのは事業者向け（コンサル）の帯だけ。濃いクリームは `#EADFC8`。会社概要は理念とビジョンだけ。
  - トップの余白：同じ地の章の間は PC 112px・スマホ 72px、帯の内側は 88px・56px。
  - スマホのメニューの SNS：白い丸に各社の色（subway.co.jp と同じ見せ方）。
  - Codex の全ページ確認で、まだ直していない提案：コンサルの冒頭に飯野さんの写真、コンサルの紺の帯をクリームに、スマホの商品ページで写真を説明より先に。
- 2026-12-21 その3（yuga。上の「その2」と違う所はこちらが新しい）：
  - トップの写真：形は元のまま（画面いっぱいの写真 → 下の帯とヘッダーが出る）。写真は寄った所から始まり、帯とヘッダーの間をちょうど覆う大きさまで引く（`wc-fv9-*`）。これ以上引くと写真の外が見える。
  - お知らせ：タブは「すべて・重要・メニュー・お知らせ」。「営業時間」は廃止して「重要」に入れる。色は重要＝赤、メニュー＝青菜、お知らせ＝紺。
  - トップの背景：お知らせ＝クリーム、レストラン紹介と受賞＝濃いクリーム、店舗＝クリーム、ケータリング＝紺、商品・SNS＝クリーム、コンサル＝濃いクリーム。
  - Codex の提案3つは反映済み（文章は同じ）：コンサルの冒頭に飯野さんの写真、3つの領域をクリームに、スマホの商品ページは写真を説明より先に。
- 2026-12-21 その4（yuga。上と違う所はこちらが新しい）：
  - トップの写真：PR #113 の動き（`wc-fv8-*`）に完全に戻した。「引く」動き（wc-fv9）と左右の組みは不採用。写真の動きはもう変えない。
  - トップの背景：紺の帯はやめた。店舗・ケータリング＝クリーム、商品＝濃いクリーム、SNS＝クリーム、コンサル＝濃いクリーム。
  - トップの商品：SNS と分けて全幅の章に（4商品の写真 → 商品ページの各商品、「商品を見る」、「卸売をご希望の事業者様へ」→ `products/#wholesale`）。スマホのメニューとフッターにも「卸売・お取り扱い」。
- 2026-12-21 お店の返事（yuga 経由。第3部の「お店に確認」より新しい）：
  - 通し営業のチラシ：曜日の間違い。お店でチラシを直してもらっている（届いたら `assets/img/news/allday.webp` を差し替える）。
  - 商品の「28品目」→「29品目」に変更（デモ反映済み）。**ピスタチオも原材料に使っていないことは、まだはっきり聞けていない。公開前に必ず確認。** パッケージの画像は「28品目」のまま。
  - MSG：返事は「上野店のみ」。「上野店だけ不使用」か「上野店だけ使用」か未確認。どちらでも、本番の英語メニュー（4208）の「made without … MSG」（全店の書き方）は合わない。本番の修正は yuga の OK が要る。
  - 商品の販売は店頭と、企業からサイトでの問い合わせだけ（今の書き方のまま）。
  - 英語の会社名は Iino Corporation（デモ反映済み。`src/`・`wp/`・本番は公開時）。たいのいかこの英語名は返事待ち。
  - 個人情報の管理者と見る人：お店が決めかねている。メールマガジンは送らない（yuga）。
- 2026-12-21（yuga の OK で本番を修正）：英語メニュー（4208）の「wheat, barley, rye or MSG」を「wheat, barley or rye」に。変えたのはこの1か所だけ。直前に UpdraftPlus でデータベースをバックアップ（12/21 15:50、手動削除のみ）。`src/menu.html`・`wp/` もそろえた。
  - うま味調味料は**上野広小路店だけ不使用**。原宿・六本木は使っている。サイトに上野だけの案内を載せるかは未決。
  - ピスタチオは不使用（29品目への変更 OK がその意味。yuga 確認）。上の「公開前に必ず確認」は済み。
  - 本番の管理画面に Flamingo（問い合わせの控え）のメニューがある＝すでに入っている。上の「未実施」「公開後に導入」は古い。中の設定は未確認。
- 2026-12-21（yuga）：プライバシーポリシーのページをデモに追加（`warm-c/privacy/`・`warm-c/en/privacy/`、本文は `tools/privacy_content.json`）。お問い合わせのチェックは「プライバシーポリシーに同意する」にして、そこから新しいタブで開く。フッターにもリンク。yuga が高ちゃん（たかちゃん）に送って確認する。残りは `docs/privacy-policy-draft.md`。
- 2026-12-21（yuga）：Cookie のバナーは出さず、**EU・EEA・英国・スイスでは GA4 を読み込まない**に決定（本番はまだ。コードは `tools/ga4_head.html`、確認は `node tools/ga4_test.js`）。ポリシーの文を見直し、お店に確認中のところに印。同意の文は「プライバシーポリシーを読み、書いた内容（アレルギーや健康のことを含む）を回答のために使うことに同意する」。デモのフォントは自社に置き、Google への通信をなくした（文章を大きく変えたら `tools/build_fonts.py` で作り直すと軽くなる。作り直さなくても表示は崩れない）。
- 2026-12-21（yuga「入れて」）：**本番に反映済み**：(1) WPCode 4260 をヨーロッパでは GA4 を読み込まない形に（予約・送信のイベントはそのまま）(2) CF7 の 394 に reCAPTCHA の表示文（日英）。直前のバックアップは UpdraftPlus 2026-12-21 17:15（データベースのみ・手動削除のみ）。ポリシーのページと同意の文は、お店の返事のあと。
- 2026-12-21 発見（以前から・未修正）：本番の英語表示では、メディアとコンサルティングの**問い合わせフォームが見えない**。CF7 の外枠が lang="ja" で、英語表示の CSS（[lang=ja] を隠す）に消されている。→ yuga の決定（2026-12-21）：**新デザインの公開と同時に直す**（公開前に英語表示でフォームが見えて送れることを必ず確かめる。外枠の lang="ja" に注意）。
- 2026-12-21：reCAPTCHA の無料枠は月1万件。本番の表示は28日で6,457回、フォームのページは約310回なので余裕あり。お店・yuga の対応は不要。ほかの方法（Turnstile）への変更は必要になったら。
- 2026-12-21：プライバシーポリシーは、日英ともお店から届いた文で確定（docs/privacy-policy-draft.md）。新しいページと同時に公開する。残りは制定日だけ。英語の会社名はお店の文で Iino Corporation / Tainoikako Co., Ltd. と確認できた。
- 2026-12-21（yuga）：
  - 通し営業のチラシは直し版（1月1日 金曜）に差し替え済み（`allday-2.webp`）。変わるのは平日だけ（16〜17時の中休みがなくなる）。土日は前から 12:00–22:00。お知らせに比較表（`compare`）を足した。
  - 公開日は保留。**公開が 1月1日より後になるなら、本番の原宿店の営業時間だけ先に直す**（yuga の OK が要る）。
  - お知らせは、お店が WordPress から書ける形にはしない。毎回ここ（Claude Code）で `tools/news.json` を直して出す。
  - 「4 あってる」：ミックス粉の「グルテンフリー専用工場で製造」とトップの「一部の材料は小麦を扱う工場で製造」は両方正しい。たこ焼き粉の「サクッと揚がる」も正しい。
- 2026-12-21（yuga「スマホの商品ページが見づらい・企業が問い合わせしづらい」。Codex と相談、frontend-design の考え方で）：スマホだけ組み直し。冒頭は 題名 → 金茶の「卸売のお問い合わせ」（直接フォームへ）→ 4商品を画面の端まで2×2。特徴は説明文より先に2列で。画面の下に「卸売のお問い合わせ」を固定（.fab、卸売のボタンとフッターが見えている間は消える）。下の卸売の章は 写真 → ボタン。文章は変えていない。PC は組み方そのまま（天ぷら粉の写真だけ、同じ写真の大きい版に）。→ 同じ日に yuga の指摘で変更：2×2 はやめ、3つの粉は縦に1つずつ（写真の横に名前）、特徴の前の金の四角はなし（PC も）、特徴は説明文のあとに1列、文字の強弱は見出しと本文だけ。WordPress にする時は、.fab が tk-fab になり warm-c.js の body>.fab と合わなくなるので注意。
- 2026-12-22（yuga「Gluten のフォルダに写真をたくさん入れたから活用して」。frontend-design の考え方で）：届いた34枚（リポジトリ直下の Gluten/。Git には入れない）から、トップの店舗写真（六本木 14番・上野広小路 20番。同じ場面の鮮明な写真）と、料理の写真10枚（「私たちのレストランについて」の下。言葉なし、スマホは横に送る1列、PC は 5×2）を使った。縮めた写真は assets/img/stores・assets/img/food。2番の店内はどの店か不明、23番は上野広小路の縦長の写真で未使用。ケータリングの写真は前に今のものに決めているので替えていない。WordPress にする時は、新しい写真をメディアに tsk- の名前で入れて、パスを替える。
- 2026-12-22（yuga「A+Bで一回作ってDEMOで触れるように。前のと比較できるように」。ほかのレストラン10件の載せ方を見て案を出した）：トップの写真は A＋B を試作中＝料理は1枚だけ大きく（唐揚げ。六本木店のメニュー「ケイジャンスパイス唐揚げ」と合う）、店舗の写真を1店ずつ大きく、横に流れる店舗写真は外す。?photo=new / ?photo=old で開くと左下に「新しい／前の」の切り替えが出る（assets/photo-compare.js。デモだけ）。**決まったら、使わないほうのHTML・CSS・画像、photo-compare.js、head の data-photo の script を消す。WordPress には持っていかない。**
- 2026-12-22（yuga「/warm-c/ は今たかちゃんに見せてるから最初のに戻して」）：いつものURL（warm-c/）のトップは、写真を入れる前（PR #130）の表示に戻した。写真の比較は **warm-c/compare.html**（英語は en/compare.html。`tools/photo_compare.py` が作る）だけ。**お店に見せている間は、試すものを warm-c/ に直接入れず、別ページに作る。**
- 2026-12-22（yuga「この写真をTOPのお店で買える商品の写真に。PC版は同じ帯にSNSも合体。DEMOはやめて最初のスライド式に、店舗と料理の写真をごちゃまぜで。店舗は店名を、大きいバッジではなく雰囲気に合わせた文字で」）：A＋B と比較ページ（compare.html）は廃止。新しい案は **warm-c/new.html**（英語 en/new.html。`tools/top_new.py` の apply() が作る）。いつもの warm-c/ はお店に見せているので、yuga の OK が出てから apply() を index.html に当て、CSS の `[data-new]` を外す。スライドは店舗3枚＋料理6枚（各店の写真のあとに、その店の今のメニューにある料理を2枚。2026-12-22 にメニュー画像で確認）。かごの写真には値札（唐揚げ粉 ¥1,380・たこ焼き粉 890YEN・天ぷら粉 600YEN）が写っている。
- 2026-12-22（yuga「ChatGPT からのフィードバックで DEMO 作ってみて」）：**warm-c/demo.html**（英語 en/demo.html。`tools/top_new.py` の improve()、CSS は `[data-fb]`、JS は `data-ctl`）。new.html に足したもの：PCナビとフッターに 店舗・営業時間 など、スマホの最初の画面に予約・メニューのボタン（2026-11 の「スマホの最初の画面は写真だけ」と違うので yuga の判断待ち）、店舗別の予約・メニュー、原宿店の行に1月1日の案内（1月1日に自動で消える）、スライドの前後・停止・リンク、文字の大きさと濃さ、本文へ移動。追加した言葉は「本文へ移動」「サービス内容を見る / See our services」。採用しなかったもの：最寄り駅・ケータリングの条件・YouTube の代表動画（お店に確認が要る）、構造化データ・OGP・canonical（公開の時に入れる）。**公開前チェック：noindex を外す、canonical・hreflang・OGP・Restaurant の構造化データ、店舗別予約リンクの GA4 計測、英語ページの読み上げ名。**
- 2026-12-22：スライドで今の点をもう一度押すと止まる不具合（前からあったもの）を warm-c.js で直した。
