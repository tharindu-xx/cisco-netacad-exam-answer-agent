// content.js — Cisco Quiz Agent
// Injected into NetAcad & SkillsForAll quiz pages
// Uses Shadow DOM for full CSS isolation from the host page

(function () {
  'use strict';

  // Prevent double-injection
  if (document.getElementById('cqa-shadow-host')) return;

  // ─── CONSTANTS ───────────────────────────────────────────────────────────────
  const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

  const QUESTION_SELECTORS = [
    '[class*="question-text"]',
    '[class*="questionText"]',
    '[class*="question_text"]',
    '[class*="quiz-question"]',
    '[class*="quizQuestion"]',
    '.question',
    '.activity-question',
    '[data-testid*="question"]',
    'h2.ng-binding',
    '.panel-body > p',
    'p.stem',
    '.stem',
    'fieldset legend',
    '.question-stem',
  ];

  const MCQ_SELECTORS = [
    '[class*="answer-choice"]',
    '[class*="answerChoice"]',
    '[class*="option-text"]',
    '[class*="optionText"]',
    'label.ng-binding',
    '.radio-label',
    'label[for*="answer"]',
    'label[for*="option"]',
    '.answer-label',
    'li.answer',
  ];

  const MATCHING_LEFT_SELECTORS = [
    '[class*="drag-item"]',
    '[class*="dragItem"]',
    '[class*="draggable"]',
    '.match-left li',
    '.left-col li',
    '[class*="left-item"]',
  ];

  const MATCHING_RIGHT_SELECTORS = [
    '[class*="drop-target"]',
    '[class*="dropTarget"]',
    '[class*="droppable"]',
    '.match-right li',
    '.right-col li',
    '[class*="right-item"]',
  ];

  // ─── SYSTEM PROMPT ───────────────────────────────────────────────────────────
  const SYSTEM_PROMPT = `You are an expert AI tutor for the Cisco IT Support Essentials course. You help students answer quiz and exam questions accurately.

The course covers: computer hardware, operating systems (Windows/Linux/macOS), networking fundamentals (IP, DNS, DHCP, OSI model), IT security basics, troubleshooting methodology, cloud computing, and technical support skills.

The user will give you a quiz question with its type and options. You MUST respond ONLY with valid JSON and nothing else.

For MCQ (multiple choice), respond:
{
  "type": "mcq",
  "correct_option": "A" | "B" | "C" | "D" | "E",
  "answer_text": "exact text of correct option",
  "reasoning": "concise explanation of why this answer is correct",
  "concept": "the IT concept being tested",
  "wrong_options": {"B": "why B is wrong", "C": "why C is wrong"}
}

For Matching, respond:
{
  "type": "matching",
  "matches": [
    {"left": "exact term from left column", "right": "exact matching item from right column"}
  ],
  "reasoning": "brief overall explanation",
  "concept": "the IT concept being tested"
}

For True/False, respond:
{
  "type": "truefalse",
  "answer": "True" or "False",
  "reasoning": "why this is true or false",
  "concept": "the IT concept being tested"
}

For Fill in the Blank, respond:
{
  "type": "fillblank",
  "answer": "the word or phrase that goes in the blank",
  "reasoning": "brief explanation",
  "concept": "the IT concept being tested"
}

For Ordering/Sequence, respond:
{
  "type": "ordering",
  "sequence": ["First item", "Second item", "Third item"],
  "reasoning": "why this order is correct",
  "concept": "the IT concept being tested"
}

Always be accurate and concise. If unsure, provide the most likely answer based on Cisco curriculum.`;

  // ─── PANEL CSS (embedded for Shadow DOM) ─────────────────────────────────────
  const PANEL_CSS = `
    * { box-sizing: border-box; margin: 0; padding: 0; }

    :host {
      all: initial;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    }

    #cqa-panel {
      position: fixed;
      right: 0;
      top: 50%;
      transform: translateY(-50%);
      width: 400px;
      height: 85vh;
      max-height: 720px;
      min-height: 400px;
      background: #0d1117;
      border: 1px solid #1e2939;
      border-right: none;
      border-radius: 16px 0 0 16px;
      box-shadow: -8px 0 40px rgba(0, 0, 0, 0.6), -2px 0 0 #049FD9;
      display: flex;
      flex-direction: column;
      z-index: 2147483647;
      color: #e6edf3;
      transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.35s ease;
      overflow: hidden;
    }

    #cqa-panel.cqa-hidden {
      transform: translateY(-50%) translateX(calc(100% + 10px));
      opacity: 0;
      pointer-events: none;
    }

    #cqa-panel.cqa-minimized {
      height: 54px;
      min-height: 54px;
    }

    /* ── Trigger button ── */
    #cqa-trigger {
      position: fixed;
      right: 0;
      top: 50%;
      transform: translateY(-50%);
      width: 48px;
      height: 80px;
      background: linear-gradient(180deg, #049FD9, #0277b5);
      border: none;
      border-radius: 12px 0 0 12px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
      z-index: 2147483646;
      box-shadow: -4px 0 20px rgba(4, 159, 217, 0.4);
      transition: all 0.2s ease;
    }

    #cqa-trigger:hover {
      width: 54px;
      box-shadow: -6px 0 28px rgba(4, 159, 217, 0.6);
    }

    #cqa-trigger.cqa-open {
      right: 400px;
    }

    #cqa-trigger-icon {
      font-size: 20px;
      line-height: 1;
    }

    #cqa-trigger-label {
      font-size: 9px;
      font-weight: 700;
      color: white;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      writing-mode: vertical-rl;
      text-orientation: mixed;
      transform: rotate(180deg);
    }

    /* ── Header ── */
    #cqa-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px;
      border-bottom: 1px solid #1e2939;
      background: #0d1117;
      flex-shrink: 0;
    }

    #cqa-logo {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      font-weight: 700;
      color: #e6edf3;
    }

    #cqa-logo-icon {
      width: 28px;
      height: 28px;
      background: linear-gradient(135deg, #049FD9, #0277b5);
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
    }

    #cqa-logo-text span {
      color: #049FD9;
    }

    #cqa-header-actions {
      display: flex;
      gap: 4px;
    }

    .cqa-hbtn {
      width: 28px;
      height: 28px;
      background: transparent;
      border: 1px solid #21262d;
      border-radius: 6px;
      color: #8b949e;
      cursor: pointer;
      font-size: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s ease;
    }

    .cqa-hbtn:hover {
      background: #161b22;
      color: #e6edf3;
      border-color: #30363d;
    }

    /* ── Tabs ── */
    #cqa-tabs {
      display: flex;
      border-bottom: 1px solid #1e2939;
      background: #0d1117;
      flex-shrink: 0;
    }

    .cqa-tab {
      flex: 1;
      padding: 10px 4px;
      background: transparent;
      border: none;
      border-bottom: 2px solid transparent;
      color: #8b949e;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      transition: all 0.15s ease;
    }

    .cqa-tab:hover {
      color: #c9d1d9;
      background: #161b22;
    }

    .cqa-tab.active {
      color: #049FD9;
      border-bottom-color: #049FD9;
    }

    /* ── Content area ── */
    #cqa-body {
      flex: 1;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .cqa-tab-panel {
      display: none;
      flex-direction: column;
      height: 100%;
      overflow-y: auto;
      padding: 16px;
    }

    .cqa-tab-panel.active {
      display: flex;
    }

    .cqa-tab-panel::-webkit-scrollbar {
      width: 4px;
    }
    .cqa-tab-panel::-webkit-scrollbar-track {
      background: transparent;
    }
    .cqa-tab-panel::-webkit-scrollbar-thumb {
      background: #30363d;
      border-radius: 4px;
    }

    /* ── Detect tab ── */
    #cqa-detect-status {
      background: #161b22;
      border: 1px solid #21262d;
      border-radius: 10px;
      padding: 14px;
      margin-bottom: 14px;
      font-size: 12px;
      color: #8b949e;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    #cqa-detect-status.found {
      border-color: #238636;
      background: #0d2016;
      color: #3fb950;
    }

    #cqa-detect-status.error {
      border-color: #da3633;
      background: #1e0b0b;
      color: #f85149;
    }

    #cqa-status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #8b949e;
      flex-shrink: 0;
      animation: cqa-pulse 2s infinite;
    }

    #cqa-detect-status.found #cqa-status-dot {
      background: #3fb950;
    }

    #cqa-detect-status.error #cqa-status-dot {
      background: #f85149;
      animation: none;
    }

    @keyframes cqa-pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.4; }
    }

    #cqa-question-preview {
      background: #161b22;
      border: 1px solid #21262d;
      border-radius: 10px;
      padding: 12px;
      margin-bottom: 14px;
      font-size: 12px;
      line-height: 1.6;
      color: #c9d1d9;
      max-height: 100px;
      overflow-y: auto;
      display: none;
    }

    #cqa-question-preview.visible {
      display: block;
    }

    #cqa-question-preview .cqa-qtype {
      font-size: 10px;
      font-weight: 700;
      color: #049FD9;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 6px;
    }

    .cqa-btn {
      width: 100%;
      padding: 12px;
      border: none;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-bottom: 10px;
    }

    .cqa-btn-primary {
      background: linear-gradient(135deg, #049FD9, #0277b5);
      color: white;
    }

    .cqa-btn-primary:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 16px rgba(4, 159, 217, 0.4);
    }

    .cqa-btn-primary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }

    .cqa-btn-secondary {
      background: #161b22;
      color: #c9d1d9;
      border: 1px solid #30363d;
    }

    .cqa-btn-secondary:hover {
      background: #21262d;
      border-color: #49535e;
    }

    /* ── Answer area ── */
    #cqa-answer-area {
      flex: 1;
      margin-top: 10px;
    }

    .cqa-answer-card {
      background: #161b22;
      border: 1px solid #21262d;
      border-radius: 12px;
      overflow: hidden;
    }

    .cqa-answer-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 14px;
      border-bottom: 1px solid #21262d;
      background: #0d2016;
    }

    .cqa-answer-title {
      font-size: 11px;
      font-weight: 700;
      color: #3fb950;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .cqa-answer-body {
      padding: 14px;
    }

    /* MCQ answer */
    .cqa-mcq-answer {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 12px;
    }

    .cqa-option-badge {
      width: 28px;
      height: 28px;
      background: linear-gradient(135deg, #049FD9, #0277b5);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: 700;
      color: white;
      flex-shrink: 0;
    }

    .cqa-answer-text {
      font-size: 13px;
      color: #e6edf3;
      line-height: 1.5;
      font-weight: 500;
    }

    /* Matching answer */
    .cqa-match-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }

    .cqa-match-table th {
      padding: 6px 10px;
      text-align: left;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #8b949e;
      border-bottom: 1px solid #21262d;
    }

    .cqa-match-table td {
      padding: 8px 10px;
      border-bottom: 1px solid #1e2939;
      color: #c9d1d9;
      vertical-align: top;
    }

    .cqa-match-table tr:last-child td {
      border-bottom: none;
    }

    .cqa-match-arrow {
      color: #049FD9;
      font-weight: 700;
      text-align: center !important;
    }

    /* T/F answer */
    .cqa-tf-answer {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }

    .cqa-tf-badge {
      padding: 6px 16px;
      border-radius: 20px;
      font-size: 14px;
      font-weight: 700;
    }

    .cqa-tf-badge.true { background: #0d2016; color: #3fb950; border: 1px solid #238636; }
    .cqa-tf-badge.false { background: #1e0b0b; color: #f85149; border: 1px solid #da3633; }

    /* Ordering */
    .cqa-sequence-list {
      list-style: none;
    }

    .cqa-sequence-list li {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 6px 0;
      font-size: 12px;
      color: #c9d1d9;
      border-bottom: 1px solid #1e2939;
    }

    .cqa-sequence-list li:last-child { border-bottom: none; }

    .cqa-seq-num {
      width: 22px;
      height: 22px;
      background: #049FD9;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      color: white;
      flex-shrink: 0;
    }

    /* Reasoning section */
    .cqa-reasoning {
      margin-top: 12px;
      padding: 10px 12px;
      background: #0d1117;
      border-radius: 8px;
      border-left: 3px solid #049FD9;
    }

    .cqa-reasoning-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #049FD9;
      margin-bottom: 4px;
    }

    .cqa-reasoning-text {
      font-size: 12px;
      color: #8b949e;
      line-height: 1.6;
    }

    .cqa-concept-tag {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-top: 10px;
      padding: 4px 10px;
      background: #1a1d3d;
      border: 1px solid #30369d;
      border-radius: 20px;
      font-size: 11px;
      color: #79c0ff;
    }

    /* Loading state */
    .cqa-loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 30px;
      gap: 14px;
    }

    .cqa-spinner {
      width: 36px;
      height: 36px;
      border: 3px solid #21262d;
      border-top-color: #049FD9;
      border-radius: 50%;
      animation: cqa-spin 0.8s linear infinite;
    }

    @keyframes cqa-spin {
      to { transform: rotate(360deg); }
    }

    .cqa-loading-text {
      font-size: 13px;
      color: #8b949e;
    }

    /* ── Manual tab ── */
    .cqa-label {
      font-size: 11px;
      font-weight: 600;
      color: #8b949e;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 6px;
      display: block;
    }

    .cqa-select, .cqa-textarea {
      width: 100%;
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 8px;
      color: #e6edf3;
      font-size: 12px;
      font-family: inherit;
      padding: 10px;
      margin-bottom: 12px;
      outline: none;
      transition: border-color 0.15s ease;
    }

    .cqa-select:focus, .cqa-textarea:focus {
      border-color: #049FD9;
    }

    .cqa-textarea {
      resize: vertical;
      min-height: 80px;
      line-height: 1.5;
    }

    .cqa-option-rows {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 12px;
    }

    .cqa-option-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .cqa-option-letter {
      width: 24px;
      height: 24px;
      background: #21262d;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      color: #8b949e;
      flex-shrink: 0;
    }

    .cqa-option-input {
      flex: 1;
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      color: #e6edf3;
      font-size: 12px;
      font-family: inherit;
      padding: 7px 10px;
      outline: none;
    }

    .cqa-option-input:focus { border-color: #049FD9; }

    /* ── History tab ── */
    .cqa-history-item {
      background: #161b22;
      border: 1px solid #21262d;
      border-radius: 10px;
      padding: 12px;
      margin-bottom: 10px;
      cursor: pointer;
      transition: border-color 0.15s ease;
    }

    .cqa-history-item:hover {
      border-color: #30363d;
    }

    .cqa-history-q {
      font-size: 12px;
      color: #c9d1d9;
      margin-bottom: 6px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .cqa-history-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .cqa-history-type {
      font-size: 10px;
      padding: 2px 8px;
      border-radius: 10px;
      background: #1a2d3a;
      color: #049FD9;
      font-weight: 600;
      text-transform: uppercase;
    }

    .cqa-history-time {
      font-size: 10px;
      color: #484f58;
    }

    .cqa-empty-state {
      text-align: center;
      padding: 40px 20px;
      color: #484f58;
      font-size: 13px;
    }

    .cqa-empty-icon {
      font-size: 32px;
      margin-bottom: 10px;
    }

    /* ── Settings tab ── */
    .cqa-settings-group {
      margin-bottom: 20px;
    }

    .cqa-settings-title {
      font-size: 12px;
      font-weight: 700;
      color: #e6edf3;
      margin-bottom: 4px;
    }

    .cqa-settings-desc {
      font-size: 11px;
      color: #8b949e;
      margin-bottom: 10px;
      line-height: 1.5;
    }

    .cqa-input {
      width: 100%;
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 8px;
      color: #e6edf3;
      font-size: 12px;
      font-family: 'Courier New', monospace;
      padding: 10px;
      outline: none;
      transition: border-color 0.15s ease;
      margin-bottom: 10px;
    }

    .cqa-input:focus { border-color: #049FD9; }

    .cqa-badge-saved {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      background: #0d2016;
      border: 1px solid #238636;
      border-radius: 20px;
      font-size: 11px;
      color: #3fb950;
      margin-left: 8px;
      opacity: 0;
      transition: opacity 0.3s ease;
    }

    .cqa-badge-saved.show { opacity: 1; }

    .cqa-divider {
      height: 1px;
      background: #21262d;
      margin: 16px 0;
    }

    .cqa-info-box {
      background: #111d2b;
      border: 1px solid #1a3a5c;
      border-radius: 8px;
      padding: 12px;
      font-size: 11px;
      color: #79c0ff;
      line-height: 1.6;
    }

    /* Error */
    .cqa-error {
      background: #1e0b0b;
      border: 1px solid #da3633;
      border-radius: 10px;
      padding: 14px;
      font-size: 12px;
      color: #f85149;
      line-height: 1.5;
    }
  `;

  // ─── PANEL HTML ───────────────────────────────────────────────────────────────
  const PANEL_HTML = `
    <div id="cqa-panel" class="cqa-hidden">
      <div id="cqa-header">
        <div id="cqa-logo">
          <div id="cqa-logo-icon">🧠</div>
          <div id="cqa-logo-text">Cisco <span>Quiz Agent</span></div>
        </div>
        <div id="cqa-header-actions">
          <button class="cqa-hbtn" id="cqa-minimize-btn" title="Minimize">−</button>
          <button class="cqa-hbtn" id="cqa-close-btn" title="Close">×</button>
        </div>
      </div>

      <div id="cqa-tabs">
        <button class="cqa-tab active" data-tab="detect">🔍 Auto</button>
        <button class="cqa-tab" data-tab="manual">✏️ Manual</button>
        <button class="cqa-tab" data-tab="history">📋 History</button>
        <button class="cqa-tab" data-tab="settings">⚙️</button>
      </div>

      <div id="cqa-body">

        <!-- AUTO DETECT TAB -->
        <div class="cqa-tab-panel active" id="cqa-panel-detect">
          <div id="cqa-detect-status">
            <div id="cqa-status-dot"></div>
            <div id="cqa-status-text">Scanning page for quiz questions…</div>
          </div>
          <div id="cqa-question-preview"></div>
          <button class="cqa-btn cqa-btn-primary" id="cqa-detect-btn">🔍 Detect Question</button>
          <button class="cqa-btn cqa-btn-primary" id="cqa-solve-btn" disabled>🤖 Solve with AI</button>
          <button class="cqa-btn cqa-btn-secondary" id="cqa-selection-btn">📌 Use Selected Text</button>
          <div id="cqa-answer-area"></div>
        </div>

        <!-- MANUAL TAB -->
        <div class="cqa-tab-panel" id="cqa-panel-manual">
          <label class="cqa-label">Question Type</label>
          <select class="cqa-select" id="cqa-qtype-select">
            <option value="mcq">Multiple Choice (MCQ)</option>
            <option value="truefalse">True / False</option>
            <option value="matching">Matching</option>
            <option value="ordering">Ordering / Sequence</option>
            <option value="fillblank">Fill in the Blank</option>
          </select>

          <label class="cqa-label">Question Text</label>
          <textarea class="cqa-textarea" id="cqa-manual-question" placeholder="Paste or type the question here…" rows="4"></textarea>

          <div id="cqa-mcq-options">
            <label class="cqa-label">Answer Options</label>
            <div class="cqa-option-rows">
              <div class="cqa-option-row"><div class="cqa-option-letter">A</div><input class="cqa-option-input" placeholder="Option A…"></div>
              <div class="cqa-option-row"><div class="cqa-option-letter">B</div><input class="cqa-option-input" placeholder="Option B…"></div>
              <div class="cqa-option-row"><div class="cqa-option-letter">C</div><input class="cqa-option-input" placeholder="Option C…"></div>
              <div class="cqa-option-row"><div class="cqa-option-letter">D</div><input class="cqa-option-input" placeholder="Option D…"></div>
            </div>
          </div>

          <div id="cqa-matching-options" style="display:none">
            <label class="cqa-label">Left Column (Terms)</label>
            <textarea class="cqa-textarea" id="cqa-match-left" placeholder="One term per line…" rows="4"></textarea>
            <label class="cqa-label">Right Column (Definitions)</label>
            <textarea class="cqa-textarea" id="cqa-match-right" placeholder="One definition per line…" rows="4"></textarea>
          </div>

          <button class="cqa-btn cqa-btn-primary" id="cqa-manual-solve-btn">🤖 Solve with AI</button>
          <div id="cqa-manual-answer-area"></div>
        </div>

        <!-- HISTORY TAB -->
        <div class="cqa-tab-panel" id="cqa-panel-history">
          <div id="cqa-history-list">
            <div class="cqa-empty-state">
              <div class="cqa-empty-icon">📭</div>
              No questions solved yet in this session.
            </div>
          </div>
        </div>

        <!-- SETTINGS TAB -->
        <div class="cqa-tab-panel" id="cqa-panel-settings">
          <div class="cqa-settings-group">
            <div class="cqa-settings-title">Gemini API Key</div>
            <div class="cqa-settings-desc">Get your free key at <strong>aistudio.google.com</strong> → Get API Key → Create API Key</div>
            <input class="cqa-input" type="password" id="cqa-api-key-input" placeholder="AIzaSy…">
            <button class="cqa-btn cqa-btn-primary" id="cqa-save-key-btn">💾 Save Key<span class="cqa-badge-saved" id="cqa-saved-badge">✓ Saved</span></button>
          </div>
          <div class="cqa-divider"></div>
          <div class="cqa-settings-group">
            <div class="cqa-settings-title">About</div>
            <div class="cqa-info-box">
              🤖 <strong>Cisco Quiz Agent v1.0</strong><br>
              AI model: Gemini 1.5 Flash<br>
              Works on: netacad.com, skillsforall.com<br>
              Supports: MCQ, Matching, True/False, Ordering, Fill-in-blank
            </div>
          </div>
          <div class="cqa-divider"></div>
          <button class="cqa-btn cqa-btn-secondary" id="cqa-clear-history-btn">🗑️ Clear Session History</button>
        </div>

      </div>
    </div>
  `;

  // ─── SETUP SHADOW DOM ─────────────────────────────────────────────────────────
  const shadowHost = document.createElement('div');
  shadowHost.id = 'cqa-shadow-host';
  shadowHost.style.cssText = 'all: initial; position: fixed; z-index: 2147483647; top: 0; left: 0;';
  document.body.appendChild(shadowHost);

  const shadow = shadowHost.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = PANEL_CSS;
  shadow.appendChild(style);

  const wrapper = document.createElement('div');
  wrapper.innerHTML = PANEL_HTML;
  shadow.appendChild(wrapper);

  // ── Trigger button
  const trigger = document.createElement('button');
  trigger.id = 'cqa-trigger';
  trigger.innerHTML = `<span id="cqa-trigger-icon">🧠</span><span id="cqa-trigger-label">Quiz AI</span>`;
  trigger.style.cssText = `
    position: fixed; right: 0; top: 50%; transform: translateY(-50%);
    width: 48px; height: 80px;
    background: linear-gradient(180deg, #049FD9, #0277b5);
    border: none; border-radius: 12px 0 0 12px;
    cursor: pointer; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 6px;
    z-index: 2147483646; box-shadow: -4px 0 20px rgba(4,159,217,0.4);
    transition: all 0.2s ease; font-family: 'Segoe UI', sans-serif;
  `;
  document.body.appendChild(trigger);

  // ─── STATE ───────────────────────────────────────────────────────────────────
  let currentQuestion = null;
  let sessionHistory = [];
  let apiKey = '';
  let isPanelOpen = false;
  let isMinimized = false;

  // ─── DOM REFS ─────────────────────────────────────────────────────────────────
  const panel        = shadow.getElementById('cqa-panel');
  const detectStatus = shadow.getElementById('cqa-detect-status');
  const statusDot    = shadow.getElementById('cqa-status-dot');
  const statusText   = shadow.getElementById('cqa-status-text');
  const qPreview     = shadow.getElementById('cqa-question-preview');
  const detectBtn    = shadow.getElementById('cqa-detect-btn');
  const solveBtn     = shadow.getElementById('cqa-solve-btn');
  const selectionBtn = shadow.getElementById('cqa-selection-btn');
  const answerArea   = shadow.getElementById('cqa-answer-area');
  const manualAnswerArea = shadow.getElementById('cqa-manual-answer-area');
  const qtypeSelect  = shadow.getElementById('cqa-qtype-select');
  const manualQ      = shadow.getElementById('cqa-manual-question');
  const matchLeft    = shadow.getElementById('cqa-match-left');
  const matchRight   = shadow.getElementById('cqa-match-right');
  const mcqOptions   = shadow.getElementById('cqa-mcq-options');
  const matchOptions = shadow.getElementById('cqa-matching-options');
  const manualSolve  = shadow.getElementById('cqa-manual-solve-btn');
  const historyList  = shadow.getElementById('cqa-history-list');
  const apiKeyInput  = shadow.getElementById('cqa-api-key-input');
  const saveKeyBtn   = shadow.getElementById('cqa-save-key-btn');
  const savedBadge   = shadow.getElementById('cqa-saved-badge');
  const clearHistBtn = shadow.getElementById('cqa-clear-history-btn');
  const minimizeBtn  = shadow.getElementById('cqa-minimize-btn');
  const closeBtn     = shadow.getElementById('cqa-close-btn');

  // ─── INIT ─────────────────────────────────────────────────────────────────────
  chrome.storage.local.get(['cqa_api_key'], (result) => {
    if (result.cqa_api_key) {
      apiKey = result.cqa_api_key;
      apiKeyInput.value = apiKey;
    }
  });

  // ─── PANEL TOGGLE ─────────────────────────────────────────────────────────────
  function openPanel() {
    isPanelOpen = true;
    panel.classList.remove('cqa-hidden');
    trigger.style.right = '400px';
    if (!apiKey) switchTab('settings');
  }

  function closePanel() {
    isPanelOpen = false;
    panel.classList.add('cqa-hidden');
    trigger.style.right = '0';
  }

  trigger.addEventListener('click', () => {
    isPanelOpen ? closePanel() : openPanel();
  });

  closeBtn.addEventListener('click', closePanel);

  minimizeBtn.addEventListener('click', () => {
    isMinimized = !isMinimized;
    panel.classList.toggle('cqa-minimized', isMinimized);
    minimizeBtn.textContent = isMinimized ? '+' : '−';
  });

  // ─── TABS ─────────────────────────────────────────────────────────────────────
  shadow.querySelectorAll('.cqa-tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  function switchTab(tabName) {
    shadow.querySelectorAll('.cqa-tab').forEach(t => t.classList.remove('active'));
    shadow.querySelectorAll('.cqa-tab-panel').forEach(p => p.classList.remove('active'));
    const tabBtn = shadow.querySelector(`.cqa-tab[data-tab="${tabName}"]`);
    const tabPanel = shadow.getElementById(`cqa-panel-${tabName}`);
    if (tabBtn) tabBtn.classList.add('active');
    if (tabPanel) tabPanel.classList.add('active');
  }

  // ─── QUESTION TYPE SWITCHER (Manual tab) ─────────────────────────────────────
  qtypeSelect.addEventListener('change', () => {
    const type = qtypeSelect.value;
    mcqOptions.style.display = (type === 'mcq') ? 'block' : 'none';
    matchOptions.style.display = (type === 'matching') ? 'block' : 'none';
  });

  // ─── QUESTION DETECTION ───────────────────────────────────────────────────────
  function trySelector(selectors) {
    for (const sel of selectors) {
      try {
        const el = document.querySelector(sel);
        if (el && el.innerText && el.innerText.trim().length > 10) return el;
      } catch (e) {}
    }
    return null;
  }

  function tryAll(selectors) {
    for (const sel of selectors) {
      try {
        const els = [...document.querySelectorAll(sel)].filter(e => e.innerText && e.innerText.trim().length > 2);
        if (els.length > 0) return els;
      } catch (e) {}
    }
    return [];
  }

  function detectQuestionType() {
    // True/False detection: look for radio buttons with True/False labels
    const allLabels = [...document.querySelectorAll('label')].map(l => l.innerText.trim().toLowerCase());
    const hasTF = allLabels.some(l => l === 'true') && allLabels.some(l => l === 'false');

    // Matching detection: two-column drag-drop
    const leftItems = tryAll(MATCHING_LEFT_SELECTORS);
    const rightItems = tryAll(MATCHING_RIGHT_SELECTORS);
    const hasMatching = leftItems.length > 0 && rightItems.length > 0;

    // MCQ: radio buttons or checkboxes
    const radios = document.querySelectorAll('input[type="radio"], input[type="checkbox"]');

    if (hasMatching) return 'matching';
    if (hasTF && radios.length === 2) return 'truefalse';
    if (radios.length >= 2) return 'mcq';
    return 'fillblank';
  }

  function extractQuestion() {
    const questionEl = trySelector(QUESTION_SELECTORS);
    if (!questionEl) return null;

    const questionText = questionEl.innerText.trim();
    const qtype = detectQuestionType();

    if (qtype === 'matching') {
      const leftEls = tryAll(MATCHING_LEFT_SELECTORS);
      const rightEls = tryAll(MATCHING_RIGHT_SELECTORS);
      return {
        type: 'matching',
        question: questionText,
        leftItems: leftEls.map(e => e.innerText.trim()).filter(Boolean),
        rightItems: rightEls.map(e => e.innerText.trim()).filter(Boolean),
      };
    }

    if (qtype === 'truefalse') {
      return { type: 'truefalse', question: questionText };
    }

    if (qtype === 'mcq') {
      const optionEls = tryAll(MCQ_SELECTORS);
      const options = optionEls
        .map(e => e.innerText.trim())
        .filter(t => t.length > 0)
        .slice(0, 6);
      return { type: 'mcq', question: questionText, options };
    }

    // Fill in blank or unknown
    const inputEl = document.querySelector('input[type="text"], input[type="search"]');
    const blankText = questionEl.innerText.trim();
    return { type: 'fillblank', question: blankText };
  }

  detectBtn.addEventListener('click', () => {
    answerArea.innerHTML = '';
    const q = extractQuestion();
    if (!q) {
      setStatus('error', 'No question found. Try the Manual tab or select text on the page.');
      solveBtn.disabled = true;
      qPreview.classList.remove('visible');
      return;
    }
    currentQuestion = q;
    setStatus('found', `Detected: ${q.type.toUpperCase()} question`);
    showPreview(q);
    solveBtn.disabled = false;
  });

  // Use selected text
  selectionBtn.addEventListener('click', () => {
    const sel = window.getSelection().toString().trim();
    if (!sel || sel.length < 10) {
      setStatus('error', 'Please select some text on the quiz page first, then click this button.');
      return;
    }
    currentQuestion = { type: 'mcq', question: sel, options: [] };
    setStatus('found', 'Using selected text as question.');
    showPreview(currentQuestion);
    solveBtn.disabled = false;
  });

  solveBtn.addEventListener('click', () => {
    if (!currentQuestion) return;
    solveQuestion(currentQuestion, answerArea);
  });

  // ─── MANUAL SOLVE ─────────────────────────────────────────────────────────────
  manualSolve.addEventListener('click', () => {
    const type = qtypeSelect.value;
    const question = manualQ.value.trim();
    if (!question) return;

    let qData = { type, question };

    if (type === 'mcq') {
      const inputs = shadow.querySelectorAll('#cqa-mcq-options .cqa-option-input');
      const options = [...inputs].map(i => i.value.trim()).filter(Boolean);
      qData.options = options;
    }
    if (type === 'matching') {
      const left = matchLeft.value.split('\n').map(l => l.trim()).filter(Boolean);
      const right = matchRight.value.split('\n').map(l => l.trim()).filter(Boolean);
      qData.leftItems = left;
      qData.rightItems = right;
    }

    currentQuestion = qData;
    solveQuestion(qData, manualAnswerArea);
    switchTab('detect');
    setTimeout(() => switchTab('manual'), 0);
  });

  // ─── STATUS UI ────────────────────────────────────────────────────────────────
  function setStatus(type, text) {
    detectStatus.className = type;
    statusText.textContent = text;
  }

  function showPreview(q) {
    const typeLabels = {
      mcq: 'Multiple Choice', matching: 'Matching',
      truefalse: 'True / False', fillblank: 'Fill in the Blank', ordering: 'Ordering'
    };
    qPreview.innerHTML = `
      <div class="cqa-qtype">${typeLabels[q.type] || q.type}</div>
      ${escHtml(q.question).substring(0, 200)}${q.question.length > 200 ? '…' : ''}
    `;
    qPreview.classList.add('visible');
  }

  // ─── GEMINI API CALL ─────────────────────────────────────────────────────────
  async function solveQuestion(qData, targetEl) {
    if (!apiKey) {
      switchTab('settings');
      return;
    }

    targetEl.innerHTML = `
      <div class="cqa-loading">
        <div class="cqa-spinner"></div>
        <div class="cqa-loading-text">Asking Gemini AI…</div>
      </div>`;
    solveBtn.disabled = true;

    const prompt = buildPrompt(qData);

    try {
      const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            { role: 'user', parts: [{ text: SYSTEM_PROMPT }] },
            { role: 'model', parts: [{ text: 'Understood. I will respond only with valid JSON.' }] },
            { role: 'user', parts: [{ text: prompt }] }
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 1024,
          }
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('AI returned an unexpected response format.');

      const answer = JSON.parse(jsonMatch[0]);
      renderAnswer(answer, targetEl);
      addToHistory(qData, answer);

    } catch (err) {
      targetEl.innerHTML = `<div class="cqa-error">❌ Error: ${escHtml(err.message)}</div>`;
    } finally {
      solveBtn.disabled = false;
    }
  }

  function buildPrompt(qData) {
    let p = `Question Type: ${qData.type}\n\nQuestion: ${qData.question}\n\n`;

    if (qData.type === 'mcq' && qData.options?.length > 0) {
      p += 'Options:\n';
      qData.options.forEach((opt, i) => {
        p += `${String.fromCharCode(65 + i)}. ${opt}\n`;
      });
    }
    if (qData.type === 'matching') {
      p += 'Left Column (Terms):\n' + (qData.leftItems || []).join('\n') + '\n\n';
      p += 'Right Column (Definitions):\n' + (qData.rightItems || []).join('\n') + '\n';
    }
    if (qData.type === 'truefalse') {
      p += 'Options: True, False\n';
    }

    p += '\nPlease provide the correct answer in JSON format.';
    return p;
  }

  // ─── RENDER ANSWER ────────────────────────────────────────────────────────────
  function renderAnswer(answer, targetEl) {
    let html = `<div class="cqa-answer-card">`;
    html += `<div class="cqa-answer-header">
      <div class="cqa-answer-title">✅ AI Answer</div>
    </div>
    <div class="cqa-answer-body">`;

    if (answer.type === 'mcq') {
      html += `<div class="cqa-mcq-answer">
        <div class="cqa-option-badge">${answer.correct_option || '?'}</div>
        <div class="cqa-answer-text">${escHtml(answer.answer_text || '')}</div>
      </div>`;
    } else if (answer.type === 'matching') {
      html += `<table class="cqa-match-table">
        <tr><th>Term</th><th class="cqa-match-arrow">→</th><th>Match</th></tr>`;
      (answer.matches || []).forEach(m => {
        html += `<tr>
          <td>${escHtml(m.left || '')}</td>
          <td class="cqa-match-arrow">→</td>
          <td>${escHtml(m.right || '')}</td>
        </tr>`;
      });
      html += `</table>`;
    } else if (answer.type === 'truefalse') {
      const cls = answer.answer === 'True' ? 'true' : 'false';
      html += `<div class="cqa-tf-answer">
        <div class="cqa-tf-badge ${cls}">${escHtml(answer.answer || '')}</div>
      </div>`;
    } else if (answer.type === 'fillblank') {
      html += `<div class="cqa-mcq-answer">
        <div class="cqa-option-badge">✓</div>
        <div class="cqa-answer-text">${escHtml(answer.answer || '')}</div>
      </div>`;
    } else if (answer.type === 'ordering') {
      html += `<ol class="cqa-sequence-list">`;
      (answer.sequence || []).forEach((s, i) => {
        html += `<li><div class="cqa-seq-num">${i + 1}</div><span>${escHtml(s)}</span></li>`;
      });
      html += `</ol>`;
    }

    if (answer.reasoning) {
      html += `<div class="cqa-reasoning">
        <div class="cqa-reasoning-label">Why?</div>
        <div class="cqa-reasoning-text">${escHtml(answer.reasoning)}</div>
      </div>`;
    }
    if (answer.concept) {
      html += `<div class="cqa-concept-tag">📚 ${escHtml(answer.concept)}</div>`;
    }

    html += `</div></div>`;
    targetEl.innerHTML = html;
  }

  // ─── HISTORY ─────────────────────────────────────────────────────────────────
  function addToHistory(qData, answer) {
    const entry = {
      id: Date.now(),
      question: qData.question,
      type: qData.type,
      answer,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    sessionHistory.unshift(entry);
    renderHistory();
  }

  function renderHistory() {
    if (sessionHistory.length === 0) {
      historyList.innerHTML = `<div class="cqa-empty-state"><div class="cqa-empty-icon">📭</div>No questions solved yet in this session.</div>`;
      return;
    }
    historyList.innerHTML = sessionHistory.map(e => `
      <div class="cqa-history-item" data-id="${e.id}">
        <div class="cqa-history-q">${escHtml(e.question)}</div>
        <div class="cqa-history-meta">
          <span class="cqa-history-type">${e.type}</span>
          <span class="cqa-history-time">${e.time}</span>
        </div>
      </div>
    `).join('');

    historyList.querySelectorAll('.cqa-history-item').forEach(el => {
      el.addEventListener('click', () => {
        const entry = sessionHistory.find(e => e.id === parseInt(el.dataset.id));
        if (entry) {
          switchTab('detect');
          renderAnswer(entry.answer, answerArea);
          showPreview({ type: entry.type, question: entry.question });
        }
      });
    });
  }

  clearHistBtn.addEventListener('click', () => {
    sessionHistory = [];
    renderHistory();
  });

  // ─── SETTINGS ─────────────────────────────────────────────────────────────────
  saveKeyBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    if (!key) return;
    apiKey = key;
    chrome.storage.local.set({ cqa_api_key: key }, () => {
      savedBadge.classList.add('show');
      setTimeout(() => savedBadge.classList.remove('show'), 2500);
    });
  });

  // ─── UTILITY ─────────────────────────────────────────────────────────────────
  function escHtml(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  // Auto-scan on load
  setTimeout(() => {
    const q = extractQuestion();
    if (q) {
      currentQuestion = q;
      setStatus('found', `Question detected: ${q.type.toUpperCase()}`);
      showPreview(q);
      solveBtn.disabled = false;
    } else {
      setStatus('', 'Click "Detect Question" when on a quiz page.');
    }
  }, 1500);

})();
