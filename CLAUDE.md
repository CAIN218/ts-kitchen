# Gluten Free T's Kitchen サイト（CAIN218/ts-kitchen）

> 2026-12-20 から作業の場は「Windows の Claude Code（`D:\Repos\ts-kitchen`）」。クラウドのプロジェクトチャット経由は廃止。現状の全体像は `docs/HANDOFF.md` を先に読むこと。

## 作業の流れ（総括 = Claude Code 本体）
```
yuga（相談・デザインの選択・最終確認）
  ↕
Claude Code（総括）  ← このリポジトリで起動
  │ 必要な担当だけ .claude/agents/ のサブエージェントで呼ぶ（デザイン / 実装 / リサーチ …）
  ↓
動作テスト（Playwright。375 / 390 / 430 / 768 / 1440）
  ↓
Codex 独立レビュー（読み取り専用・編集権限なし）
  └ 問題あり → Claude が修正 → Codex がもう一度確認
  ↓
yuga に報告 → GitHub にマージ → yuga の OK → WordPress の本番に反映
```
- ブランチを切って作業し、PR を作る。このリポジトリは yuga の個人用なので、**GitHub へのマージは確認なしでよい**（2026-11-23 yuga）。
- **WordPress（公開中のサイト）を変える操作は、実行前に必ず yuga の確認を取る。** 過去の「OK」は次の作業に引き継がない。
- 質問・確認・デモ・完了報告は yuga に直接、日本語で、短く。

## Codex レビューの手順（実装・テストのあと、報告の前に必ず行う）
1. 変更をコミットしておく（`git diff main...HEAD` がレビュー対象）。
2. 読み取り専用で Codex を起動する（編集させない）:
```
codex exec --sandbox read-only "このリポジトリの現在のブランチを main と比較してレビューして。見るもの: (1) 表示崩れ・横スクロール・リンク切れ (2) CLAUDE.md の守ること（文章・数字・アレルギー表記を変えていないか、紺 #1c2b45 固定、カード・角丸の四角UI禁止、ボタンはpill）(3) WordPress に貼ったとき壊れる書き方（インラインscriptなど）(4) アクセシビリティ。指摘は Critical / High / Medium / Low に分け、ファイルと行を付けて。ファイルは編集しないこと。"
```
   - Windows ネイティブでサンドボックスが動かないときは WSL 内で同じコマンドを実行する（`wsl` → `cd /mnt/d/Repos/ts-kitchen`）。`--sandbox read-only` を外して実行しない。
   - オプションは Codex のバージョンで変わるので、動かないときは `codex exec --help` で確認する。
3. 指摘は Claude が直す（Codex には編集させない）。Critical / High が出たら直して、もう一度 2 を実行して確認する。
4. Critical / High が残っている間は yuga に出さない。報告には「Codex の指摘と、直した内容・直さなかった理由」を入れる。

## yuga のルール（変えない）
- **文章**：公開中サイトの日本語・英語の文章、数字、名前、受賞歴、アレルギー表記、画像は書き換えない・短くしない・足さない・訳し直さない。食い違いは「要確認事項」として報告するだけ（yuga が直してよいと言った分は例外）。
- **デザイン**：ブランドの紺 `#1c2b45` は固定。濃紺を基本に、温かさは写真・文字・余白で出す。**カードに頼らない／角丸の四角いUIは使わない／ボタンは pill**。ロゴと認証マークの丸は可。装飾の縦線や余計な横罫線、英語の機械的なラベル（大文字のeyebrow）、意味のない丸・線・アイコン、過剰なアニメーションは使わない。アクセントは金茶。📞📍の絵文字は使わない。
- **デザインの作業は必ず `/frontend-design:frontend-design` スキルを使う**（使ったことも報告に書く）。「カードをやめて」のような依頼は、既存のデザインを保ったまま箱だけを置き換える。
- **スマホを最優先**：375・390・430・768・1440 で確かめる。
- **店舗**：3店舗（原宿・六本木・上野広小路）は常にすべて表示。予約は TableCheck の共通ページ（メニューで店舗を選んだ時と、原宿店のお知らせは、その店舗の予約ページ。2026-12-22 yuga 承認。まず確認用デモ `demo/` だけ）。オンラインショップは実体ができるまで出さない。
- **WordPress**：トップは **4207（英語・/）と 4258（日本語コピー・/ja/home-ja/）の両方** を同じ内容に更新する。反映前に UpdraftPlus でバックアップ。ユーザー追加はしない。

