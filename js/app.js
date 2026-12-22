(function () {
  'use strict';

  var PHONE_DISPLAY = '305-397-8595';
  var PHONE_HREF = 'tel:+13053978595';
  var REQUEST_TIMEOUT_MS = 15000;

  // ---------------------------------------------------------------------------
  // Analytics: GA4 events sent through the Google tag in GTM-NDDV5WPR.
  // That container is Google-managed (it is not editable in Tag Manager), so
  // events use the gtag('event', ...) command format, which it reads directly.
  // PRIVACY: never pass names, emails, phone numbers, message text or any other
  // form content here. Only fixed labels describing where/what happened.
  // ---------------------------------------------------------------------------
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  function track(event, params) {
    gtag('event', event, params || {});
  }

  function linkLocation(el) {
    if (el.closest('#form-status')) return 'form_error';
    if (el.closest('header')) return 'header';
    if (el.closest('footer')) return 'footer';
    var section = el.closest('section');
    return section && section.id ? section.id : 'other';
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href]');
    if (!link) return;
    var href = link.getAttribute('href');
    if (href.indexOf('tel:') === 0) {
      track('click_to_call', { link_location: linkLocation(link) });
    } else if (href === '#contact') {
      track('consultation_cta_click', { link_location: linkLocation(link) });
    }
  });

  // ---------------------------------------------------------------------------
  // Footer year
  // ---------------------------------------------------------------------------
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  // ---------------------------------------------------------------------------
  // Header: the header is `position: sticky` in CSS, so nothing jumps when the
  // page scrolls. JS only adds a shadow once the page has scrolled.
  // ---------------------------------------------------------------------------
  var header = document.querySelector('.header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 4);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---------------------------------------------------------------------------
  // Mobile navigation (disclosure pattern)
  // ---------------------------------------------------------------------------
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('primary-nav');
  var desktopNav = window.matchMedia('(min-width: 56.25em)');

  function setMenu(open, returnFocus) {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
    if (!open && returnFocus) toggle.focus();
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true', false);
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false, false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false, true);
      }
    });

    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') === 'true' && !header.contains(e.target)) {
        setMenu(false, false);
      }
    });

    var onBreakpoint = function () { if (desktopNav.matches) setMenu(false, false); };
    if (desktopNav.addEventListener) desktopNav.addEventListener('change', onBreakpoint);
    else if (desktopNav.addListener) desktopNav.addListener(onBreakpoint);
  }

  // ---------------------------------------------------------------------------
  // Contact form
  // ---------------------------------------------------------------------------
  var form = document.getElementById('contact-form');
  if (!form) return;

  var statusEl = document.getElementById('form-status');
  var submitBtn = form.querySelector('button[type="submit"]');
  var submitLabel = submitBtn.textContent;
  var submitting = false;

  // JS takes over validation so errors appear inline; without JS the browser's
  // built-in validation still applies.
  form.noValidate = true;

  var MESSAGES = {
    firstname: { valueMissing: 'Enter your first name.', tooLong: 'First name is too long.' },
    lastname: { valueMissing: 'Enter your last name.', tooLong: 'Last name is too long.' },
    email: {
      valueMissing: 'Enter your email address.',
      typeMismatch: 'Enter an email address in the format name@example.com.',
      tooLong: 'Email address is too long.'
    },
    msg: { tooLong: 'Message is too long.' }
  };

  var FIELDS = ['firstname', 'lastname', 'email', 'msg'];

  function fieldError(input) {
    var v = input.validity;
    var m = MESSAGES[input.name] || {};
    var value = input.value.trim();
    if (input.required && !value) return m.valueMissing || 'This field is required.';
    if (v.typeMismatch) return m.typeMismatch || 'Enter a valid value.';
    if (input.maxLength > 0 && input.value.length > input.maxLength) return m.tooLong || 'Too long.';
    // Stricter than the browser: require a dot in the domain (name@example.com).
    if (input.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      return m.typeMismatch;
    }
    return '';
  }

  function showError(input, message) {
    var el = document.getElementById(input.id + '-error');
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      el.textContent = message;
      el.hidden = false;
    } else {
      input.removeAttribute('aria-invalid');
      el.textContent = '';
      el.hidden = true;
    }
  }

  function validateForm() {
    var firstInvalid = null;
    FIELDS.forEach(function (name) {
      var input = form.elements[name];
      var message = fieldError(input);
      showError(input, message);
      if (message && !firstInvalid) firstInvalid = input;
    });
    return firstInvalid;
  }

  // form_start: once per page view, on first interaction with a visible field.
  var formStarted = false;
  function onFormStart(e) {
    if (formStarted || !e.target.name || e.target.name === 'website' || e.target.type === 'submit') return;
    formStarted = true;
    track('form_start', { form_name: 'consultation' });
  }
  form.addEventListener('focusin', onFormStart);
  form.addEventListener('input', onFormStart); // also catches autofill without focus

  // Re-validate a field once the user has corrected it.
  FIELDS.forEach(function (name) {
    var input = form.elements[name];
    input.addEventListener('blur', function () {
      if (input.getAttribute('aria-invalid') === 'true') showError(input, fieldError(input));
    });
    input.addEventListener('input', function () {
      if (input.getAttribute('aria-invalid') === 'true' && !fieldError(input)) showError(input, '');
    });
  });

  function setStatus(type, text, withPhone) {
    statusEl.className = 'form__status' + (type ? ' form__status--' + type : '');
    statusEl.textContent = '';
    if (!text) return;
    var p = document.createElement('p');
    p.textContent = text;
    if (withPhone) {
      p.appendChild(document.createTextNode(' '));
      var a = document.createElement('a');
      a.href = PHONE_HREF;
      a.textContent = PHONE_DISPLAY;
      p.appendChild(a);
      p.appendChild(document.createTextNode('.'));
    }
    statusEl.appendChild(p);
  }

  function setSubmitting(on) {
    submitting = on;
    submitBtn.disabled = on;
    submitBtn.setAttribute('aria-busy', String(on));
    submitBtn.textContent = on ? 'Sending…' : submitLabel;
    form.setAttribute('aria-busy', String(on));
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submitting) return;

    var firstInvalid = validateForm();
    if (firstInvalid) {
      setStatus('error', 'Please correct the highlighted fields.', false);
      track('form_submit_error', { form_name: 'consultation', error_type: 'validation' });
      firstInvalid.focus();
      return;
    }

    // Honeypot filled: almost certainly a bot. Do not send.
    if (form.elements.website && form.elements.website.value) {
      setStatus('success', 'Thank you. Your message has been sent.', false);
      form.reset();
      return;
    }

    // Only the fields the mail service expects. No form data is logged.
    var payload = {
      firstname: form.elements.firstname.value.trim(),
      lastname: form.elements.lastname.value.trim(),
      email: form.elements.email.value.trim(),
      msg: form.elements.msg.value.trim()
    };

    setSubmitting(true);
    setStatus('', '', false);

    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, REQUEST_TIMEOUT_MS) : null;

    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        if (!res.ok) {
          var httpErr = new Error('HTTP ' + res.status);
          httpErr.errorType = 'http_' + res.status;
          throw httpErr;
        }
        form.reset();
        setStatus('success', 'Thank you. Your message has been sent.', false);
        // Fired only after the mail service accepted the submission.
        track('generate_lead', { form_name: 'consultation' });
      })
      .catch(function (err) {
        var errorType = (err && err.errorType) || (err && err.name === 'AbortError' ? 'timeout' : 'network');
        track('form_submit_error', { form_name: 'consultation', error_type: errorType });
        // Values are preserved so the visitor can retry without retyping.
        setStatus('error', 'Sorry, we could not confirm that your message was sent. Please try again, or call us at', true);
      })
      .then(function () {
        if (timer) clearTimeout(timer);
        setSubmitting(false);
        statusEl.focus();
      });
  });
})();
