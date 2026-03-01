/* ============================================================
   JARINRAKSA OY – main.js
   ============================================================ */

'use strict';

/* ── NAVIGAATIO: SCROLL-VARJO & HAMBURGER ── */
(function initNav() {
  const header     = document.querySelector('.site-header');
  const hamburger  = document.getElementById('hamburger');
  const navMenu    = document.getElementById('nav-menu');
  const navLinks   = document.querySelectorAll('.nav-links a');

  // Luo overlay mobiilivalikkoa varten
  const overlay = document.createElement('div');
  overlay.classList.add('nav-overlay');
  overlay.setAttribute('aria-hidden', 'true');
  document.body.appendChild(overlay);

  // Scroll: lisää varjo headeriin
  function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Avaa / sulje mobiilivalikko
  function openMenu() {
    navMenu.classList.add('open');
    overlay.classList.add('open');
    hamburger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    navMenu.classList.remove('open');
    overlay.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  function toggleMenu() {
    const isOpen = navMenu.classList.contains('open');
    isOpen ? closeMenu() : openMenu();
  }

  hamburger.addEventListener('click', toggleMenu);
  overlay.addEventListener('click', closeMenu);

  // Sulje valikko linkkiä klikatessa
  navLinks.forEach(function(link) {
    link.addEventListener('click', function() {
      if (navMenu.classList.contains('open')) {
        closeMenu();
      }
    });
  });

  // Sulje Escape-näppäimellä
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && navMenu.classList.contains('open')) {
      closeMenu();
      hamburger.focus();
    }
  });
})();


/* ── SMOOTH SCROLL (ankkurilinkit) ── */
(function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;

      const target = document.querySelector(targetId);
      if (!target) return;

      e.preventDefault();

      const headerH = document.querySelector('.site-header').offsetHeight;
      const targetY = target.getBoundingClientRect().top + window.scrollY - headerH - 12;

      window.scrollTo({ top: targetY, behavior: 'smooth' });

      // Päivitä focus saavutettavuutta varten
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      target.addEventListener('blur', function onBlur() {
        target.removeAttribute('tabindex');
        target.removeEventListener('blur', onBlur);
      });
    });
  });
})();


/* ── SCROLL-ANIMAATIOT (IntersectionObserver) ── */
(function initScrollAnimations() {
  // Lisää fade-up-luokka animoitaville elementeille
  const animTargets = [
    '.palvelu-card',
    '.galleria-item',
    '.miksi-item',
    '.yhteys-kortti',
    '.trust-item',
    '.yhteys-alue',
    '.cta-band-teksti',
    '.section-header',
    '.section-header-light'
  ];

  const elements = document.querySelectorAll(animTargets.join(', '));

  elements.forEach(function(el, i) {
    el.classList.add('fade-up');
    // Porrastus samantyyppisille elementeille
    const delay = (i % 4) * 80;
    el.style.transitionDelay = delay + 'ms';
  });

  if (!('IntersectionObserver' in window)) {
    // Fallback: näytä kaikki heti
    elements.forEach(function(el) {
      el.classList.add('visible');
    });
    return;
  }

  const observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px'
  });

  elements.forEach(function(el) {
    observer.observe(el);
  });
})();


