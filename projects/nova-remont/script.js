(function () {
  'use strict';

  const body = document.body;
  const header = document.querySelector('.site-header');
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  const form = document.querySelector('.lead-form');
  const year = document.getElementById('year');

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  const setHeaderState = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 18);
  };

  setHeaderState();
  window.addEventListener('scroll', setHeaderState, { passive: true });

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = body.classList.toggle('nav-open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) {
        body.classList.remove('nav-open');
        menuToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  const revealElements = document.querySelectorAll('[data-reveal]');

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      root: null,
      threshold: 0.14,
      rootMargin: '0px 0px -40px 0px'
    });

    revealElements.forEach((element, index) => {
      element.style.transitionDelay = `${Math.min(index % 4, 3) * 0.08}s`;
      revealObserver.observe(element);
    });
  } else {
    revealElements.forEach((element) => element.classList.add('is-visible'));
  }

  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach((item) => {
    const button = item.querySelector('.faq-item__button');
    const panel = item.querySelector('.faq-item__panel');

    if (!button || !panel) return;

    button.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');

      faqItems.forEach((otherItem) => {
        const otherButton = otherItem.querySelector('.faq-item__button');
        const otherPanel = otherItem.querySelector('.faq-item__panel');
        otherItem.classList.remove('is-open');
        if (otherButton) otherButton.setAttribute('aria-expanded', 'false');
        if (otherPanel) otherPanel.style.maxHeight = null;
      });

      if (!isOpen) {
        item.classList.add('is-open');
        button.setAttribute('aria-expanded', 'true');
        panel.style.maxHeight = `${panel.scrollHeight}px`;
      }
    });
  });

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const submitButton = form.querySelector('button[type="submit"]');
      const status = form.querySelector('.form-status');
      const formData = new FormData(form);

      if (!submitButton || !status) return;

      const originalText = submitButton.textContent;
      status.textContent = '';
      status.classList.remove('is-error');
      submitButton.disabled = true;
      submitButton.textContent = 'Отправка...';

      try {
        const response = await fetch(form.getAttribute('action') || 'send.php', {
          method: 'POST',
          body: formData,
          headers: {
            Accept: 'application/json'
          }
        });

        const payload = await response.json().catch(() => null);

        if (!response.ok || !payload || payload.success !== true) {
          throw new Error(payload && payload.message ? payload.message : 'Не удалось отправить заявку. Попробуйте ещё раз.');
        }

        status.textContent = payload.message || 'Спасибо! Заявка отправлена. Мы скоро свяжемся с вами.';
        form.reset();
      } catch (error) {
        status.classList.add('is-error');
        status.textContent = error.message || 'Ошибка отправки. Проверьте соединение и повторите попытку.';
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = originalText;
      }
    });
  }
})();
