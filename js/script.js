/*
  Community Wellbeing Hub – script.js
  Loaded with "defer" on every page. Every page already works without
  JavaScript; this file only adds extra help (progressive enhancement).
  Each feature checks for its own HTML first, so it is safe on every page.
*/

(function () {
  'use strict';

  // ---------- Helpers ----------
  function $(selector, parent) {
    return (parent || document).querySelector(selector);
  }
  function $$(selector, parent) {
    return Array.prototype.slice.call((parent || document).querySelectorAll(selector));
  }

  // Uses textContent, never innerHTML, so visitor input can't inject code (XSS)
  function make(tag, className, text) {
    var el = document.createElement(tag);
    if (className) { el.className = className; }
    if (text) { el.textContent = text; }
    return el;
  }

  // Lower case without accents, so "Crèche" matches "creche"
  function normalise(text) {
    return (text || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Wait until the person stops typing before searching
  function debounce(fn, wait) {
    var timer;
    return function () {
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(null, args); }, wait);
    };
  }

  // Everyday words mapped to the words used on the site,
  // so "doctor" also finds "GP". Add more any time.
  var SYNONYMS = {
    doctor: ['gp', 'nhs', 'pharmacy', 'medical'],
    gp: ['doctor'],
    nurse: ['nhs', 'gp', 'doctor'],
    medicine: ['pharmacy', 'gp'],
    english: ['esol', 'conversation'],
    esol: ['english'],
    language: ['english', 'esol', 'interpreter'],
    money: ['benefits', 'debt', 'bills', 'universal credit'],
    benefits: ['money', 'universal credit'],
    debt: ['money', 'bills'],
    food: ['food bank', 'school meals'],
    hungry: ['food'],
    house: ['housing', 'homeless', 'landlord'],
    home: ['housing', 'homeless'],
    rent: ['housing', 'landlord', 'universal credit'],
    sad: ['mental health', 'talking'],
    anxiety: ['mental health', 'talking'],
    depression: ['mental health', 'talking'],
    depressed: ['mental health', 'talking'],
    stress: ['mental health', 'talking'],
    lonely: ['cafe', 'walking', 'mental health'],
    kids: ['children', 'family', 'toddler', 'school'],
    child: ['children', 'family', 'toddler', 'school'],
    baby: ['toddler', 'creche', 'family'],
    exercise: ['active', 'walking', 'chair'],
    walk: ['walking'],
    emergency: ['urgent', '999', 'a&e'],
    help: ['support', 'advice']
  };

  function matches(text, query) {
    var hay = normalise(text);
    var words = normalise(query).split(' ').filter(Boolean);
    return words.every(function (word) {
      var options = [word].concat(SYNONYMS[word] || []);
      return options.some(function (option) { return hay.indexOf(option) !== -1; });
    });
  }

  function plural(count, one, many) {
    return count + ' ' + (count === 1 ? one : many);
  }

  function getParam(name) {
    try {
      return new URLSearchParams(window.location.search).get(name);
    } catch (e) {
      return null;
    }
  }

  // Move focus to a heading or message so screen readers read it next
  function focusOn(el) {
    if (!el) { return; }
    if (!el.hasAttribute('tabindex')) { el.setAttribute('tabindex', '-1'); }
    el.focus();
  }

  // Keep the same as the number in the footer
  var HUB_PHONE = '020 7946 0000';

  // ---------- Menu button (phones and tablets) ----------
  // Without JavaScript the whole menu is simply shown.
  function initMenu() {
    var button = $('.menu-toggle');
    var nav = $('#main-menu');
    if (!button || !nav) { return; }

    function setOpen(open) {
      button.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    }

    button.addEventListener('click', function () {
      setOpen(button.getAttribute('aria-expanded') !== 'true');
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        button.focus();
      }
    });
  }

  // ---------- Quick exit ----------
  // location.replace() means the Back button can't return here.
  // Shift pressed 3 times also exits (same as GOV.UK); any other key resets
  // the count, so typing capital letters never triggers it.
  function initQuickExit() {
    var exitLink = $('.btn-exit');
    if (!exitLink) { return; }
    var exitUrl = exitLink.getAttribute('href') || 'https://www.google.co.uk';

    function leaveNow() {
      document.body.hidden = true;
      document.title = 'Google';
      window.location.replace(exitUrl);
    }

    exitLink.addEventListener('click', function (event) {
      event.preventDefault();
      leaveNow();
    });

    var shiftCount = 0;
    var resetTimer;
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Shift') { shiftCount = 0; return; }
      if (event.repeat) { return; }
      shiftCount += 1;
      clearTimeout(resetTimer);
      resetTimer = setTimeout(function () { shiftCount = 0; }, 2000);
      if (shiftCount >= 3) { leaveNow(); }
    });
  }

  // ---------- Find support ----------
  // Opens the section named in the address (e.g. #english) and keeps
  // one section open at a time.
  function initAccordion() {
    var accordion = $('.accordion');
    if (!accordion) { return; }
    var sections = $$('details', accordion);

    function openFromAddress() {
      var id = decodeURIComponent(window.location.hash.slice(1));
      var target = id && document.getElementById(id);
      if (target && target.tagName === 'DETAILS') {
        target.open = true;
      }
    }
    openFromAddress();
    window.addEventListener('hashchange', openFromAddress);

    sections.forEach(function (section) {
      section.addEventListener('toggle', function () {
        if (!section.open || accordion.classList.contains('is-searching')) { return; }
        sections.forEach(function (other) {
          if (other !== section) { other.open = false; }
        });
      });
    });
  }

  // "Search services" box above the accordion
  function initServiceSearch() {
    var input = $('#service-search');
    var accordion = $('.accordion');
    var status = $('#service-search-status');
    if (!input || !accordion || !status) { return; }

    var sections = $$('details', accordion);

    function run() {
      var query = input.value;
      var total = 0;

      if (!normalise(query)) {
        accordion.classList.remove('is-searching');
        sections.forEach(function (section) {
          section.hidden = false;
          section.open = false;
          $$('.service', section).forEach(function (s) { s.hidden = false; });
        });
        status.textContent = '';
        return;
      }

      accordion.classList.add('is-searching');
      sections.forEach(function (section) {
        var category = $('summary', section).textContent;
        var categoryMatches = matches(category, query);
        var found = 0;
        $$('.service', section).forEach(function (service) {
          var show = categoryMatches || matches(service.textContent, query);
          service.hidden = !show;
          if (show) { found += 1; }
        });
        section.hidden = found === 0;
        section.open = found > 0;
        total += found;
      });

      status.textContent = total > 0
        ? plural(total, 'service', 'services') + ' found for "' + query.trim() + '"'
        : 'No services found for "' + query.trim() + '". Try another word, like "doctor" or "food", or call us on ' + HUB_PHONE + '.';
    }

    input.addEventListener('input', debounce(run, 250));
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); run(); }
    });
  }

  // ---------- A to Z search ----------
  // The homepage search box sends people here with ?q=...
  function initAtoZSearch() {
    var input = $('#az-search');
    var status = $('#az-search-status');
    var groups = $$('.az-group');
    if (!input || !status || !groups.length) { return; }

    var letters = $$('.az-letters li');

    function run() {
      var query = input.value;
      var total = 0;

      groups.forEach(function (group) {
        var found = 0;
        $$('li', group).forEach(function (item) {
          var show = !normalise(query) || matches(item.textContent, query);
          item.hidden = !show;
          if (show) { found += 1; }
        });
        group.hidden = found === 0;
        total += found;
      });

      letters.forEach(function (li) {
        var link = $('a', li);
        var target = link && document.getElementById(link.getAttribute('href').slice(1));
        li.hidden = !!(target && target.hidden);
      });

      if (!normalise(query)) {
        status.textContent = '';
      } else if (total > 0) {
        status.textContent = plural(total, 'result', 'results') + ' for "' + query.trim() + '"';
      } else {
        status.textContent = 'No results for "' + query.trim() + '". Check the spelling, try another word, or call us on ' + HUB_PHONE + '.';
      }
    }

    var fromHomepage = getParam('q');
    if (fromHomepage) { input.value = fromHomepage; }
    run();

    input.addEventListener('input', debounce(run, 250));
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); run(); }
    });
  }

  // ---------- What's on filters ----------
  // Cards have data-type in the HTML. An address like
  // whats-on.html?type=classes&creche=yes sets the filters (used by the sitemap).
  function initEventFilters() {
    var form = $('#event-filters');
    var status = $('#event-filter-status');
    if (!form || !status) { return; }

    var weeks = $$('section[aria-labelledby^="week-"]');
    var cards = $$('.card[data-type]');
    var empty = $('#event-filter-empty');

    function run() {
      var type = (form.querySelector('input[name="type"]:checked') || {}).value || 'all';
      var week = (form.querySelector('input[name="week"]:checked') || {}).value || 'all';
      var creche = form.querySelector('#filter-creche').checked;
      var shown = 0;

      cards.forEach(function (card) {
        var section = card.closest('section');
        var item = card.closest('li');
        var okType = type === 'all' || card.getAttribute('data-type') === type;
        var okWeek = week === 'all' || (section && section.getAttribute('aria-labelledby') === week);
        var okCreche = !creche || normalise(card.textContent).indexOf('childcare') !== -1;
        var show = okType && okWeek && okCreche;
        item.hidden = !show;
        if (show) { shown += 1; }
      });

      weeks.forEach(function (section) {
        section.hidden = !$$('li', section).some(function (li) { return !li.hidden && li.querySelector('.card'); });
      });

      status.textContent = shown === cards.length
        ? 'Showing all ' + cards.length + ' events'
        : 'Showing ' + shown + ' of ' + cards.length + ' events';
      if (empty) { empty.hidden = shown !== 0; }
    }

    function preset(name, value) {
      $$('input[name="' + name + '"]', form).forEach(function (input) {
        if (input.value === value) { input.checked = true; }
      });
    }
    if (getParam('type')) { preset('type', getParam('type')); }
    if (getParam('week')) { preset('week', getParam('week')); }
    if (getParam('creche') === 'yes') { form.querySelector('#filter-creche').checked = true; }

    form.addEventListener('change', run);
    form.addEventListener('submit', function (event) { event.preventDefault(); run(); });
    form.addEventListener('reset', function () { setTimeout(run, 0); });
    run();
  }

  // ---------- Form checking ----------
  // GOV.UK error pattern: a summary at the top and a message by each field.
  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_PATTERN = /^\+?[0-9]{9,15}$/;

  function valueOf(form, name) {
    var field = form.elements[name];
    if (!field) { return ''; }
    if (typeof RadioNodeList !== 'undefined' && field instanceof RadioNodeList) {
      return field.value;
    }
    if (field.type === 'checkbox') { return field.checked ? field.value : ''; }
    return (field.value || '').trim();
  }

  function checkEmail(form) {
    var email = valueOf(form, 'email');
    if (!email) { return 'Enter your email address'; }
    if (!EMAIL_PATTERN.test(email)) { return 'Enter an email address in the correct format, like name@example.com'; }
    return '';
  }

  function checkPhone(form) {
    var phone = valueOf(form, 'phone').replace(/[\s\-()]/g, '');
    if (!phone) { return 'Enter your phone number'; }
    if (!PHONE_PATTERN.test(phone)) { return 'Enter a phone number, like 07700 900 123 or +44 7700 900 123'; }
    return '';
  }

  // Each rule returns an error message, or '' if the answer is fine
  var BOOKING_RULES = [
    { name: 'event', step: 'step-1', check: function (f) { return valueOf(f, 'event') ? '' : 'Choose the event you want to book'; } },
    { name: 'booking_for', step: 'step-2', check: function (f) { return valueOf(f, 'booking_for') ? '' : 'Choose who you are booking for'; } },
    { name: 'attendee_name', step: 'step-2', check: function (f) {
        return valueOf(f, 'booking_for') === 'someone else' && !valueOf(f, 'attendee_name')
          ? 'Enter the name of the person coming' : '';
      } },
    { name: 'name', step: 'step-3', check: function (f) { return valueOf(f, 'name') ? '' : 'Enter your full name'; } },
    { name: 'contact_by', step: 'step-3', check: function (f) { return valueOf(f, 'contact_by') ? '' : 'Choose how we should contact you about this booking'; } },
    { name: 'email', step: 'step-3', check: function (f) { return valueOf(f, 'contact_by') === 'email' ? checkEmail(f) : ''; } },
    { name: 'phone', step: 'step-3', check: function (f) {
        var by = valueOf(f, 'contact_by');
        return by === 'text message' || by === 'phone call' ? checkPhone(f) : '';
      } },
    { name: 'consent', step: 'final', check: function (f) {
        return valueOf(f, 'consent') ? '' : 'Tick the box to agree that we can use your details to manage your booking';
      } }
  ];

  var CONTACT_RULES = [
    { name: 'name', check: function (f) { return valueOf(f, 'name') ? '' : 'Enter your name'; } },
    { name: 'reply_by', check: function (f) { return valueOf(f, 'reply_by') ? '' : 'Choose how we should reply to you'; } },
    { name: 'email', check: function (f) { return valueOf(f, 'reply_by') === 'email' ? checkEmail(f) : ''; } },
    { name: 'phone', check: function (f) {
        var by = valueOf(f, 'reply_by');
        return by === 'phone call' || by === 'text message' ? checkPhone(f) : '';
      } },
    { name: 'safe_to_leave_message', check: function (f) {
        return valueOf(f, 'safe_to_leave_message') ? '' : 'Tell us if it is safe to leave a message';
      } },
    { name: 'topic', check: function (f) { return valueOf(f, 'topic') ? '' : 'Choose what your message is about'; } },
    { name: 'message', check: function (f) { return valueOf(f, 'message') ? '' : 'Enter your message'; } }
  ];

  function firstInput(form, name) {
    return $('[name="' + name + '"]', form);
  }

  function holderOf(input) {
    if (input.type === 'radio') { return input.closest('fieldset'); }
    return input.closest('.form-group') || input.closest('.choice') || input.parentNode;
  }

  function clearErrors(area) {
    $$('.error-summary', area).forEach(function (el) { el.remove(); });
    $$('.error-message', area).forEach(function (el) { el.remove(); });
    $$('.form-group-error', area).forEach(function (el) { el.classList.remove('form-group-error'); });
    $$('[aria-invalid]', area).forEach(function (el) {
      el.removeAttribute('aria-invalid');
      var ids = (el.getAttribute('aria-describedby') || '').split(' ').filter(function (id) {
        return id && id.slice(-6) !== '-error';
      });
      if (ids.length) { el.setAttribute('aria-describedby', ids.join(' ')); }
      else { el.removeAttribute('aria-describedby'); }
    });
  }

  function showErrors(form, area, errors) {
    var summary = make('div', 'error-summary');
    summary.setAttribute('role', 'alert');
    summary.setAttribute('tabindex', '-1');
    summary.appendChild(make('h2', '', 'There is a problem'));
    var list = make('ul');
    summary.appendChild(list);

    errors.forEach(function (error) {
      var input = firstInput(form, error.name);
      if (!input) { return; }
      var errorId = (input.id || error.name) + '-error';

      var holder = holderOf(input);
      holder.classList.add('form-group-error');
      var message = make('p', 'error-message');
      message.id = errorId;
      message.appendChild(make('span', 'visually-hidden', 'Error: '));
      message.appendChild(document.createTextNode(error.message));
      var before;
      if (input.type === 'radio') { before = holder.querySelector('.choice, .choice-card') || input; }
      else if (input.type === 'checkbox') { before = holder; }
      else { before = input; }
      before.parentNode.insertBefore(message, before);

      $$('[name="' + error.name + '"]', form).forEach(function (field) {
        field.setAttribute('aria-invalid', 'true');
        var describedBy = (field.getAttribute('aria-describedby') || '') + ' ' + errorId;
        field.setAttribute('aria-describedby', describedBy.trim());
      });

      var item = make('li');
      var link = make('a', '', error.message);
      link.href = '#' + (input.id || '');
      // Don't change the address: on the booking page that would switch steps
      link.addEventListener('click', function (event) {
        event.preventDefault();
        var label = form.querySelector('label[for="' + input.id + '"]') || holder;
        label.scrollIntoView({ block: 'center' });
        input.focus({ preventScroll: true });
      });
      item.appendChild(link);
      list.appendChild(item);
    });

    area.insertBefore(summary, area.firstChild);
    focusOn(summary);
  }

  function validate(form, rules, area) {
    clearErrors(form);
    var errors = [];
    rules.forEach(function (rule) {
      var message = rule.check(form);
      if (message) { errors.push({ name: rule.name, message: message }); }
    });
    if (errors.length) { showErrors(form, area, errors); }
    return errors.length === 0;
  }

  // Sends to Formspree in the background. While the action still says
  // YOUR_FORM_ID nothing is sent and the confirmation says so.
  function sendForm(form) {
    if (form.action.indexOf('YOUR_FORM_ID') !== -1) {
      return Promise.resolve({ prototype: true });
    }
    return fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' }
    }).then(function (response) {
      if (!response.ok) { throw new Error('Form service replied ' + response.status); }
      return { prototype: false };
    });
  }

  // Disable the button while sending so it can't be pressed twice
  function setSending(button, sending, busyText) {
    if (!button) { return; }
    if (sending) {
      button.setAttribute('data-text', button.textContent);
      button.textContent = busyText;
      button.disabled = true;
    } else {
      button.textContent = button.getAttribute('data-text') || button.textContent;
      button.disabled = false;
    }
  }

  function showSendError(area) {
    var box = make('div', 'error-summary');
    box.setAttribute('role', 'alert');
    box.setAttribute('tabindex', '-1');
    box.appendChild(make('h2', '', 'Sorry, there was a problem sending this'));
    box.appendChild(make('p', '', 'Please check your internet connection and try again, or call us on ' + HUB_PHONE + '.'));
    area.insertBefore(box, area.firstChild);
    focusOn(box);
  }

  // ---------- Booking ----------
  function initBooking() {
    var form = $('form.wizard');
    if (!form) { return; }
    form.noValidate = true;

    // Pre-select the event from links like book.html?event=event-walk-12
    var chosen = getParam('event');
    var radio = chosen && document.getElementById(chosen);
    if (radio && radio.name === 'event') {
      radio.checked = true;
      var note = make('p', 'chosen-note',
        'You chose: ' + radio.value + '. Check it is right, then press Continue.');
      var fieldset = radio.closest('fieldset');
      fieldset.parentNode.insertBefore(note, fieldset);
    }

    // "Continue" is a link, so cancel it if the step has errors
    $$('.wizard-step', form).forEach(function (step) {
      var next = step.querySelector('.step-nav .btn-primary');
      if (!next) { return; }
      next.addEventListener('click', function (event) {
        var rules = BOOKING_RULES.filter(function (rule) { return rule.step === step.id; });
        if (!validate(form, rules, step)) { event.preventDefault(); }
      });
    });

    // Move focus to the new step's heading for screen reader users
    window.addEventListener('hashchange', function () {
      var target = document.getElementById(window.location.hash.slice(1));
      if (target && form.contains(target)) {
        focusOn(target.querySelector('h2'));
      }
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!validate(form, BOOKING_RULES, form)) { return; }

      // Reference number shown on screen and sent with the booking
      var reference = 'WH-' + Math.floor(1000 + Math.random() * 9000);
      var refField = form.elements.reference;
      if (!refField) {
        refField = make('input');
        refField.type = 'hidden';
        refField.name = 'reference';
        form.appendChild(refField);
      }
      refField.value = reference;

      var button = $('button[type="submit"]', form);
      setSending(button, true, 'Sending booking…');

      sendForm(form).then(function (result) {
        showBookingConfirmation(form, reference, result.prototype);
      }).catch(function () {
        setSending(button, false);
        showSendError(form);
      });
    });
  }

  function showBookingConfirmation(form, reference, prototypeMode) {
    var eventChoice = $$('input[name="event"]', form).filter(function (r) { return r.checked; })[0];
    var eventName = eventChoice ? eventChoice.value : 'your event';
    var contactBy = valueOf(form, 'contact_by');
    var howWeContact = { 'email': 'by email', 'text message': 'by text message', 'phone call': 'with a phone call' }[contactBy] || '';

    var box = make('div', 'confirmation');
    var panel = make('div', 'success-panel');
    panel.appendChild(make('h2', '', 'Booking request sent'));
    panel.appendChild(make('p', '', 'Your reference number is'));
    panel.appendChild(make('p', 'reference', reference));
    box.appendChild(panel);

    // Testers expected a confirmation email that a prototype can't send, so say so plainly.
    box.appendChild(make('p', 'warning-panel', prototypeMode
      ? 'Prototype: this booking was not really sent, because the form service is not set up yet.'
      : 'This is a student prototype. Your booking reached our test inbox, but we will not send you an email or text message.'));

    box.appendChild(make('h2', '', 'What happens next'));
    box.appendChild(make('p', '', 'You asked to book: ' + eventName + '.'));
    box.appendChild(make('p', '', 'In the real service, we would confirm your place within 1 working day ' + howWeContact + '. Keep your reference number in case you need to contact us.'));
    box.appendChild(make('p', '', 'If you cannot come, please tell us so someone else can have your place.'));
    var links = make('p');
    var more = make('a', '', 'See more events');
    more.href = 'whats-on.html';
    var home = make('a', '', 'Back to the homepage');
    home.href = 'index.html';
    links.appendChild(more);
    links.appendChild(document.createTextNode(' · '));
    links.appendChild(home);
    box.appendChild(links);

    form.replaceWith(box);
    document.title = 'Booking request sent – ' + document.title;
    if (window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    focusOn(panel);
  }

  // ---------- Booking: show only the contact field that's needed ----------
  // A tester left the email empty because it looked optional, then got an error.
  // Now only the field that matches their choice appears. Without JS both stay.
  function initContactReveal() {
    var emailGroup = $('#email-group');
    var phoneGroup = $('#phone-group');
    if (!emailGroup || !phoneGroup) { return; }
    var form = emailGroup.closest('form');
    function update() {
      var by = valueOf(form, 'contact_by');
      emailGroup.hidden = by !== 'email';
      phoneGroup.hidden = by !== 'text message' && by !== 'phone call';
    }
    $$('input[name="contact_by"]', form).forEach(function (radio) {
      radio.addEventListener('change', update);
    });
    update();
  }

  // ---------- Contact form ----------
  function initContactForm() {
    var form = $('form[action*="formspree"]:not(.wizard)');
    if (!form) { return; }
    form.noValidate = true;

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!validate(form, CONTACT_RULES, form)) { return; }

      var button = $('button[type="submit"]', form);
      setSending(button, true, 'Sending message…');

      sendForm(form).then(function (result) {
        var replyBy = valueOf(form, 'reply_by');
        var how = { 'email': 'by email', 'phone call': 'with a phone call', 'text message': 'by text message' }[replyBy] || '';
        var box = make('div', 'confirmation');
        var panel = make('div', 'success-panel');
        panel.appendChild(make('h2', '', 'Message sent'));
        panel.appendChild(make('p', '', 'Thank you. In the real service, we would reply within 2 working days ' + how + '.'));
        box.appendChild(panel);
        box.appendChild(make('p', 'warning-panel', result.prototype
          ? 'Prototype: this message was not really sent, because the form service is not set up yet.'
          : 'This is a student prototype. Your message reached our test inbox, but we will not reply to you.'));
        form.replaceWith(box);
        focusOn(panel);
      }).catch(function () {
        setSending(button, false);
        showSendError(form);
      });
    });
  }

  // ---------- Start ----------
  initMenu();
  initQuickExit();
  initAccordion();
  initServiceSearch();
  initAtoZSearch();
  initEventFilters();
  initBooking();
  initContactReveal();
  initContactForm();
})();
