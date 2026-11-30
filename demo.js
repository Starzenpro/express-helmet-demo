const buttons = document.querySelectorAll('button[data-path]');
const statusLine = document.getElementById('response-status');
const responseBody = document.getElementById('response-body');

for (const button of buttons) {
  button.addEventListener('click', async () => {
    for (const control of buttons) control.disabled = true;
    statusLine.textContent = 'Waiting for response…';
    responseBody.textContent = '';
    try {
      const response = await fetch(button.dataset.path, { signal: AbortSignal.timeout(5000) });
      const body = await response.json();
      const retry = response.headers.get('Retry-After');
      statusLine.textContent = retry ? `HTTP ${response.status}. Retry after ${retry} seconds.` : `HTTP ${response.status}`;
      responseBody.textContent = JSON.stringify({
        requestId: response.headers.get('X-Request-ID'),
        ...body,
      }, null, 2);
    } catch {
      statusLine.textContent = 'Could not read the HTTP response.';
    } finally {
      for (const control of buttons) control.disabled = false;
    }
  });
}
