window.RISER = window.RISER || {};

window.RISER.initBriefForm = function initBriefForm() {
  let selectedHandle = 'anvarmirzoxusanov';
  let lastPreparedMessage = '';

  const briefForm = document.getElementById('briefForm');
  const clientNameInput = document.getElementById('clientName');
  const clientContactInput = document.getElementById('clientContact');
  const feedback = document.getElementById('formFeedback');
  if (!briefForm || !clientNameInput || !clientContactInput || !feedback) return;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderBriefReady(handle, messageText) {
    const url = `https://t.me/${handle}?text=${encodeURIComponent(messageText)}`;
    feedback.classList.remove('error');
    feedback.innerHTML = `
      <div>Brif <strong>@${escapeHtml(handle)}</strong> uchun tayyorlandi. Quyidagi tugma orqali Telegram’da oching yoki matnni nusxalab yuboring:</div>
      <div class="brief-preview">${escapeHtml(messageText)}</div>
      <div class="feedback-actions">
        <a class="feedback-btn feedback-btn-tg" href="${url}" target="_blank" rel="noopener noreferrer">Telegram’da ochish →</a>
        <button type="button" class="feedback-btn feedback-btn-copy" id="copyBriefBtn">Matnni nusxalash</button>
      </div>`;
    feedback.classList.add('show');

    const copyBtn = document.getElementById('copyBriefBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const onDone = () => {
          copyBtn.textContent = 'Nusxalandi ✓';
          setTimeout(() => { copyBtn.textContent = 'Matnni nusxalash'; }, 2200);
        };
        const fallbackCopy = () => {
          const ta = document.createElement('textarea');
          ta.value = messageText;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try {
            if (document.execCommand('copy')) {
              onDone();
            } else {
              copyBtn.textContent = 'Matnni belgilab nusxalang';
            }
          } catch (_) {
            copyBtn.textContent = 'Matnni belgilab nusxalang';
          }
          document.body.removeChild(ta);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(messageText).then(onDone).catch(fallbackCopy);
        } else {
          fallbackCopy();
        }
      });
    }

    if (typeof feedback.scrollIntoView === 'function') {
      feedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    return url;
  }

  document.querySelectorAll('.recipient-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedHandle = btn.dataset.handle;
      document.querySelectorAll('.recipient-btn').forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      if (lastPreparedMessage && feedback.classList.contains('show') && !feedback.classList.contains('error')) {
        renderBriefReady(selectedHandle, lastPreparedMessage);
      }
    });
  });

  [clientNameInput, clientContactInput].forEach((input) => {
    input.addEventListener('input', () => {
      input.classList.remove('is-invalid');
      if (feedback.classList.contains('error')) {
        feedback.classList.remove('show', 'error');
        feedback.innerHTML = '';
      }
    });
  });

  briefForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = clientNameInput.value.trim();
    const contact = clientContactInput.value.trim();
    const service = document.getElementById('clientService').value;
    const note = document.getElementById('clientNote').value.trim();

    clientNameInput.classList.remove('is-invalid');
    clientContactInput.classList.remove('is-invalid');

    let firstInvalid = null;
    if (name.length < 2) {
      clientNameInput.classList.add('is-invalid');
      firstInvalid = firstInvalid || clientNameInput;
    }
    if (contact.length < 5) {
      clientContactInput.classList.add('is-invalid');
      firstInvalid = firstInvalid || clientContactInput;
    }

    if (firstInvalid) {
      feedback.classList.add('error', 'show');
      feedback.textContent = 'Iltimos, ismingizni (kamida 2 harf) va telefon raqam yoki @username ni to‘g‘ri kiriting.';
      firstInvalid.focus();
      if (typeof feedback.scrollIntoView === 'function') {
        feedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }

    const lines = [
      'Assalomu alaykum! RISER sayti orqali yangi brif:',
      `Ism: ${name}`,
      `Aloqa: ${contact}`,
      `Yo‘nalish: ${service}`
    ];
    if (note) lines.push(`Izoh: ${note}`);
    const messageText = lines.join('\n');
    lastPreparedMessage = messageText;

    const url = renderBriefReady(selectedHandle, messageText);
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (_) {}
  });
};
