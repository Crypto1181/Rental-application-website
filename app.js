/**
 * app.js - EasyTenantApply Logic
 * Handles animations, multi-step branching form navigation, and Formsubmit.co submission
 */

const $$ = s => document.querySelectorAll(s);

let currentFlow = null; // 'rent' or 'buy'
let currentStepIndex = 0; // 0 to 4

// The paths map the step index to the actual section IDs
const paths = {
  rent: ['step-0', 'step-rent-1', 'step-rent-2', 'step-rent-3', 'step-rent-4', 'step-success'],
  buy:  ['step-0', 'step-buy-1', 'step-buy-2', 'step-buy-3', 'step-buy-4', 'step-success']
};

const form = document.getElementById('application-form');

// ── Initialization & Branching Logic ────────────────

function getActivePath() {
  return currentFlow ? paths[currentFlow] : paths.rent; // Default to rent array for step 0
}

function goToStep(index) {
  const path = getActivePath();
  const currentSection = document.getElementById(path[currentStepIndex]);
  const nextSection = document.getElementById(path[index]);

  if (!currentSection || !nextSection) return;

  // Animate out
  currentSection.style.animation = 'step-out 0.4s ease forwards';
  
  setTimeout(() => {
    currentSection.hidden = true;
    currentSection.classList.remove('step-active');
    
    // Animate in
    nextSection.hidden = false;
    nextSection.classList.add('step-active');
    nextSection.style.animation = 'step-in 0.5s ease forwards';

    // Remove old inline animations after they finish
    setTimeout(() => {
      currentSection.style.animation = '';
      nextSection.style.animation = '';
    }, 500);

    currentStepIndex = index;
    updateProgress();
  }, 350);
}

function updateProgress() {
  const dots = $$('.dot');
  dots.forEach(d => {
    d.classList.remove('dot-active');
    d.removeAttribute('aria-current');
  });

  const percent = (currentStepIndex / 4) * 100;
  document.getElementById('progress-fill').style.width = percent + '%';
  document.getElementById('progress-glow').style.left = percent + '%';
  document.getElementById('progress-bar-wrap').setAttribute('aria-valuenow', percent);

  if (currentStepIndex < 5 && dots[currentStepIndex]) {
    dots[currentStepIndex].classList.add('dot-active');
    dots[currentStepIndex].setAttribute('aria-current', 'step');
  }
}

// ── Step 0: Property Type ────────────────────────

const typeRadios = $$('[name="property_type"]');
const btn0 = document.getElementById('btn-step0');

typeRadios.forEach(r => {
  r.addEventListener('change', () => {
    currentFlow = r.value === 'For Rent' ? 'rent' : 'buy';
    btn0.disabled = false;
    btn0.removeAttribute('aria-disabled');
    r.closest('.property-card').dispatchEvent(new CustomEvent('selected'));
  });
});
btn0.addEventListener('click', () => goToStep(1));

// ── Back Buttons ────────────────────────────────

$$('.btn-back').forEach(btn => {
  btn.addEventListener('click', () => {
    if (currentStepIndex > 0) {
      goToStep(currentStepIndex - 1);
    }
  });
});

// ── File Upload Listeners ────────────────────────

$$('.file-input').forEach(input => {
  input.addEventListener('change', (e) => {
    const fileNameElement = input.parentElement.querySelector('.file-name');
    if (e.target.files && e.target.files[0]) {
      fileNameElement.textContent = e.target.files[0].name;
    } else {
      fileNameElement.textContent = '';
    }
  });
});

// ── Step Validations & Navigation ────────────────

function validateStep(sectionId) {
  const section = document.getElementById(sectionId);
  const inputs = section.querySelectorAll('input:not([type="file"]), select');
  let isValid = true;
  
  // Custom validation to ensure required fields have values
  inputs.forEach(input => {
    // If it's a radio inside a group, check if the group has a checked option
    if (input.type === 'radio') {
      const groupName = input.name;
      const checked = section.querySelector(`input[name="${groupName}"]:checked`);
      if (!checked) isValid = false;
    } else {
      if (!input.value.trim()) isValid = false;
    }
  });

  // Check file inputs explicitly if they exist
  const fileInputs = section.querySelectorAll('input[type="file"]');
  fileInputs.forEach(file => {
    if (!file.files || file.files.length === 0) isValid = false;
  });

  return isValid;
}

function attachStepNavigation(btnId, sectionId, nextIndex) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (validateStep(sectionId)) {
      goToStep(nextIndex);
    } else {
      // Show generic error shake for invalid form
      shakeBtn(btn);
    }
  });
}

// Rent Flow Steps
attachStepNavigation('btn-rent-step1', 'step-rent-1', 2);
attachStepNavigation('btn-rent-step2', 'step-rent-2', 3);
attachStepNavigation('btn-rent-step3', 'step-rent-3', 4);

// Buy Flow Steps
attachStepNavigation('btn-buy-step1', 'step-buy-1', 2);
attachStepNavigation('btn-buy-step2', 'step-buy-2', 3);
attachStepNavigation('btn-buy-step3', 'step-buy-3', 4);


// ── Submission Logic ──────────────────────────────

