// --- Questions Definition ---
const QUESTIONS = [
    { id: 1, text: "1. 一般的な不快感 (General discomfort)" },
    { id: 2, text: "2. 疲労感 (Fatigue)" },
    { id: 3, text: "3. 頭痛 (Headache)" },
    { id: 4, text: "4. 眼精疲労 (Eyestrain)" },
    { id: 5, text: "5. 焦点の合わせづらさ (Difficulty focusing)" },
    { id: 6, text: "6. 唾液の増加 (Increased salivation)" },
    { id: 7, text: "7. 発汗 (Sweating)" },
    { id: 8, text: "8. 吐き気 (Nausea)" },
    { id: 9, text: "9. 集中力の低下 (Difficulty concentrating)" },
    { id: 10, text: "10. 頭の重さ (Fullness of head)" },
    { id: 11, text: "11. 視界のぼやけ (Blurred vision)" },
    { id: 12, text: "12. めまい(目を開けた状態) (Dizzy eyes open)" },
    { id: 13, text: "13. めまい(目を閉じた状態) (Dizzy eyes closed)" },
    { id: 14, text: "14. 回転性のめまい (Vertigo)" },
    { id: 15, text: "15. 胃の不快感 (Stomach awareness)" },
    { id: 16, text: "16. げっぷ (Burping)" }
];

const OPTIONS = [
    { val: 0, text: "0: 全くなし (None)" },
    { val: 1, text: "1: わずかにあり (Slight)" },
    { val: 2, text: "2: 中程度あり (Moderate)" },
    { val: 3, text: "3: 強くあり (Severe)" }
];

// --- State Variables ---
let currentPhase = 0;
let subjectId = "";
let results = {};
let timerInterval = null;
let timerTimeLeft = 0;
let timerTotalDuration = 0;

// SVG Dasharray circumference: 2 * Math.PI * 85 = ~534
const CIRCUMFERENCE = 534;

// --- DOM Elements ---
const progressBarFill = document.getElementById("progress-bar-fill");
const stepLabel = document.getElementById("step-label");

const phaseSections = {
    0: document.getElementById("phase-0"),
    questionnaire: document.getElementById("phase-questionnaire"),
    timer: document.getElementById("phase-timer"),
    success: document.getElementById("phase-success")
};

// Phase 0 elements
const inputSubjectId = document.getElementById("subject-id");
const warningSubjectId = document.getElementById("subject-warning");
const btnStart = document.getElementById("btn-start");

// Questionnaire elements
const questionnaireTitle = document.getElementById("questionnaire-title");
const questionsContainer = document.getElementById("questions-container");
const ssqForm = document.getElementById("ssq-form");

// Timer elements
const timerTitle = document.getElementById("timer-title");
const timerSubtitle = document.getElementById("timer-subtitle");
const timerTime = document.getElementById("timer-time");
const timerProgressCircle = document.getElementById("timer-progress-circle");
const instructionText = document.getElementById("instruction-text");
const btnTimerSkip = document.getElementById("btn-timer-skip");
const btnTimerComplete = document.getElementById("btn-timer-complete");

// Success elements
const summarySubjectId = document.getElementById("summary-subject-id");
const summaryDate = document.getElementById("summary-date");
const btnDownloadCsv = document.getElementById("btn-download-csv");
const btnReset = document.getElementById("btn-reset");

// --- Helper: Web Audio API synth beep ---
function playBeep() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 frequency
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.6);
    } catch (e) {
        console.warn("Beep audio blocked or unsupported: ", e);
    }
}

// --- Navigation & State Machine ---
function setPhase(phase) {
    currentPhase = phase;
    updateProgressBar();

    // Hide all sections first
    Object.values(phaseSections).forEach(section => {
        section.classList.add("hidden");
    });

    // Determine which template section to show based on phase
    if (phase === 0) {
        phaseSections[0].classList.remove("hidden");
        inputSubjectId.focus();
    } else if ([1, 3, 5, 7].includes(phase)) {
        renderQuestionnairePhase(phase);
        phaseSections.questionnaire.classList.remove("hidden");
        // Scroll questions list back to top
        questionsContainer.scrollTop = 0;
    } else if ([2, 4, 6].includes(phase)) {
        setupTimerPhase(phase);
        phaseSections.timer.classList.remove("hidden");
    } else if (phase === 8) {
        saveResults();
        renderSuccessPhase();
        phaseSections.success.classList.remove("hidden");
    }
}