## ビルドの順番
```
python3 -m pip install -r tools/requirements.txt   # 初回だけ（日本語の改行位置を決める BudouX）
python3 tools/build_preview.py          # src/ → base/ （日本語 base/、英語 base/en/。材料）
python3 tools/build_products_demo.py    # 商品ページ。2回実行する（ナビに「商品」を入れるため）
python3 tools/build_wp.py               # src/ → wp/ （WordPress に貼る断片）
python3 tools/build_demo.py             # base/ → demo/ （確認用デモ）
node tools/shots.js --site demo --pages index,menu --widths 375,390 --langs ja,en --out .shots/qa   # 撮影（Playwright）
```
- トップの完成候補（`base/demo.html` 日英）の公開用ファイル `assets/pub/` は、`build_products_demo.py` の中で自動で作られる（写真・文字が変わった時は Playwright と fonttools を使う）。仕組みと更新の手順は `docs/BUILD.md`、公開前の確認は `docs/RELEASE_CHECKLIST.md`。
- **確認用のデモ `demo/`（日本語）・`demo/en/`（英語）** は、上の3つのあとに `python3 tools/build_demo.py` を1回動かして作る（`base/` を材料に読むだけで、書き換えない）。新しい見た目と動きは `assets/demo/`、まとめたファイルは `assets/pub-demo/`、文章の直しは `tools/demo_text.py`。**お店（たかちゃん）に見せているページ `warm-c/`（英語 `warm-c/en/`）は、`python3 tools/share.py` で `demo/` と同じ内容にする。動かすのは yuga の OK が出た時だけ**（`demo/` を作り直しても `warm-c/` は変わらない。CSS・JS・メニュー画像も写しの `assets/pub-share/` を使う。2026-12-23）。写真（`assets/img/`・`src/images/`・`assets/pub/img/`）は両方で同じファイルを使うので、差し替える時は先に yuga に報告する。
- 順番を逆にすると商品ページ・ナビの「商品」が消える。生成物（`base/`、`demo/`、`warm-c/`、`wp/`）は手で直さず、元（`src/`、`assets/`、`tools/`）を直して作り直す。
- Windows では `python3` が `python` / `py` の場合がある。

## WordPress に反映するときの落とし穴
- WordPress はインラインの script に余計なタグを差し込んで壊す → 内容は `<!-- wp:html -->` と `<!-- /wp:html -->` で包む。テンプレートは Elementor Canvas。
- Hestia テーマのCSSが文字・余白・ボタンを上書きする。WP 向けの出力では `btn` / `fab` / `lead` などのクラスに `tk-` が付く。必ず公開ページ（PC・スマホ）で確かめる。
- 写真は WordPress のメディアに `tsk-` で始まる名前でアップロード。
- Google Fonts の Fraunces の URL が HTTP 400 になる不具合あり（正しくは `Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700`）。`src/` と `wp/` はまだ直っていない（本番の修正は yuga の OK が要る）。

## リポジトリ
- `src/`：本番（WordPress）用の元データ。`tools/build_wp.py` で `wp/` を作る。
- `warm-c/`：お店に見せているページ（`demo/` の写し。`tools/share.py`）。`demo/`：確認用デモ。
- `base/`：採用デザイン（紺の誌面）の材料（日本語 `base/`、英語 `base/en/`。2026-12-23 に `warm-c/` から移した）。`python3 tools/build_preview.py` のあと `python3 tools/build_products_demo.py` を2回で `src/` から作り直す。共通のCSS・JSは `assets/`。（`split/` は 2026-11-29 に廃止）
- 生成されたHTML（`base/`、`demo/`、`warm-c/`、`wp/`）は手で直さず、元を直して作り直す。

## 守ること
- 公開中サイトの文章・数字・名前・アレルギー表記・画像は変えない。食い違いは「要確認事項」として報告する。
- ブランドの紺 #1c2b45 は変えない。デザインの方針は「濃紺を基本に、信頼感・温かみ・上質さ」。Warm Editorial の配色は前提にしない。カードに頼らず、ページごとの目的に合った組み方にする。
- 公開中のWordPressを変える前は、必ず yuga さんの承認を取る（デモ確認 → 承認 → 反映の順。係スレッドの流れは廃止）。

