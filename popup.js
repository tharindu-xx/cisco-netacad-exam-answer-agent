// popup.js — Cisco Quiz Agent Popup

const apiKeyInput   = document.getElementById('api-key');
const toggleVisBtn  = document.getElementById('toggle-visibility');
const saveBtn       = document.getElementById('save-btn');
const keyStatus     = document.getElementById('key-status');

// Load saved key
chrome.storage.local.get(['cqa_api_key'], (result) => {
  if (result.cqa_api_key) {
    apiKeyInput.value = result.cqa_api_key;
    setStatus('ok', '✓ API key is saved');
  } else {
    setStatus('empty', '⚠ No API key saved yet');
  }
});

// Toggle password visibility
toggleVisBtn.addEventListener('click', () => {
  const isPassword = apiKeyInput.type === 'password';
  apiKeyInput.type = isPassword ? 'text' : 'password';
  toggleVisBtn.textContent = isPassword ? '🙈' : '👁';
});

// Save key
saveBtn.addEventListener('click', () => {
  const key = apiKeyInput.value.trim();
  if (!key) {
    setStatus('empty', '⚠ Please enter a valid API key');
    return;
  }
  chrome.storage.local.set({ cqa_api_key: key }, () => {
    setStatus('ok', '✓ API key saved successfully!');
    saveBtn.textContent = '✓ Saved!';
    setTimeout(() => { saveBtn.textContent = '💾 Save API Key'; }, 2000);
  });
});

function setStatus(type, msg) {
  keyStatus.textContent = msg;
  keyStatus.className = `key-status ${type}`;
}