/* ── LOMAKE: LÄHETYS & PALAUTE ── */
(function initForm() {
  const form       = document.getElementById('tarjouspyynto');
  const submitBtn  = document.getElementById('submit-btn');
  const viestiEl   = document.getElementById('form-viesti');

  if (!form) return;

  function setMessage(teksti, tyyppi) {
    viestiEl.textContent = teksti;
    viestiEl.className   = 'form-viesti ' + tyyppi;
  }

  function clearMessage() {
    viestiEl.textContent = '';
    viestiEl.className   = 'form-viesti';
  }

  function setLoading(loading) {
    if (loading) {
      submitBtn.classList.add('loading');
      submitBtn.disabled = true;
      submitBtn.setAttribute('aria-busy', 'true');
    } else {
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
      submitBtn.removeAttribute('aria-busy');
    }
  }

  // Yksinkertainen kenttävalidointi ennen lähetystä
  function validateForm() {
    const nimi     = form.querySelector('#nimi').value.trim();
    const puhelin  = form.querySelector('#puhelin').value.trim();
    const kohde    = form.querySelector('#kohdetyyppi').value;
    const viesti   = form.querySelector('#viesti').value.trim();

    if (!nimi) {
      return 'Täytä nimesi.';
    }
    if (!puhelin) {
      return 'Täytä puhelinnumerosi.';
    }
    if (!kohde) {
      return 'Valitse remonttityyppi.';
    }
    if (viesti.length < 10) {
      return 'Kirjoita lyhyt kuvaus kohteesta (vähintään 10 merkkiä).';
    }
    return null;
  }

  form.addEventListener('submit', async function(e) {
    e.preventDefault();
    clearMessage();

    const virhe = validateForm();
    if (virhe) {
      setMessage(virhe, 'error');
      return;
    }

    setLoading(true);

    const data = new FormData(form);

    try {
      const response = await fetch(form.action, {
        method:  'POST',
        body:    data,
        headers: { 'Accept': 'application/json' }
      });

      if (response.ok) {
        setMessage(
          'Tarjouspyyntösi on lähetetty. Otamme yhteyttä arkisin.',
          'success'
        );
        form.reset();

        // Vie katse viestipalkkiin
        viestiEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else {
        const json = await response.json().catch(function() { return {}; });
        if (json.errors) {
          setMessage(
            'Lähetys epäonnistui: ' + json.errors.map(function(err) {
              return err.message;
            }).join(', '),
            'error'
          );
        } else {
          setMessage(
            'Lähetys epäonnistui. Voit ottaa yhteyttä suoraan puhelimitse: 040 0450902.',
            'error'
          );
        }
      }
    } catch (err) {
      setMessage(
        'Verkkovirhe. Tarkista yhteytesi ja yritä uudelleen, tai soita 040 0450902.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  });

  // Poista virheviesti kun käyttäjä alkaa kirjoittaa
  form.querySelectorAll('input, select, textarea').forEach(function(field) {
    field.addEventListener('input', function() {
      if (viestiEl.classList.contains('error')) {
        clearMessage();
      }
    }, { once: false });
  });
})();


/* ── GALLERIA: LIGHTBOX (yksinkertainen) ── */
(function initLightbox() {
  const galleryImgs = document.querySelectorAll('.galleria-img');
  if (!galleryImgs.length) return;

  // Luo lightbox-elementit
  const lightbox = document.createElement('div');
  lightbox.id = 'lightbox';
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', 'Kuvan suurennos');
  lightbox.style.cssText = [
    'display:none',
    'position:fixed',
    'inset:0',
    'z-index:9000',
    'background:rgba(10,22,40,0.95)',
    'align-items:center',
    'justify-content:center',
    'cursor:zoom-out',
    'padding:2rem'
  ].join(';');

  const lbImg = document.createElement('img');
  lbImg.alt = '';
  lbImg.style.cssText = [
    'max-width:90vw',
    'max-height:88vh',
    'object-fit:contain',
    'border-radius:6px',
    'box-shadow:0 24px 80px rgba(0,0,0,0.6)',
    'transition:opacity 0.25s ease'
  ].join(';');

  const lbCaption = document.createElement('p');
  lbCaption.style.cssText = [
    'position:absolute',
    'bottom:1.5rem',
    'left:50%',
    'transform:translateX(-50%)',
    'color:rgba(255,255,255,0.7)',
    'font-size:0.82rem',
    'letter-spacing:0.04em',
    'text-align:center',
    'max-width:600px',
    'font-family:Inter,sans-serif'
  ].join(';');

  const lbClose = document.createElement('button');
  lbClose.setAttribute('aria-label', 'Sulje kuva');
  lbClose.style.cssText = [
    'position:absolute',
    'top:1rem',
    'right:1.25rem',
    'background:none',
    'border:none',
    'color:rgba(255,255,255,0.75)',
    'font-size:2rem',
    'cursor:pointer',
    'line-height:1',
    'padding:0.25rem 0.5rem',
    'border-radius:4px',
    'transition:color 0.2s'
  ].join(';');
  lbClose.innerHTML = '&times;';
  lbClose.addEventListener('mouseenter', function() {
    lbClose.style.color = '#fff';
  });
  lbClose.addEventListener('mouseleave', function() {
    lbClose.style.color = 'rgba(255,255,255,0.75)';
  });

  lightbox.appendChild(lbImg);
  lightbox.appendChild(lbCaption);
  lightbox.appendChild(lbClose);
  document.body.appendChild(lightbox);

  let previousFocus = null;

  function openLightbox(src, alt, caption) {
    previousFocus = document.activeElement;
    lbImg.style.opacity = '0';
    lbImg.src = src;
    lbImg.alt = alt || '';
    lbCaption.textContent = caption || '';
    lightbox.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    lbImg.onload = function() {
      lbImg.style.opacity = '1';
    };
    lbClose.focus();
  }

  function closeLightbox() {
    lightbox.style.display = 'none';
    document.body.style.overflow = '';
    if (previousFocus) {
      previousFocus.focus();
    }
  }

  // Tee galleriakuvat klikattaviksi
  galleryImgs.forEach(function(img) {
    img.style.cursor = 'zoom-in';
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Suurenna kuva: ' + (img.alt || 'työnäyte'));

    function handleOpen() {
      const figure  = img.closest('figure');
      const caption = figure ? figure.querySelector('figcaption') : null;
      openLightbox(img.src, img.alt, caption ? caption.textContent : '');
    }

    img.addEventListener('click', handleOpen);
    img.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleOpen();
      }
    });
  });

  lightbox.addEventListener('click', function(e) {
    if (e.target === lightbox) closeLightbox();
  });

  lbClose.addEventListener('click', closeLightbox);

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && lightbox.style.display === 'flex') {
      closeLightbox();
    }
  });
})();


/* ── ACTIVE NAV LINK: SCROLLSPY ── */
(function initScrollSpy() {
  const sections = document.querySelectorAll('section[id]');
  const navItems = document.querySelectorAll('.nav-links a[href^="#"]');

  if (!sections.length || !navItems.length) return;

  const headerH = document.querySelector('.site-header').offsetHeight + 20;

  const observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navItems.forEach(function(link) {
          link.classList.remove('active');
          if (link.getAttribute('href') === '#' + id) {
            link.classList.add('active');
          }
        });
      }
    });
  }, {
    rootMargin: '-' + headerH + 'px 0px -55% 0px',
    threshold: 0
  });

  sections.forEach(function(section) {
    observer.observe(section);
  });
})();