function formatSeconds(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

async function render() {
  const response = await chrome.runtime.sendMessage({ type: "status" });
  document.getElementById("time").textContent = formatSeconds(response.used || 0);
  document.getElementById("status").textContent = response.blocked
    ? "已达到限制"
    : `剩余 ${formatSeconds(Math.max(0, response.limit - response.used))}`;
}

document.getElementById("reset").addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "reset" });
  await render();
});

render();
