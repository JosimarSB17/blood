const input = document.getElementById('bloodSelect');
const btn = document.getElementById('checkBtn');
const result = document.getElementById('result');

function showMessage(msg, isError) {
  result.textContent = msg;
  result.className = isError ? 'result error' : 'result success';
}

btn.addEventListener('click', async () => {
  const raw = input.value || '';
  const type = raw.replace(/\s+/g, '').toUpperCase();
  if (!type) return showMessage('Please select a blood type', true);
  showMessage('Checking...', false);

  try {
    const res = await fetch(`/api/blood/${encodeURIComponent(type)}`);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      return showMessage(j.error || `Error: ${res.status}`, true);
    }
    const j = await res.json();
    // Expect j.data to contain units or similar
    const units = j.data && (j.data.units ?? j.data.count ?? j.data.available ?? null);
    if (units === null) {
      // fallback: stringify full response
      showMessage(`Response: ${JSON.stringify(j.data)}`, false);
    } else {
      showMessage(`${j.type} — ${units} unit(s) available`, false);
    }
  } catch (err) {
    showMessage('Network error', true);
  }
});