function updateProgressBar() {
    // Total phases are 8 (from 0 to 8)
    const percentage = (currentPhase / 8) * 100;
    progressBarFill.style.width = `${percentage}%`;

    const labels = {
        0: "準備 (Phase 0/8)",
        1: "SSQ① 視聴前 (Phase 1/8)",
        2: "映像① 視聴 (Phase 2/8)",
        3: "SSQ① 視聴後 (Phase 3/8)",
        4: "休憩 (Phase 4/8)",
        5: "SSQ② 視聴前 (Phase 5/8)",
        6: "映像② 視聴 (Phase 6/8)",
        7: "SSQ② 視聴後 (Phase 7/8)",
        8: "完了 (Phase 8/8)"
    };
    stepLabel.textContent = labels[currentPhase] || `進行中 (Phase ${currentPhase}/8)`;
}

// --- Phase 0: Setup ---
btnStart.addEventListener("click", () => {
    const val = inputSubjectId.value.trim();
    if (val === "") {
        warningSubjectId.classList.remove("hidden");
        inputSubjectId.classList.add("input-error");
    } else {
        warningSubjectId.classList.add("hidden");
        inputSubjectId.classList.remove("input-error");
        subjectId = val;
        results["Subject_ID"] = subjectId;
        
        // Format Date exactly as python did: YYYY-MM-DD HH:MM:SS
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        results["Date"] = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;

        setPhase(1);
    }
});

// Allow enter key in input
inputSubjectId.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        btnStart.click();
    }
});

// --- Phase 1, 3, 5, 7: Questionnaire Generator ---
function renderQuestionnairePhase(phase) {
    const titles = {
        1: "【前半：負担の少ない条件】 視聴前 SSQ①",
        3: "【前半：負担の少ない条件】 視聴後 SSQ①",
        5: "【後半：負担の大きい条件】 視聴前 SSQ②",
        7: "【後半：負担の大きい条件】 視聴後 SSQ②"
    };

    questionnaireTitle.textContent = titles[phase];
    questionsContainer.innerHTML = "";

    QUESTIONS.forEach((q) => {
        const item = document.createElement("div");
        item.className = "question-item";

        const questionText = document.createElement("div");
        questionText.className = "question-text";
        questionText.textContent = q.text;
        item.appendChild(questionText);

        const optionsGrid = document.createElement("div");
        optionsGrid.className = "options-grid";

        OPTIONS.forEach((opt) => {
            const wrapper = document.createElement("label");
            wrapper.className = "radio-tile-wrapper";

            const input = document.createElement("input");
            input.type = "radio";
            input.name = `q-${q.id}`;
            input.value = opt.val;
            input.required = true;

            // Pre-select if we already have it in state
            const stateKey = `Phase_${phase}_${q.id}`;
            if (results[stateKey] === opt.val) {
                input.checked = true;
            } else if (opt.val === 0 && results[stateKey] === undefined) {
                // Default select '0' for convenience, but require review
                input.checked = true;
            }

            const tile = document.createElement("span");
            tile.className = "radio-tile";
            tile.textContent = opt.text.split(":")[1].trim(); // Display only English/Japanese short text

            wrapper.appendChild(input);
            wrapper.appendChild(tile);
            optionsGrid.appendChild(wrapper);
        });

        item.appendChild(optionsGrid);
        questionsContainer.appendChild(item);
    });
}

// Questionnaire Form Submit Handler
ssqForm.addEventListener("submit", (e) => {
    e.preventDefault();
    
    // Save answers into results object
    QUESTIONS.forEach((q) => {
        const selected = document.querySelector(`input[name="q-${q.id}"]:checked`);
        if (selected) {
            results[`Phase_${currentPhase}_${q.id}`] = parseInt(selected.value);
        }
    });

    setPhase(currentPhase + 1);
});

