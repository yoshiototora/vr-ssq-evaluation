import streamlit as st
import pandas as pd
import datetime
import os

# --- 設定 ---
st.set_page_config(page_title="SSQ Evaluation", layout="wide")

# 質問項目
QUESTIONS = [
    "1. 一般的な不快感 (General discomfort)",
    "2. 疲労感 (Fatigue)",
    "3. 頭痛 (Headache)",
    "4. 眼精疲労 (Eyestrain)",
    "5. 焦点の合わせづらさ (Difficulty focusing)",
    "6. 唾液の増加 (Increased salivation)",
    "7. 発汗 (Sweating)",
    "8. 吐き気 (Nausea)",
    "9. 集中力の低下 (Difficulty concentrating)",
    "10. 頭の重さ (Fullness of head)",
    "11. 視界のぼやけ (Blurred vision)",
    "12. めまい(目を開けた状態) (Dizzy eyes open)",
    "13. めまい(目を閉じた状態) (Dizzy eyes closed)",
    "14. 回転性のめまい (Vertigo)",
    "15. 胃の不快感 (Stomach awareness)",
    "16. げっぷ (Burping)"
]

OPTIONS = ["0: 全くなし (None)", "1: わずかにあり (Slight)", "2: 中程度あり (Moderate)", "3: 強くあり (Severe)"]

# --- 状態管理 (Session State) ---
if 'phase' not in st.session_state:
    st.session_state.phase = 0
if 'subject_id' not in st.session_state:
    st.session_state.subject_id = ""
if 'results' not in st.session_state:
    st.session_state.results = {}

def next_phase():
    st.session_state.phase += 1

def save_data():
    df = pd.DataFrame([st.session_state.results])
    filename = "ssq_results.csv"
    
    # CSVが存在しない場合はヘッダー付きで新規作成、存在する場合は追記
    if not os.path.isfile(filename):
        df.to_csv(filename, index=False, encoding='utf-8-sig')
    else:
        df.to_csv(filename, mode='a', header=False, index=False, encoding='utf-8-sig')
    st.session_state.phase += 1

# --- UI構築 ---
st.title("VR酔い 定量評価 (SSQ)")

# フェーズ0: 被験者ID入力
if st.session_state.phase == 0:
    st.header("実験を開始します")
    subject_id = st.text_input("被験者IDを入力してください", value=st.session_state.subject_id)
    if st.button("次へ (Start)"):
        if subject_id:
            st.session_state.subject_id = subject_id
            st.session_state.results['Subject_ID'] = subject_id
            st.session_state.results['Date'] = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            next_phase()
            st.rerun()
        else:
            st.warning("被験者IDを入力してください。")

# フェーズ1, 3, 5, 7: アンケート回答画面
elif st.session_state.phase in [1, 3, 5, 7]:
    titles = {
        1: "【前半：負担の少ない条件】 視聴前 SSQ①",
        3: "【前半：負担の少ない条件】 視聴後 SSQ①",
        5: "【後半：負担の大きい条件】 視聴前 SSQ②",
        7: "【後半：負担の大きい条件】 視聴後 SSQ②"
    }
    st.header(titles[st.session_state.phase])
    st.write("各項目について、現在の状態に最も近いものを選択してください。")
    
    with st.form(key=f'form_{st.session_state.phase}'):
        answers = {}
        for q in QUESTIONS:
            answers[q] = st.radio(q, OPTIONS, horizontal=True)
            
        submit_button = st.form_submit_button(label='回答を記録して次へ')
        
        if submit_button:
            # スコアの数値(0~3)だけを抽出して保存
            prefix = f"Phase_{st.session_state.phase}_"
            for q, ans in answers.items():
                st.session_state.results[prefix + q.split('.')[0]] = int(ans[0])
            next_phase()
            st.rerun()

# フェーズ2, 4, 6: 指示画面（映像視聴・休憩）
elif st.session_state.phase in [2, 4, 6]:
    instructions = {
        2: ("「最適値」の映像を、3分間見続けてください。", "映像視聴完了"),
        4: ("【休憩】\n15〜30分程度、休憩してください。", "休憩完了"),
        6: ("「従来手法 (65mm)」の映像を、3分間見続けてください。", "映像視聴完了")
    }
    
    text, btn_label = instructions[st.session_state.phase]
    st.header("指示")
    st.info(text)
    
    if st.button(btn_label):
        next_phase()
        st.rerun()

# フェーズ8: 保存処理
elif st.session_state.phase == 8:
    save_data()
    st.rerun()

# フェーズ9: 完了画面
elif st.session_state.phase == 9:
    st.success("すべてのプロセスが完了しました。データは正常に保存されました。")
    if st.button("次の被験者へ (Reset)"):
        st.session_state.phase = 0
        st.session_state.subject_id = ""
        st.session_state.results = {}
        st.rerun()