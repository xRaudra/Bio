const mobileBreakpoint = '(max-width: 1199px)';

function buildEnquiryForm() {
  const shell = document.createElement('div');
  shell.id = 'enquiry-form';
  shell.className = 'bio-enquiry-shell';
  shell.innerHTML = `
    <form class="bio-enquiry-form" aria-labelledby="book-demo">
      <h2 id="book-demo">Enquire about CEREBO®</h2>
      <label for="enquiry-name">Full name</label>
      <input id="enquiry-name" name="name" autocomplete="name" placeholder="Your name" required>
      <label for="enquiry-email">Work email</label>
      <input id="enquiry-email" name="email" type="email" autocomplete="email" placeholder="you@organisation.com" required>
      <label for="enquiry-type">I'm interested in</label>
      <select id="enquiry-type" name="interest"><option value="general">Product enquiry</option><option value="demo">Book a demo</option><option value="research">Research collaboration</option><option value="partnership">Business partnership</option><option value="career">Career enquiry</option></select>
      <label for="enquiry-message">Message <span>(optional)</span></label>
      <textarea id="enquiry-message" name="message" rows="2" placeholder="How can we help?"></textarea>
      <button class="bio-enquiry-submit" type="submit">Send enquiry</button>
      <p class="bio-enquiry-status" role="status" aria-live="polite" hidden></p>
      <p class="bio-enquiry-preview">Demo form · No enquiry is submitted</p>
    </form>`;
  const form = shell.querySelector('form');
  const status = form.querySelector('.bio-enquiry-status');
  const preview = form.querySelector('.bio-enquiry-preview');
  const submit = form.querySelector('.bio-enquiry-submit');
  let busy = false;
  function state(name, label) {
    submit.dataset.state = name;
    submit.textContent = label;
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    submit.setAttribute('aria-disabled','true');
    submit.setAttribute('aria-busy','true');
    state('sending','Sending…');
    preview.textContent = 'Demo only · Simulating enquiry';
    status.hidden = false;
    status.textContent = 'Simulating enquiry submission.';
    setTimeout(() => {
      state('sent','Enquiry Sent');
      submit.setAttribute('aria-busy','false');
      preview.textContent = 'Demo only · No enquiry was sent';
      status.textContent = 'Demo complete. No enquiry was actually sent.';
      setTimeout(() => {
        state('idle','Send enquiry');
        submit.removeAttribute('aria-disabled');
        submit.removeAttribute('aria-busy');
        preview.textContent = 'Demo form · No enquiry is submitted';
        busy = false;
      }, 2000);
    }, 900);
  });
  form.addEventListener('input', () => { if (!busy) status.hidden = true; });
  return shell;
}

function buildSupportControls() {
  const support = document.createElement('aside');
  support.className = 'bio-support';
  support.setAttribute('aria-label', 'Contact previews');
  support.innerHTML = `
    <div class="bio-support-panel" id="bio-support-panel" hidden>
      <div class="bio-support-heading"><h2></h2><button type="button" class="bio-support-close" aria-label="Close support panel">×</button></div>
      <p class="bio-support-copy" role="status"></p>
      <a href="#enquiry-form" class="bio-support-enquiry">View enquiry form <span aria-hidden="true">↗</span></a>
    </div>
    <button type="button" class="bio-support-button bio-whatsapp" aria-expanded="false" aria-controls="bio-support-panel" data-support="whatsapp"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M20.4 11.3a8.4 8.4 0 0 1-12.4 7.4l-4.4 1.2 1.2-4.3a8.4 8.4 0 1 1 15.6-4.3Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 7.9c.2-.3.5-.3.7 0l1 2c.1.3 0 .5-.4.9l-.4.4c.6 1.2 1.5 2.1 2.8 2.7l.5-.6c.2-.3.5-.4.8-.2l1.8.9c.4.2.4.5.2.9-.5.8-1.4 1.1-2.3.9-3.1-.8-6-3.5-6.2-6.1 0-.8.4-1.4.8-1.8Z" fill="currentColor"/></svg><span>Connect on WhatsApp</span></button>
    <button type="button" class="bio-support-button bio-chat" aria-expanded="false" aria-controls="bio-support-panel" data-support="chat"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M20.5 10.8a8.5 8.5 0 0 1-8.5 8.4c-1 0-2-.2-2.9-.5l-4.4 1 1.1-4.1A8.5 8.5 0 1 1 20.5 10.8Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 11h.1m3.9 0h.1m3.9 0h.1" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg><span>Chat with Us</span></button>`;
  const panel = support.querySelector('.bio-support-panel');
  const heading = panel.querySelector('h2');
  const copy = panel.querySelector('.bio-support-copy');
  const buttons = [...support.querySelectorAll('[data-support]')];
  let active = null;
  function closePanel(returnFocus = false) {
    panel.hidden = true;
    buttons.forEach(button => button.setAttribute('aria-expanded', 'false'));
    if (returnFocus) active?.focus();
    active = null;
  }
  buttons.forEach(button => button.addEventListener('click', () => {
    if (active === button) { closePanel(); return; }
    active = button;
    buttons.forEach(item => item.setAttribute('aria-expanded', String(item === button)));
    const whatsapp = button.dataset.support === 'whatsapp';
    heading.textContent = whatsapp ? 'Connect on WhatsApp' : 'Chat with Us';
    copy.textContent = whatsapp ? 'WhatsApp preview. The contact number will be connected once approved.' : 'Chat preview. Live support will be connected once the client selects a chat service.';
    panel.hidden = false;
  }));
  support.querySelector('.bio-support-close').addEventListener('click', () => closePanel(true));
  support.querySelector('.bio-support-enquiry').addEventListener('click', () => closePanel());
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && active) closePanel(true); });
  document.addEventListener('pointerdown', event => { if (active && !support.contains(event.target)) closePanel(); });
  return support;
}