// --- Phase 2, 4, 6: Timer Logic ---
function setupTimerPhase(phase) {
    // Stop any existing timer first
    if (timerInterval) clearInterval(timerInterval);

    const config = {
        2: {
            title: "【前半：負担の少ない条件】 映像視聴",
            subtitle: "「最適値」の映像を、3分間見続けてください。",
            duration: 180 // 3 minutes = 180 seconds
        },
        4: {
            title: "被験者 休憩期間",
            subtitle: "15〜30分程度、目を閉じるなどして休憩してください。",
            duration: 900 // 15 minutes = 900 seconds
        },
        6: {
            title: "【後半：負担の大きい条件】 映像視聴",
            subtitle: "「従来手法 (65mm)」の映像を、3分間見続けてください。",
            duration: 180 // 3 minutes = 180 seconds
        }
    };

    const currentConfig = config[phase];
    timerTitle.textContent = currentConfig.title;
    instructionText.textContent = currentConfig.subtitle;
    
    timerTotalDuration = currentConfig.duration;
    timerTimeLeft = timerTotalDuration;
    
    btnTimerComplete.disabled = true;
    btnTimerSkip.disabled = false;

    updateTimerDisplay();
    
    // Start countdown interval
    timerInterval = setInterval(() => {
        timerTimeLeft--;
        updateTimerDisplay();

        if (timerTimeLeft <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            playBeep();
            btnTimerComplete.disabled = false;
            btnTimerSkip.disabled = true;
            
            // Add a visual glow/pulse to the complete button to grab attention
            btnTimerComplete.classList.add("pulse-glow");
        }
    }, 1000);
}

function updateTimerDisplay() {
    const mins = String(Math.floor(timerTimeLeft / 60)).padStart(2, '0');
    const secs = String(timerTimeLeft % 60).padStart(2, '0');
    timerTime.textContent = `${mins}:${secs}`;

    // SVG Circular animation offset calculation
    const progressFraction = timerTimeLeft / timerTotalDuration;
    const offset = CIRCUMFERENCE * (1 - progressFraction);
    timerProgressCircle.style.strokeDashoffset = offset;
}

// Timer buttons click handlers
btnTimerSkip.addEventListener("click", () => {
    if (confirm("タイマーをスキップして次のフェーズへ進みますか？")) {
        if (timerInterval) clearInterval(timerInterval);
        setPhase(currentPhase + 1);
    }
});

btnTimerComplete.addEventListener("click", () => {
    btnTimerComplete.classList.remove("pulse-glow");
    setPhase(currentPhase + 1);
});

// --- Phase 8: Success, Export & Reset ---
function renderSuccessPhase() {
    summarySubjectId.textContent = results["Subject_ID"] || "-";
    summaryDate.textContent = results["Date"] || "-";
}

function saveResults() {
    // Send answers to Flask backend /api/save
    fetch("/api/save", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(results)
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        console.log("Success save response:", data);
    })
    .catch(error => {
        console.error("Failed to automatically save results to server:", error);
    });
}

// Generate CSV string and trigger download in browser
function downloadCSV() {
    // Prepare header row
    const headers = ["Subject_ID", "Date"];
    const orderedPhases = [1, 3, 5, 7];
    
    orderedPhases.forEach(phase => {
        for (let q = 1; q <= 16; q++) {
            headers.push(`Phase_${phase}_${q}`);
        }
    });

    // Create value row
    const values = [
        `"${results["Subject_ID"] || ""}"`,
        `"${results["Date"] || ""}"`
    ];

    orderedPhases.forEach(phase => {
        for (let q = 1; q <= 16; q++) {
            const val = results[`Phase_${phase}_${q}`];
            values.push(val !== undefined ? val : "");
        }
    });

    // Create CSV text representation
    const csvContent = "\ufeff" + headers.join(",") + "\n" + values.join(",");
    
    // Blob creation
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8-sig;" });
    const url = URL.createObjectURL(blob);
    
    // Link trigger download
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `ssq_${results["Subject_ID"] || "subject"}_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

btnDownloadCsv.addEventListener("click", downloadCSV);

btnReset.addEventListener("click", () => {
    if (confirm("次の被験者の測定を開始します。現在の回答内容はリセットされます。")) {
        results = {};
        subjectId = "";
        inputSubjectId.value = "";
        setPhase(0);
    }
});

// --- Initialize App ---
document.addEventListener("DOMContentLoaded", () => {
    setPhase(0);
});
