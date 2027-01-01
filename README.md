# 物理ラボ / Physics Lab

高校物理基礎・第13〜39講を、パラメータを変えながら学ぶ静的 Web アプリ。オリジナルの図と問題設定で構成し、教材画像・個人情報は含みません。外部ライブラリ不要、ユーザー登録不要。

## 使い方

- ホームの講一覧（分野別の絞り込み・キーワード検索）から講を選ぶ。
- 各講の上部・下部のホームリンクで一覧へ戻る。
- 最後に開いた講を端末内に保存し、ホームから再開できる（外部送信なし）。
- スライダーを動かすと図・計算値が変化する。
- 波の講では再生・停止・最初からを使える。
- URL の末尾に #39 などを付けると講を直接開ける。#home またはハッシュなしでホームを開く。

## iPhone / iPad のホーム画面

Safari でアプリのホームを開き、共有 → ホーム画面に追加 → 追加。名前は「物理ラボ」、アイコンはヘッダーと同じ淡い緑色の φ ロゴを使用。必要に応じて「ウェブアプリとして開く」をオンにする。すでに登録済みで古いアイコンが表示される場合は、新しいページを再読み込みしてから登録し直す。

## ローカル開発

Git と Node.js (18以上) と Python 3 を用意。

```sh
npm test
python3 -m http.server 8000
```

ブラウザで http://localhost:8000/ を開く。npm install は不要。JavaScript ES modules のため、index.html の直接ファイル開きではなく HTTP を使う。

## GitHub Pages

GitHub の公開リポジトリの main ブランチへファイルを push し、Settings → Pages → Build and deployment の Source を Deploy from a branch、Branch を main、Folder を /(root) に設定する。
公開されるのはソースと教材。個人情報はコミットしないこと。
Pages の URL に #39 などを追加できる。ライブラリのインストールやビルドは不要。

```sh
git remote add origin https://github.com/OWNER/REPOSITORY.git
git push -u origin main
```

## 構成

- index.html: アプリのベース、iOS のホーム画面アイコン指定
- manifest.webmanifest: アプリ名・起動 URL・表示モード・アイコン指定
- icons/: 共通の φ ロゴ（180、192、512、48 px の PNG）
- src/app.js: ホーム・各講への遷移・スライダー・再生制御
- src/navigation.js: ハッシュ経路・講の検索と分類
- src/styles.css: iPhone / PC レイアウト
- src/physics.js: 共通の物理計算
- src/draw.js: Canvas描画・グラフ
- src/lessons/: 力学、エネルギー、熱、波の各講
- tests/: 物理計算と27講の初期値・パラメータ端点テスト

## 講の追加方法

対応する src/lessons/ 内モジュールの group 配列に sim 定義を追加する。controls、draw、readout、study、legend を記述する。番号順に配置し、テストの講範囲と index.html の講番号表示を更新する。

## 物理モデルの範囲

高校物理基礎の理想化モデル（空気抵抗なし、非伸縮糸、理想ばね、均一な液体、一定比熱、理想気体、線形波動）。第27講の進行度と第31講の熱交換グラフは時間を厳密に解いた結果ではなく、状態を比較する模式表現。第18講の圧力は大気圧を除いたゲージ圧。第39講の端より先の波形は仮想作図。