export function mountContactPreviews(root, home) {
  const shell = buildEnquiryForm();
  // One form, reused in the desktop hero or a native modal on compact screens.
  const dialog = document.createElement('dialog');
  dialog.id = 'bio-enquiry-dialog';
  dialog.className = 'bio-enquiry-dialog';
  dialog.setAttribute('aria-labelledby', 'book-demo');
  dialog.innerHTML = '<button class="bio-enquiry-dialog-close" type="button" aria-label="Close enquiry form">×</button><div class="bio-enquiry-dialog-content"></div>';
  const modalContent = dialog.querySelector('.bio-enquiry-dialog-content');
  const closeButton = dialog.querySelector('.bio-enquiry-dialog-close');
  document.body.append(dialog);
  const media = matchMedia(mobileBreakpoint);
  let opener = null;
  function closeDialog(){ if(dialog.open)dialog.close(); }
  function place() {
    const card = root.querySelector('header[data-framer-name="Hero"] .framer-1vx1qp2');
    const target = card && !media.matches ? card : modalContent;
    if (shell.parentElement !== target) {
      if (target === card) closeDialog();
      target.append(shell);
    }
  }
  function openDialog(trigger) {
    place();
    if(shell.parentElement!==modalContent || dialog.open)return;
    opener=trigger;
    dialog.showModal();
    closeButton.focus({preventScroll:true});
  }
  closeButton.addEventListener('click',closeDialog);
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeDialog();
  });
  dialog.addEventListener('close',()=>{
    const focusTarget=opener?.getClientRects().length?opener:document.querySelector('.bio-menu-toggle');
    focusTarget?.focus({preventScroll:true});
    opener=null;
  });
  place();
  media.addEventListener('change', place);
  new MutationObserver(() => {
    if (!shell.isConnected || (!media.matches && shell.parentElement===modalContent && root.querySelector('header[data-framer-name="Hero"] .framer-1vx1qp2'))) place();
  }).observe(root, { childList: true, subtree: true });
  window.addEventListener('click',event=>{
    const trigger=event.target.closest('a[href="#enquiry-form"], a[href="#book-demo"]');
    if(!trigger||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(!media.matches && shell.parentElement!==modalContent)return;
    event.preventDefault();
    // Existing purpose handlers run in the same capture phase before opening.
    queueMicrotask(()=>openDialog(trigger));
  },{capture:true});
  const support = buildSupportControls();
  document.body.append(support);
  let cookieBanner;
  let cookieObserver;
  function syncSupportPosition() {
    const banner = document.querySelector('.--framer-cookie-banner-container');
    if (banner !== cookieBanner) {
      cookieObserver?.disconnect();
      cookieBanner = banner;
      if (banner) {
        cookieObserver = new MutationObserver(syncSupportPosition);
        for (let node = banner; node && node !== document.body; node = node.parentElement) {
          cookieObserver.observe(node, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
        }
      }
    }
    let bottom = 12;
    if (innerWidth <= 620 && banner) {
      const bounds = banner.getBoundingClientRect();
      let visible = bounds.height > 0 && bounds.bottom > 0 && bounds.top < innerHeight;
      for (let node = banner; node && visible && node !== document.body; node = node.parentElement) {
        const style = getComputedStyle(node);
        visible = style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > .05;
      }
      if (visible) bottom = Math.max(bottom, innerHeight - bounds.top + 10);
    }
    support.style.setProperty('--bio-support-bottom', `${bottom}px`);
  }
  new MutationObserver(syncSupportPosition).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', syncSupportPosition);
  syncSupportPosition();
  const selectDemo = () => {
    shell.querySelector('select').value = 'demo';
    shell.querySelector('.bio-enquiry-status').hidden = true;
  };
  let lastAutoTopic = '';
  window.addEventListener('click', event => {
    const trigger = event.target.closest('[data-enquiry-purpose]');
    if (!trigger) return;
    const purpose = trigger.dataset.enquiryPurpose;
    if (purpose === 'demo') { selectDemo(); return; }
    if (purpose !== 'general' && purpose !== 'career') return;
    shell.querySelector('select').value = purpose;
    shell.querySelector('.bio-enquiry-status').hidden = true;
    const message = shell.querySelector('textarea');
    const topic = trigger.dataset.enquiryTopic;
    if (!topic) return;
    const next = 'Interested in: ' + topic + '.';
    if (!message.value.trim() || message.value === lastAutoTopic) message.value = next;
    else if (!message.value.includes(next)) message.value = next + '\n' + message.value;
    lastAutoTopic = next;
  }, { capture: true });
  const syncDemoHash = () => { if (location.hash === '#book-demo') selectDemo(); if (media.matches && ['#book-demo','#enquiry-form'].includes(location.hash)) openDialog(null); };
  window.addEventListener('hashchange', syncDemoHash);
  syncDemoHash();
}
