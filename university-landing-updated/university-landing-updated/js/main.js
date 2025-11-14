// main.js - shared behavior for both pages

function initLanding({formSelector, submitBtn, messageEl, pipedreamUrl, campus, feesAttr}) {
  const form = document.querySelector(formSelector);
  const submit = document.querySelector(submitBtn);
  const msg = document.querySelector(messageEl);

  // simple client-side validation for phone length
  function validate(formData){
    const phone = (formData.get('phone') || '').trim();
    if(!/^\d{10}$/.test(phone)) return 'Phone must be 10 digits';
    if(!formData.get('consent')) return 'Consent required';
    return null;
  }

  // submit handler
  submit.addEventListener('click', async () => {
    msg.textContent = '';
    const data = new FormData(form);
    data.append('campus', campus);
    const err = validate(data);
    if(err){ msg.textContent = err; return; }

    // create JSON body from form
    const body = {};
    for(const [k,v] of data.entries()){
      body[k] = v;
    }

    submit.disabled = true;
    submit.textContent = 'Submitting...';

    try {
      const res = await fetch(pipedreamUrl, {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(body)
      });
      if(!res.ok) throw new Error('Server error');
      msg.style.color = 'green';
      msg.textContent = 'Thanks! Your details have been submitted.';
      form.reset();
    } catch(e){
      msg.style.color = 'crimson';
      msg.textContent = 'Submission failed. Please try again.';
      console.error(e);
    } finally {
      submit.disabled = false;
      submit.textContent = 'Submit';
    }
  });

  // modal fee buttons
  document.querySelectorAll(feesAttr).forEach(btn => {
    btn.addEventListener('click', async (ev) => {
      const url = btn.getAttribute('data-fees');
      openModal('Loading fees...');
      try {
        const r = await fetch(url);
        if(!r.ok) throw new Error('fee fetch failed');
        const json = await r.json();
        renderFees(json);
      } catch(err) {
        openModal('Could not load fees.');
        console.error(err);
      }
    });
  });
}

// modal helpers
function openModal(html) {
  const modal = document.getElementById('modal');
  const content = document.getElementById('modal-content');
  content.innerHTML = html;
  modal.setAttribute('aria-hidden', 'false');
}
function closeModal(){
  const modal = document.getElementById('modal');
  modal.setAttribute('aria-hidden', 'true');
}
function renderFees(json) {
  let html = `<h3>Course-wise Fees</h3>`;
  if(json && json.courses && Array.isArray(json.courses)){
    html += `<ul>`;
    json.courses.forEach(c => {
      html += `<li><strong>${escapeHtml(c.name)}</strong>: ₹${escapeHtml(c.feeRange)}</li>`;
    });
    html += `</ul>`;
    html += `<p><small>Note: fees are indicative.</small></p>`;
  } else {
    html += `<p>No data available</p>`;
  }
  openModal(html);
}

// small escape to avoid injection if hosting untrusted data
function escapeHtml(s){ return String(s).replace(/[&<>"]/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]); }
