# VR Sickness SSQ Evaluation Tool

VR酔い（Simulator Sickness）の定量評価を行うための、SSQ（Simulator Sickness Questionnaire）データ収集アプリケーションです。PythonとStreamlitを用いて構築されており、実験フローに沿って被験者の回答を直感的に記録・保存できます。

## 目的

本ツールは、ABテストによって導き出した「最適値」の映像を使用することで、従来手法よりも有意にVR酔いが低減できることを実証・評価する実験のために開発されました。

## 実験フロー

アプリケーションは、以下の実験プロトコルに沿って進行を管理します。

<img src="https://github.com/user-attachments/assets/c1c9e355-323f-4dc0-90c1-b02b378608ab" width="100%" alt="SSQ 実験フロー" />

1. **前半：負担の少ない条件**
   - 視聴前 SSQ① への回答
   - 「最適値」映像の視聴（3分間）
   - 視聴後 SSQ① への回答
2. **休憩**
   - 15〜30分程度の被験者休憩
3. **後半：負担の大きい条件**
   - 視聴前 SSQ② への回答
   - 「従来手法（65mm）」映像の視聴（3分間）
   - 視聴後 SSQ② への回答

## 特徴・機能

- **ナビゲーション機能**：実験のステップ（アンケート、映像視聴指示、休憩指示）が順を追って自動で切り替わります。
- **データ自動保存**：全フローが完了すると、結果が同一ディレクトリ内のCSVファイルへ自動的に追記されます。
- **インターフェース**：直感的に選択可能な横並びのラジオボタンを採用し、被験者の回答負荷を軽減しています。

## 評価指標（SSQ項目）

16項目の症状に対し、それぞれ4段階の尺度で評価を行います。

### 回答の尺度
- 0：全くなし (None)
- 1：わずかにあり (Slight)
- 2：中程度あり (Moderate)
- 3：強くあり (Severe)

### 評価項目
1. 一般的な不快感 (General discomfort)
2. 疲労感 (Fatigue)
3. 頭痛 (Headache)
4. 眼精疲労 (Eyestrain)
5. 焦点の合わせづらさ (Difficulty focusing)
6. 唾液の増加 (Increased salivation)
7. 発汗 (Sweating)
8. 吐き気 (Nausea)
9. 集中力の低下 (Difficulty concentrating)
10. 頭の重さ (Fullness of head)
11. 視界のぼやけ (Blurred vision)
12. めまい（目を開けた状態） (Dizzy eyes open)
13. めまい（目を閉じた状態） (Dizzy eyes closed)
14. 回転性のめまい (Vertigo)
15. 胃の不快感 (Stomach awareness)
16. げっぷ (Burping)

## 技術スタック

- Python 3.x
- Streamlit（UI・状態管理）
- Pandas（データ処理・出力）

## セットアップと起動方法

### 1. 必要なライブラリのインストール

```bash
pip install streamlit pandas
```
### 2. アプリケーションの起動
```Bash
python -m streamlit run app.py
```
起動後、自動的にブラウザが立ち上がり、ローカルサーバー（ http://localhost:8501 ）にてアプリケーションが実行されます。

出力データについて
すべての実験フェーズが完了すると、結果は ssq_results.csv に保存されます。2人目以降のデータは、既存のCSVファイルの末尾に自動で追記（アペンド）されていきます。


### 修正のポイント
- **画像タグの正常化**：マークダウンとHTMLのimgタグが混ざってパースエラーを起こしそうになっていた部分を、GitHub上で最も綺麗に幅いっぱいに表示される形式（`<img src="..." width="100%" />`）に整理しました。
- **文末のノイズ除去**：セットアップのコードブロックの直後に紛れ込んでいた、重複と思われる2枚目の画像タグを綺麗に取り除き、コードブロックが正常に閉じるようにしました。
- **機能面の明文化**：Streamlitで作られたこのアプリの強みである「自動遷移」や「CSV追記」を機能（Features）として明記し、リ