form.addEventListener('submit', (e) => {
  e.preventDefault();
  
  const currentPath = getActivePath();
  const currentSectionId = currentPath[currentStepIndex];
  
  if (!validateStep(currentSectionId)) {
    const submitBtn = document.querySelector(`#${currentSectionId} button[type="submit"]`);
    if(submitBtn) shakeBtn(submitBtn);
    return;
  }

  submitApplication();
});

window.submitted = false;

function submitApplication() {
  const submitBtnId = currentFlow === 'rent' ? 'btn-rent-submit' : 'btn-buy-submit';
  const btnSubmit = document.getElementById(submitBtnId);
  const originalHtml = btnSubmit.innerHTML;

  btnSubmit.innerHTML = '<span class="btn-text">Submitting…</span><span class="btn-icon" aria-hidden="true">⏳</span>';
  btnSubmit.disabled = true;

  // Set the dynamic subject
  const nameField = currentFlow === 'rent' ? document.getElementById('rent-name').value : document.getElementById('buy-name').value;
  document.getElementById('dynamic-subject').value = `🏠 New ${currentFlow === 'rent' ? 'Rental' : 'Purchase'} Application — ${nameField}`;

  window.submitted = true;
  form.submit(); // Submit form directly to hidden iframe

  // Fallback in case iframe onload doesn't fire
  setTimeout(() => {
    if(window.submitted) {
      window.handleIframeLoad();
    }
  }, 4000);
}

window.handleIframeLoad = function() {
  if (!window.submitted) return;
  window.submitted = false;
  
  const nameField = currentFlow === 'rent' ? document.getElementById('rent-name').value : document.getElementById('buy-name').value;
  
  const submitBtnId = currentFlow === 'rent' ? 'btn-rent-submit' : 'btn-buy-submit';
  const btnSubmit = document.getElementById(submitBtnId);
  
  showSuccess(nameField);
  
  // Reset button state silently in background for next time
  btnSubmit.innerHTML = '<span class="btn-text">Submit Application</span><span class="btn-icon">🏠</span>';
  btnSubmit.disabled = false;
}

function showSuccess(applicantName) {
  document.getElementById('success-name').textContent = applicantName || 'Applicant';
  goToStep(5);
  fireCelebration();
}

function handleSubmitError(btnSubmit, originalHtml) {
  btnSubmit.innerHTML = '<span class="btn-text">Failed — Try Again</span><span class="btn-icon" aria-hidden="true">⚠️</span>';
  btnSubmit.disabled = false;
  btnSubmit.style.background = 'linear-gradient(135deg, hsl(0,75%,55%), hsl(20,80%,55%))';
  shakeBtn(btnSubmit);

  const toast = document.createElement('div');
  toast.textContent = 'Submission failed. Please check your connection and try again.';
  toast.style.cssText = `
    position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
    background: hsl(0,60%,30%); color: #fff; padding: 12px 24px;
    border-radius: 99px; font-size: 0.88rem; z-index: 9999;
    box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    animation: step-in 0.4s ease both;
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);

  setTimeout(() => {
    btnSubmit.style.background = '';
    btnSubmit.innerHTML = originalHtml;
  }, 3000);
}

// ── Restart Logic ─────────────────────────────────
document.getElementById('btn-restart').addEventListener('click', () => {
  form.reset();
  currentFlow = null;
  $$('.file-name').forEach(el => el.textContent = '');
  btn0.disabled = true;
  goToStep(0);
});

// ── Visual Effects ────────────────────────────────

function shakeBtn(btn) {
  btn.style.animation = 'shake 0.4s ease';
  setTimeout(() => btn.style.animation = '', 400);
}

const keyframes = `
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  50% { transform: translateX(4px); }
  75% { transform: translateX(-4px); }
}
`;
const styleEl = document.createElement('style');
styleEl.innerHTML = keyframes;
document.head.appendChild(styleEl);

function fireCelebration() {
  const duration = 2500;
  const end = Date.now() + duration;

  (function frame() {
    const particle = document.createElement('div');
    particle.style.cssText = `
      position: fixed; top: 0; left: ${Math.random() * 100}%;
      width: 8px; height: 8px; background: hsl(${Math.random() * 360}, 100%, 70%);
      border-radius: 50%; z-index: 9999; pointer-events: none;
      animation: fall ${Math.random() * 1 + 1}s linear forwards;
    `;
    document.body.appendChild(particle);
    setTimeout(() => particle.remove(), 2000);
    if (Date.now() < end) requestAnimationFrame(frame);
  }());
}

const fallKeyframes = `
@keyframes fall {
  to { transform: translateY(100vh) rotate(360deg); opacity: 0; }
}
`;
styleEl.innerHTML += fallKeyframes;

// Property card ripple
$$('.property-card').forEach(card => {
  card.addEventListener('selected', () => {
    card.classList.add('pop');
    setTimeout(() => card.classList.remove('pop'), 300);
  });
});
styleEl.innerHTML += `
@keyframes pop {
  50% { transform: scale(0.98); }
}
.property-card.pop { animation: pop 0.3s ease; }
`;

// Input focus visuals
$$('.field-input').forEach(input => {
  input.addEventListener('focus', () => {
    input.closest('.field-group')?.classList.add('focused');
  });
  input.addEventListener('blur', () => {
    if (!input.value) {
      input.closest('.field-group')?.classList.remove('focused');
    }
  });
});
