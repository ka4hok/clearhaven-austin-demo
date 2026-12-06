(function () {
  'use strict';

  var STORAGE_KEY = 'clearhaven_cookie_consent';

  var PRICING = {
    standard: { base: 79, bed: 28, bath: 22, label: 'Standard Cleaning' },
    deep: { base: 149, bed: 45, bath: 35, label: 'Deep Cleaning' },
    move: { base: 189, bed: 50, bath: 40, label: 'Move-In / Move-Out Cleaning' }
  };

  var DISCOUNTS = {
    once: { rate: 0, label: 'One-time visit' },
    monthly: { rate: 0.05, label: 'Monthly' },
    biweekly: { rate: 0.1, label: 'Every two weeks' },
    weekly: { rate: 0.15, label: 'Weekly' }
  };

  function $(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function $$(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function readConsent() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveConsent(analytics) {
    var record = {
      necessary: true,
      analytics: Boolean(analytics),
      savedAt: new Date().toISOString()
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch (e) {
      return record;
    }
    return record;
  }

  function initMenu() {
    var toggle = $('.menu-toggle');
    var nav = $('#site-nav');
    if (!toggle || !nav) return;

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('open', open);
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    $$('a', nav).forEach(function (link) {
      link.addEventListener('click', function () {
        setOpen(false);
      });
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 820) setOpen(false);
    });
  }

  function initAccordion() {
    $$('.faq-q').forEach(function (button) {
      button.addEventListener('click', function () {
        var expanded = button.getAttribute('aria-expanded') === 'true';
        var panel = document.getElementById(button.getAttribute('aria-controls'));
        $$('.faq-q').forEach(function (other) {
          other.setAttribute('aria-expanded', 'false');
          var otherPanel = document.getElementById(other.getAttribute('aria-controls'));
          if (otherPanel) otherPanel.classList.remove('open');
        });
        if (!expanded && panel) {
          button.setAttribute('aria-expanded', 'true');
          panel.classList.add('open');
        }
      });
    });
  }

  function initTabs() {
    var tabs = $$('.tab-btn');
    if (!tabs.length) return;

    function select(tab) {
      tabs.forEach(function (item) {
        var active = item === tab;
        item.setAttribute('aria-selected', String(active));
        item.tabIndex = active ? 0 : -1;
        var panel = document.getElementById(item.getAttribute('aria-controls'));
        if (panel) panel.hidden = !active;
      });
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        select(tab);
      });
      tab.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
        if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
        if (event.key === 'Home') next = tabs[0];
        if (event.key === 'End') next = tabs[tabs.length - 1];
        if (next) {
          event.preventDefault();
          select(next);
          next.focus();
        }
      });
    });
  }

  function formatMoney(value) {
    return '$' + Math.round(value).toLocaleString('en-US');
  }

  function initCalculator() {
    var form = $('#price-calc');
    if (!form) return;

    var service = $('#calc-service');
    var beds = $('#calc-beds');
    var baths = $('#calc-baths');
    var freq = $('#calc-freq');
    var price = $('#calc-price');
    var saving = $('#calc-saving');
    var note = $('#calc-note');
    var link = $('#calc-link');

    function update() {
      var plan = PRICING[service.value];
      var recurringAllowed = service.value === 'standard';

      freq.disabled = !recurringAllowed;
      if (!recurringAllowed) freq.value = 'once';

      var subtotal = plan.base + plan.bed * Number(beds.value) + plan.bath * Number(baths.value);
      var discount = DISCOUNTS[freq.value];
      var total = subtotal * (1 - discount.rate);

      price.textContent = formatMoney(total);

      if (discount.rate > 0) {
        saving.textContent = 'You save ' + formatMoney(subtotal - total) + ' per visit with ' + discount.label.toLowerCase() + ' service.';
      } else {
        saving.textContent = recurringAllowed
          ? 'Book recurring service and save up to 15% per visit.'
          : 'Recurring discounts apply to Standard Cleaning only.';
      }

      note.textContent = plan.label + ' for ' + (Number(beds.value) === 0 ? 'a studio' : beds.value + (beds.value === '1' ? ' bedroom' : ' bedrooms')) + ' and ' + baths.value + (baths.value === '1' ? ' bathroom' : ' bathrooms') + '. Estimate only; final quote is confirmed before your visit.';

      var params = new URLSearchParams({
        service: service.value,
        beds: beds.value,
        baths: baths.value,
        freq: freq.value,
        price: String(Math.round(total))
      });
      var target = 'contact.html?' + params.toString() + '#booking';
      link.setAttribute('href', target);
      $$('[data-book-sync]').forEach(function (anchor) {
        anchor.setAttribute('href', target);
      });
    }

    [service, beds, baths, freq].forEach(function (control) {
      control.addEventListener('change', update);
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
    });

    update();
  }

  function prefillBooking() {
    var form = $('#booking-form');
    if (!form || !window.URLSearchParams) return;
    var params = new URLSearchParams(window.location.search);
    var service = params.get('service');
    var field = form.elements.service;
    var validService = service && (PRICING[service] || service === 'office');
    if (validService && field) field.value = service;

    var priceParam = params.get('price');
    var price = /^\d{1,5}$/.test(priceParam || '') ? priceParam : '';
    var box = $('#selected-plan');
    var boxText = $('#selected-text');
    var clearBtn = $('#clear-plan');

    if (box && boxText && validService) {
      var name = service === 'office' ? 'Office Cleaning' : PRICING[service].label;
      boxText.textContent = price
        ? name + ' — estimated ' + formatMoney(Number(price)) + ' per visit'
        : name + ' — custom quote';
      form.elements.price.value = price;
      box.hidden = false;
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        form.elements.price.value = '';
        form.elements.service.value = '';
        box.hidden = true;
        form.elements.service.focus();
      });
    }

    var extra = [];
    if (params.get('beds') !== null) {
      var bedCount = params.get('beds');
      extra.push(bedCount === '0' ? 'Studio' : bedCount + ' bedroom(s)');
    }
    if (params.get('baths')) extra.push(params.get('baths') + ' bathroom(s)');
    if (params.get('freq') && DISCOUNTS[params.get('freq')]) extra.push(DISCOUNTS[params.get('freq')].label);
    if (extra.length && form.elements.message && !form.elements.message.value) {
      form.elements.message.value = 'Home details from the price calculator: ' + extra.join(', ') + '.';
    }
  }

  var validators = {
    name: function (value) {
      return value.trim().length >= 2 ? '' : 'Please enter your full name.';
    },
    email: function (value) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()) ? '' : 'Please enter a valid email address.';
    },
    phone: function (value) {
      var digits = value.replace(/\D/g, '');
      if (digits.length === 11 && digits.charAt(0) === '1') digits = digits.slice(1);
      return digits.length === 10 ? '' : 'Please enter a 10-digit U.S. phone number.';
    },
    zip: function (value) {
      return /^\d{5}$/.test(value.trim()) ? '' : 'Please enter a 5-digit ZIP code.';
    },
    service: function (value) {
      return value ? '' : 'Please choose a service.';
    },
    date: function (value) {
      if (!value) return 'Please choose a preferred date.';
      var picked = new Date(value + 'T00:00:00');
      var today = new Date();
      today.setHours(0, 0, 0, 0);
      return picked >= today ? '' : 'Please choose today or a future date.';
    },
    consent: function (value, field) {
      return field.checked ? '' : 'Please agree to the Privacy Policy to continue.';
    }
  };

  function setFieldState(field, message) {
    var wrapper = field.closest('.field');
    if (!wrapper) return;
    var errorBox = $('.error-msg', wrapper);
    wrapper.classList.toggle('invalid', Boolean(message));
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (errorBox) errorBox.textContent = message;
  }

  function validateField(field) {
    var rule = validators[field.name];
    if (!rule) return true;
    var message = rule(field.value, field);
    setFieldState(field, message);
    return !message;
  }

  function initBookingForm() {
    var form = $('#booking-form');
    var backdrop = $('#confirm-modal');
    if (!form || !backdrop) return;

    var minDate = new Date();
    var yyyy = minDate.getFullYear();
    var mm = String(minDate.getMonth() + 1).padStart(2, '0');
    var dd = String(minDate.getDate()).padStart(2, '0');
    if (form.elements.date) form.elements.date.min = yyyy + '-' + mm + '-' + dd;

    var fields = $$('input, select, textarea', form).filter(function (field) {
      return validators[field.name];
    });

    fields.forEach(function (field) {
      var eventName = field.tagName === 'SELECT' || field.type === 'checkbox' || field.type === 'date' ? 'change' : 'blur';
      field.addEventListener(eventName, function () {
        validateField(field);
      });
      field.addEventListener('input', function () {
        if (field.closest('.field').classList.contains('invalid')) validateField(field);
      });
    });

    var lastFocus = null;

    function openModal() {
      lastFocus = document.activeElement;
      backdrop.classList.add('open');
      backdrop.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      var closeBtn = $('[data-close-modal]', backdrop);
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      backdrop.classList.remove('open');
      backdrop.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }

    $$('[data-close-modal]', backdrop).forEach(function (button) {
      button.addEventListener('click', closeModal);
    });

    backdrop.addEventListener('click', function (event) {
      if (event.target === backdrop) closeModal();
    });

    document.addEventListener('keydown', function (event) {
      if (!backdrop.classList.contains('open')) return;
      if (event.key === 'Escape') closeModal();
      if (event.key === 'Tab') {
        var focusable = $$('button, a[href]', backdrop);
        if (!focusable.length) return;
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var firstInvalid = null;
      fields.forEach(function (field) {
        if (!validateField(field) && !firstInvalid) firstInvalid = field;
      });

      var summary = $('#form-summary');
      if (firstInvalid) {
        if (summary) {
          summary.textContent = 'Please correct the highlighted fields and try again.';
          summary.style.display = 'block';
        }
        firstInvalid.focus();
        return;
      }
      if (summary) summary.style.display = 'none';

      var serviceSelect = form.elements.service;
      var serviceText = serviceSelect.options[serviceSelect.selectedIndex].text;
      var dateParts = form.elements.date.value.split('-');
      var dateText = new Date(Number(dateParts[0]), Number(dateParts[1]) - 1, Number(dateParts[2])).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });

      $('#sum-name').textContent = form.elements.name.value.trim();
      $('#sum-service').textContent = serviceText;
      $('#sum-date').textContent = dateText;
      $('#sum-email').textContent = form.elements.email.value.trim();
      var chosenPrice = form.elements.price.value;
      $('#sum-price').textContent = chosenPrice
        ? formatMoney(Number(chosenPrice)) + ' per visit (estimate)'
        : 'Custom quote to follow';

      form.reset();
      form.elements.price.value = '';
      var planBox = $('#selected-plan');
      if (planBox) planBox.hidden = true;
      $$('.field', form).forEach(function (wrapper) {
        wrapper.classList.remove('invalid');
      });
      openModal();
    });
  }

  function buildCookieBanner() {
    var banner = document.createElement('div');
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-live', 'polite');
    banner.setAttribute('aria-labelledby', 'cookie-title');
    banner.innerHTML =
      '<h2 id="cookie-title">Your privacy choices</h2>' +
      '<p>We use essential cookies to keep this site working and, with your permission, analytics cookies to understand how visitors use it. You can change your choice at any time. Read our <a href="privacy.html#cookies">Cookie Policy</a>.</p>' +
      '<div class="cookie-actions">' +
      '<button type="button" class="btn" data-consent="all">Accept all</button>' +
      '<button type="button" class="btn btn-outline" data-consent="essential">Essential only</button>' +
      '</div>';
    document.body.appendChild(banner);

    function hide() {
      banner.classList.remove('show');
    }

    $$('[data-consent]', banner).forEach(function (button) {
      button.addEventListener('click', function () {
        saveConsent(button.getAttribute('data-consent') === 'all');
        hide();
      });
    });

    return banner;
  }

  function initCookieConsent() {
    var banner = buildCookieBanner();
    if (!readConsent()) banner.classList.add('show');

    $$('[data-cookie-settings]').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        banner.classList.add('show');
        var first = $('[data-consent]', banner);
        if (first) first.focus();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initMenu();
    initAccordion();
    initTabs();
    initCalculator();
    prefillBooking();
    initBookingForm();
    initCookieConsent();
  });
})();
