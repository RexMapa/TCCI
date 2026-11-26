document.querySelectorAll('form[data-inquiry-form]').forEach((form) => {
  let requestId;
  const status = form.querySelector('[data-form-status]');
  const submit = form.querySelector('[type="submit"]');
  form.addEventListener('input', () => { requestId = undefined; });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled || !form.reportValidity()) return;
    requestId ||= crypto.randomUUID();
    const data = Object.fromEntries(new FormData(form));
    data.request_id = requestId;
    data.source_page = location.pathname;
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    status.style.color = '#333';
    status.textContent = 'Saving your inquiry…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data), signal: controller.signal
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Unable to save your inquiry. Please try again.');
      form.reset();
      location.assign('/success');
    } catch (error) {
      status.style.color = '#b42318';
      status.textContent = error.name === 'AbortError'
        ? 'The request timed out. Please try again; retrying will not create a duplicate inquiry.'
        : error.message || 'Connection failed. Please try again.';
      status.focus();
    } finally {
      clearTimeout(timeout);
      submit.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
});
