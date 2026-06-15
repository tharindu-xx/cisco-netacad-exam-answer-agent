# 🧠 Cisco Quiz Agent

> AI-powered browser extension that automatically reads your NetAcad quiz questions and answers them in real time using Google Gemini.

## Features

- ✅ **Auto-detects** quiz questions on NetAcad pages (no copy-paste needed)
- 🔄 **Supports all question types**: Multiple Choice, Matching, True/False, Fill-in-Blank, Ordering
- 🤖 **AI-powered answers** with step-by-step reasoning via Gemini 2.0 Flash
- 📋 **Session history** — revisit any answered question
- ✏️ **Manual input tab** — type or paste any question for instant analysis
- 🌙 **Premium dark UI** — Eye-friendly panel that slides in from the right

---

## Setup Guide

### Step 1 — Get a Free Gemini API Key

1. Go to **[aistudio.google.com](https://aistudio.google.com)**
2. Sign in with your Google account
3. In the left sidebar, click **"Get API Key"**
4. Click **"Create API key"** → **"Create API key in new project"**
5. Copy the key that appears (starts with `AIzaSy…`)
6. Store it somewhere safe — you'll need it in Step 3

> **Free tier:** 1,500 requests/day with `gemini-2.0-flash` — more than enough for your course.

---

### Step 2 — Load the Extension in Microsoft Edge

1. Open Edge and navigate to: `edge://extensions/`
2. In the top-right corner, enable **"Developer mode"** toggle
3. Click **"Load unpacked"**
4. Browse to and select the `cisco-quiz-agent` folder
5. The extension will appear in your toolbar — click **"Pin"** to keep it visible

---

### Step 3 — Enter Your API Key

**Option A — Via the extension popup:**
1. Click the 🧠 extension icon in your Edge toolbar
2. Paste your API key in the input field
3. Click **💾 Save API Key**

**Option B — Via the in-page panel:**
1. Navigate to any NetAcad quiz page
2. Click the blue **🧠 Quiz AI** button on the right edge of the screen
3. Click the **⚙️** tab in the panel
4. Paste your API key and click **Save Key**

---

## How to Use

### Auto Mode (Recommended)
1. Open a quiz on **netacad.com**
2. Click the **🧠 Quiz AI** button on the right side of the page
3. Click **🔍 Detect Question** — the AI reads the question from the page
4. Click **🤖 Solve with AI** — get your answer with explanation in seconds!

### Manual Mode
1. Open the panel and click the **✏️ Manual** tab
2. Select the question type from the dropdown
3. Type or paste the question and options
4. Click **🤖 Solve with AI**

### Selection Mode
1. **Highlight any text** on the NetAcad page with your mouse
2. Open the panel
3. Click **📌 Use Selected Text**
4. Click **🤖 Solve with AI**

---

## Supported Question Types

| Type | Auto-Detect | Manual Input |
|---|---|---|
| Multiple Choice (MCQ) | ✅ | ✅ |
| True / False | ✅ | ✅ |
| Matching / Drag-Drop | ✅ | ✅ |
| Fill in the Blank | ✅ | ✅ |
| Ordering / Sequence | Partial | ✅ |

> **Note:** If auto-detection doesn't pick up the question (NetAcad updates its UI occasionally), use **Manual Mode** or **Selection Mode** as fallback — both work perfectly.

---

## Troubleshooting

**Panel doesn't appear?**
- Make sure you're on `netacad.com` or `skillsforall.com`
- Refresh the page and try again

**"No question found" error?**
- NetAcad may have updated their page structure — use Manual or Selection mode instead

**API error / no response?**
- Check your API key is correct in Settings (⚙️ tab)
- Make sure you haven't exceeded the free tier limit (1,500/day)
- Verify you have internet access

**Need a new API key?**
- Visit [aistudio.google.com](https://aistudio.google.com) → Get API Key → Create API Key

---

## File Structure

```
cisco-quiz-agent/
├── manifest.json     ← Extension configuration
├── content.js        ← Injected into NetAcad pages (main logic + panel)
├── background.js     ← Service worker
├── popup.html        ← Extension popup (settings)
├── popup.js          ← Popup logic
├── popup.css         ← Popup styles
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md         ← This file
```

---

*Built with ❤️ for Cisco IT Support Essentials students*
