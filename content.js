function sendTick() {
  if (document.visibilityState !== "visible") {
    return;
  }
  chrome.runtime.sendMessage({ type: "tick" }).catch(() => {});
}

setInterval(sendTick, 1000);
sendTick();
