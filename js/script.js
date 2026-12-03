/* ==========================================================================
   COMMUNITY WELLBEING HUB – JAVASCRIPT  (js/script.js)
   One file for all 19 pages. Every page loads it in <head> with:
       <script src="js/script.js" defer></script>
   "defer" = download it in the background and run it after the HTML is read,
   so it never slows down the first view of the page.

   PROGRESSIVE ENHANCEMENT – the most important rule in this file
   Every page already works with NO JavaScript (links, forms, the booking
   steps). This script only makes things easier. If it fails to load (old
   phone, slow data, blocked script), nothing breaks.
   🎓 HCI: robust for every user (WCAG 4.1, GOV.UK Service Manual).

   WHAT IS IN THIS FILE (each part only runs on pages that need it)
     1. Small helpers
     2. Menu button on phones and tablets            (all pages)
     3. Quick exit + "press Shift 3 times"           (all pages)
     4. Find support: open the right category,
        one category open at a time, search services (find-support.html)
     5. A to Z search box                             (search.html)
     6. What's on: event filters                      (whats-on.html)
     7. Form checking with clear error messages       (book.html, contact-us.html)
     8. Booking: remember the event, move focus,
        send, and show a reference number             (book.html)
     9. Contact form: send and confirm                (contact-us.html)
    10. Start everything

   KEY TO THE COMMENTS
     🎓 HCI   = the design reason (use it in your report)
     🔒       = security or privacy reason
     ✅ CHANGE = safe to edit
   ========================================================================== */

