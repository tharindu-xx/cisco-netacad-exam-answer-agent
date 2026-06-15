// background.js — Service Worker (Manifest V3)
// Handles extension lifecycle and message routing

chrome.runtime.onInstalled.addListener(() => {
  console.log('[Cisco Quiz Agent] Extension installed.');
});

// Relay messages between content scripts if needed
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'PING') {
    sendResponse({ status: 'ok' });
  }
  return true;
});