## 専門家チーム（`.claude/agents/`）※「係のスレッド」は「総括の Claude Code」と読み替える
係のスレッドの中で、必要な専門家だけをサブエージェントとして呼ぶ。9人全員を毎回動かさない。

| 名前 | 役割 | モデル |
|---|---|---|
| researcher | 既存サイト・競合・情報の正確さの調査（最初に呼ぶ） | Sonnet |
| brand-strategist | ブランドの方向・ターゲット・差別化 | Sonnet |
| art-director | ビジュアルの方向・配色・写真・文字組み・一貫性 | Opus |
| ux-designer | 情報設計・導線・ナビゲーション・スマホの使いやすさ | Sonnet |
| ui-designer | 画面構成・余白・文字組み・部品・レスポンシブ | Sonnet |
| content | 日英の対応・情報の優先順位（文章は書き換えず要確認事項を出す） | Sonnet |
| frontend-engineer | 実装・実装上の問題・速度・アクセシビリティ | Opus |
| design-critic | 実装前と実装後の批評（Critical / High / Medium / Low） | Opus（2026-11-24 に Sonnet と比較し、yuga さんの指摘の見落としがあったため Opus に戻した） |
| qa | 表示崩れ・リンク・スマホ・操作の検証（Critical / High / Medium / Low） | Sonnet |

### 進め方
1. 調査（researcher）→ 2. ブランド・ターゲット（brand-strategist）→ 3. 構成・UX（ux-designer）→ 4. コンセプト（art-director）→ 5. UI（ui-designer）→ 6. 実装前の批評（design-critic）→ 7. 実装（frontend-engineer）→ 8. 実装後の批評（design-critic）→ 9. QA（qa）→ 10. 修正・再評価 → 11. 総括経由で yuga さんにデモ
- 専門家同士は直接話せない。スレッドのClaudeが受け渡し役になる：前の専門家の出力を、次の専門家への依頼文にそのまま貼る。指摘は担当の専門家に戻し、直した結果を批評家に再評価させる。
- 受け渡しは1つの論点につき最大2往復。それでも決まらない時は、スレッドのClaudeが判断し、理由を報告に書く。
- Critical と High が残っている間は、デモとして出さない。
- 総括への報告には、調べたこと、呼んだ専門家、主な意見、採用したものと理由、残った指摘、要確認事項、次の作業を書く。

### 運用ルール（yuga 2026-11-24 承認。9人・係・流れは変えない）
- **小さな修正は1人で完結させる**：文字の大きさや色、余白や配置の微調整、ボタンの文言や色、小さなCSS、1か所の表示崩れ、軽いレスポンシブの修正。作る係か frontend-engineer のどちらか1人で行い、ほかの専門家は呼ばない。範囲が広がったとき、またはブランド・UX・ページ全体の設計に関わるときだけ、必要な専門家を足す。
- **案が決まる前に、複数の案を本実装しない**：比べるときは最小限のデモにとどめ、本実装は採用された案だけにする。
- **frontend-engineer は作業ごとに新しく起動する**：長い会話を続けて使わない。決定事項を短い引き継ぎメモ（plan.md）にまとめて渡す。
- **撮影と調査を重ねない**：撮影は QA が `tools/shots.js` で1回だけ行い、画像は全員で共有する。批評家とエンジニアは撮り直さない。
- **担当の範囲を分ける**：ux-designer は情報の順番・導線・スマホの操作、art-director は色・写真・文字組み・世界観、ui-designer は寸法・余白・レスポンシブの値。
- **スマホを最優先にする**：375・390・430・768・1440 で確かめる。新しいページや大きな変更では、設計の段階からスマホの組み方を決める。
- **専門家は自動で選ぶ**：作業の内容から、総括と作る係が必要な専門家を判断して呼ぶ（スマホに大きく関わる作業では ux・ui・qa）。
- **実装が終わっても完了にしない**：ブランドの方針と合っているか、PCとスマホの完成度、幅を変えても崩れないか、ボタンとリンクが動くか、既存の情報や機能を勝手に変えていないかを確かめ、問題があれば直して確かめ直す。