(function () {
  'use strict';

  /* ========================================================================
     1. SMALL HELPERS
     ======================================================================== */

  /** Find one element, or many, inside the page (or inside `parent`). */
  function $(selector, parent) {
    return (parent || document).querySelector(selector);
  }
  function $$(selector, parent) {
    return Array.prototype.slice.call((parent || document).querySelectorAll(selector));
  }

  /** Make an element with optional class and text.
      🔒 We always use textContent, never innerHTML, for words that come from
      the visitor. That stops anyone injecting code into the page (XSS). */
  function make(tag, className, text) {
    var el = document.createElement(tag);
    if (className) { el.className = className; }
    if (text) { el.textContent = text; }
    return el;
  }

  /** Lower case, accents removed and extra spaces trimmed, so "Crèche",
      "creche" and " CRECHE " all match. */
  function normalise(text) {
    return (text || '')
      .toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Wait until the person stops typing before searching (less flicker,
      fewer screen reader announcements). */
  function debounce(fn, wait) {
    var timer;
    return function () {
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(null, args); }, wait);
    };
  }

  /** Words people use → words on our pages.
      🎓 HCI: Nielsen #2 – match the user's language, not ours. Amira might
      type "doctor" while the page says "GP"; Callum might type "anxiety".
      ✅ CHANGE: add more words here at any time (all lower case). */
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

  /** Does `text` contain the search words (or a word that means the same)? */
  function matches(text, query) {
    var hay = normalise(text);
    var words = normalise(query).split(' ').filter(Boolean);
    return words.every(function (word) {
      var options = [word].concat(SYNONYMS[word] || []);
      return options.some(function (option) { return hay.indexOf(option) !== -1; });
    });
  }

  /** "1 service" / "3 services" */
  function plural(count, one, many) {
    return count + ' ' + (count === 1 ? one : many);
  }

  /** Read ?q=doctor or ?event=event-walk-12 from the web address. */
  function getParam(name) {
    try {
      return new URLSearchParams(window.location.search).get(name);
    } catch (e) {
      return null;
    }
  }

  /** Put keyboard focus on an element that isn't normally focusable
      (a heading or a message box), so screen readers read it next. */
  function focusOn(el) {
    if (!el) { return; }
    if (!el.hasAttribute('tabindex')) { el.setAttribute('tabindex', '-1'); }
    el.focus();
  }

  var HUB_PHONE = '020 7946 0000';   // ✅ CHANGE: keep the same as the footer


  /* ========================================================================
     2. MENU BUTTON ON PHONES AND TABLETS
     🎓 HCI: wireframe note 2 – the word "Menu" beside the ☰ icon, because an
     icon alone was missed in concept A. Without JavaScript, every menu link
     is simply shown (nothing is ever hidden from anyone).
     ======================================================================== */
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

    // Escape closes the menu and puts focus back on the button (WCAG 2.1.2)
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        button.focus();
      }
    });
  }


  /* ========================================================================
     3. QUICK EXIT
     🎓 HCI: for people like Callum, or anyone who is not safe at home.
     • location.replace() swaps this page for Google, so pressing Back does
       NOT bring this page back (a normal link would).
     • The page goes blank straight away, before Google has loaded.
     • Keyboard shortcut: press Shift 3 times in a row (the same shortcut as
       GOV.UK's "Exit this page"). Any other key in between resets the count,
       so typing capital letters in a form never triggers it.
     It still can't delete the browser history – the accessibility statement
     says so honestly.
     ======================================================================== */
  function initQuickExit() {
    var exitLink = $('.btn-exit');
    if (!exitLink) { return; }
    var exitUrl = exitLink.getAttribute('href') || 'https://www.google.co.uk';

    function leaveNow() {
      document.body.hidden = true;           // hide the page immediately
      document.title = 'Google';
      window.location.replace(exitUrl);       // no way "Back" to this page
    }

    exitLink.addEventListener('click', function (event) {
      event.preventDefault();
      leaveNow();
    });

    var shiftCount = 0;
    var resetTimer;
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Shift') { shiftCount = 0; return; }
      if (event.repeat) { return; }           // holding Shift down counts once
      shiftCount += 1;
      clearTimeout(resetTimer);
      resetTimer = setTimeout(function () { shiftCount = 0; }, 2000);
      if (shiftCount >= 3) { leaveNow(); }
    });
  }


  /* ========================================================================
     4. FIND SUPPORT
     ======================================================================== */

  /* 4a. Accordion
     • Opens the category named in the web address. Links like
       find-support.html#english now land on an OPEN "Learn English" section
       (before, it was closed and people had to find it again).
     • Only one category open at a time.
       🎓 HCI: wireframe note 11 – keeps the page short on a phone
       (progressive disclosure, less cognitive load). */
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
        // While searching we open several sections on purpose, so skip this.
        if (!section.open || accordion.classList.contains('is-searching')) { return; }
        sections.forEach(function (other) {
          if (other !== section) { other.open = false; }
        });
      });
    });
  }

  /* 4b. "Search services" box
     🎓 HCI: wireframe note 10 – Priya knows what she wants, so she can type
     instead of opening every category (Nielsen #7 – flexibility and
     efficiency). Results are announced to screen readers (role="status"). */
  function initServiceSearch() {
    var input = $('#service-search');
    var accordion = $('.accordion');
    var status = $('#service-search-status');
    if (!input || !accordion || !status) { return; }

    var sections = $$('details', accordion);

    function run() {
      var query = input.value;
      var total = 0;

      if (!normalise(query)) {                 // empty box: back to normal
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
    // Pressing Enter inside the box shouldn't reload the page
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); run(); }
    });
  }


  /* ========================================================================
     5. A TO Z SEARCH (search.html)
     The homepage search box sends people here with ?q=their+words.
     This fills in the box and shows only the matching topics.
     🎓 HCI: fixes a known problem – the search box used to lead to the whole
     A to Z list. Nielsen #9: a "no results" message says what to do next.
     ======================================================================== */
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

      // Hide letter buttons whose section is now empty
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


  /* ========================================================================
     6. WHAT'S ON: EVENT FILTERS
     🎓 HCI: wireframe note 14 – type chips plus a "Free crèche" filter let
     Amira find an ESOL class with a crèche in one step (faceted
     classification, Nielsen #7). The count ("Showing 4 of 12 events") is
     read out by screen readers (Nielsen #1 – visibility of system status).
     Each event card has data-type="classes|groups|family|advice" in the HTML.
     ======================================================================== */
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
        var okCreche = !creche || normalise(card.textContent).indexOf('creche') !== -1;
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

    form.addEventListener('change', run);
    form.addEventListener('submit', function (event) { event.preventDefault(); run(); });
    form.addEventListener('reset', function () { setTimeout(run, 0); });  // after the boxes reset
    run();
  }


  /* ========================================================================
     7. FORM CHECKING WITH CLEAR ERROR MESSAGES
     🎓 HCI: wireframe note 20 and the GOV.UK error pattern:
       • an error summary at the top, with a link to each problem
       • the same message next to the field, in red with a red bar
       • plain words that say how to fix it ("Enter your email address"),
         never "Invalid input" (Nielsen #9, WCAG 3.3.1 and 3.3.3)
       • aria-invalid and aria-describedby, so screen readers read the error
     Without JavaScript, the browser's own "required" checks still work.
     ======================================================================== */

  // ✅ CHANGE: the rules for each field. Each rule returns an error message,
  //    or '' if the answer is fine.
  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_PATTERN = /^\+?[0-9]{9,15}$/;   // UK and international numbers

  function valueOf(form, name) {
    var field = form.elements[name];
    if (!field) { return ''; }
    if (typeof RadioNodeList !== 'undefined' && field instanceof RadioNodeList) {
      return field.value;                      // the ticked radio button's value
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

  // Each rule: the field's name, which step it is on (booking only), and a check.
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

  /** The first input for a field name (for radio buttons: the first option). */
  function firstInput(form, name) {
    return $('[name="' + name + '"]', form);
  }

  /** The box that holds the field: its fieldset, .form-group or .choice. */
  function holderOf(input) {
    if (input.type === 'radio') { return input.closest('fieldset'); }
    return input.closest('.form-group') || input.closest('.choice') || input.parentNode;
  }

  /** Remove every error message from inside `area`. */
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

  /** Show the errors next to each field and in a summary at the top of `area`. */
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

      // 1. The message next to the field
      var holder = holderOf(input);
      holder.classList.add('form-group-error');
      var message = make('p', 'error-message');
      message.id = errorId;
      message.appendChild(make('span', 'visually-hidden', 'Error: '));
      message.appendChild(document.createTextNode(error.message));
      var before;
      if (input.type === 'radio') { before = holder.querySelector('.choice, .choice-card') || input; }
      else if (input.type === 'checkbox') { before = holder; }      // above the tick box
      else { before = input; }                                      // after label and hint
      before.parentNode.insertBefore(message, before);

      // 2. Tell screen readers the field has an error
      $$('[name="' + error.name + '"]', form).forEach(function (field) {
        field.setAttribute('aria-invalid', 'true');
        var describedBy = (field.getAttribute('aria-describedby') || '') + ' ' + errorId;
        field.setAttribute('aria-describedby', describedBy.trim());
      });

      // 3. A link in the summary that jumps to the field
      var item = make('li');
      var link = make('a', '', error.message);
      link.href = '#' + (input.id || '');
      link.addEventListener('click', function (event) {
        // Don't change the web address: on the booking page that would
        // switch to a different step.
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

  /** Check `rules` and show any errors. Returns true if everything is OK. */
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

  /** Send a form to Formspree in the background.
      ✅ CHANGE: replace YOUR_FORM_ID in the HTML with your Formspree form ID.
      Until then the form runs in "prototype mode" and says nothing was sent. */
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

  /** While sending: grey out the button and change its words, so nobody
      presses it twice. 🎓 HCI: visibility of system status (Nielsen #1). */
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

  /** "Sorry, it didn't send" message with a phone number to call. */
  function showSendError(area) {
    var box = make('div', 'error-summary');
    box.setAttribute('role', 'alert');
    box.setAttribute('tabindex', '-1');
    box.appendChild(make('h2', '', 'Sorry, there was a problem sending this'));
    box.appendChild(make('p', '', 'Please check your internet connection and try again, or call us on ' + HUB_PHONE + '.'));
    area.insertBefore(box, area.firstChild);
    focusOn(box);
  }


  /* ========================================================================
     8. BOOKING (book.html)
     ======================================================================== */
  function initBooking() {
    var form = $('form.wizard');
    if (!form) { return; }
    form.noValidate = true;    // we show our own, clearer messages instead

    /* 8a. Remember the event chosen on What's on or the homepage.
       Links look like book.html?event=event-walk-12
       🎓 HCI: fixes a known problem (people had to choose the event again).
       Nielsen #6 – recognition rather than recall. */
    var chosen = getParam('event');
    var radio = chosen && document.getElementById(chosen);
    if (radio && radio.name === 'event') {
      radio.checked = true;
      var note = make('p', 'chosen-note',
        'You chose: ' + radio.value + '. Check it is right, then press Continue.');
      var fieldset = radio.closest('fieldset');
      fieldset.parentNode.insertBefore(note, fieldset);
    }

    /* 8b. Check each step before moving on.
       "Continue" is a link (href="#step-2"). If the step has a problem we
       stop the link and show the errors instead. */
    $$('.wizard-step', form).forEach(function (step) {
      var next = step.querySelector('.step-nav .btn-primary');
      if (!next) { return; }
      next.addEventListener('click', function (event) {
        var rules = BOOKING_RULES.filter(function (rule) { return rule.step === step.id; });
        if (!validate(form, rules, step)) { event.preventDefault(); }
      });
    });

    /* 8c. Move keyboard focus to the new step's heading, so screen reader
       users hear "Who is coming?" straight away.
       🎓 HCI: wireframe note 17 – step indicator and orientation. */
    window.addEventListener('hashchange', function () {
      var target = document.getElementById(window.location.hash.slice(1));
      if (target && form.contains(target)) {
        focusOn(target.querySelector('h2'));
      }
    });

    /* 8d. Send the booking and show a confirmation with a reference number.
       🎓 HCI: wireframe note 22 – a reference and "what happens next" show
       that the booking worked (Norman's feedback principle; fixes Amira's
       pain point of not knowing if a form went through). */
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!validate(form, BOOKING_RULES, form)) { return; }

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

    if (prototypeMode) {
      box.appendChild(make('p', 'warning-panel',
        'Prototype: this booking was not really sent, because the form service is not set up yet.'));
    }

    box.appendChild(make('h2', '', 'What happens next'));
    box.appendChild(make('p', '', 'You asked to book: ' + eventName + '.'));
    box.appendChild(make('p', '', 'We will confirm your place within 1 working day ' + howWeContact + '. Keep your reference number in case you need to contact us.'));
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
    if (window.history.replaceState) {             // leave the #check step
      window.history.replaceState(null, '', window.location.pathname);
    }
    focusOn(panel);
  }


  /* ========================================================================
     9. CONTACT FORM (contact-us.html)
     ======================================================================== */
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
        panel.appendChild(make('p', '', 'Thank you. We will reply within 2 working days ' + how + '.'));
        box.appendChild(panel);
        if (result.prototype) {
          box.appendChild(make('p', 'warning-panel',
            'Prototype: this message was not really sent, because the form service is not set up yet.'));
        }
        form.replaceWith(box);
        focusOn(panel);
      }).catch(function () {
        setSending(button, false);
        showSendError(form);
      });
    });
  }


  /* ========================================================================
     10. START EVERYTHING
     Each function checks for its own HTML first, so it's safe to run them
     all on every page.
     ======================================================================== */
  initMenu();
  initQuickExit();
  initAccordion();
  initServiceSearch();
  initAtoZSearch();
  initEventFilters();
  initBooking();
  initContactForm();
})();
