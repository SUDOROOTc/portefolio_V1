document.addEventListener('DOMContentLoaded', () => {

    // Préférences de l'appareil : pas d'effets de survol sur tactile,
    // et pas d'animations si l'utilisateur a demandé "réduire les animations".
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const enableFancyEffects = hasFinePointer && !prefersReducedMotion;

    // =======================================================
    // 1. MENU MOBILE (accessible : aria-expanded, touche Échap)
    // =======================================================
    const menuIcon = document.getElementById('menu-icon');
    const navbar = document.getElementById('navbar');
    const menuIconI = menuIcon.querySelector('i');

    const setMenu = (open) => {
        navbar.classList.toggle('active', open);
        menuIcon.setAttribute('aria-expanded', String(open));
        menuIcon.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
        menuIconI.classList.toggle('fa-bars', !open);
        menuIconI.classList.toggle('fa-times', open);
    };

    menuIcon.addEventListener('click', () => setMenu(!navbar.classList.contains('active')));

    navbar.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => setMenu(false));
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navbar.classList.contains('active')) {
            setMenu(false);
            menuIcon.focus();
        }
    });

    // Fermer le menu en cliquant à l'extérieur
    document.addEventListener('click', (e) => {
        if (navbar.classList.contains('active') && !navbar.contains(e.target) && !menuIcon.contains(e.target)) {
            setMenu(false);
        }
    });

    // =======================================================
    // 2. LIEN ACTIF AU SCROLL (IntersectionObserver)
    // Plus léger qu'un écouteur "scroll" : aucun calcul à chaque pixel.
    // =======================================================
    const navLinks = navbar.querySelectorAll('a[href^="#"]');
    const linkById = new Map();
    navLinks.forEach(l => linkById.set(l.getAttribute('href').slice(1), l));

    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const link = linkById.get(entry.target.id);
            if (!link) return;
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    }, {
        // Une section devient "active" quand elle traverse le milieu de l'écran
        rootMargin: '-45% 0px -50% 0px'
    });

    document.querySelectorAll('section[id]').forEach(sec => sectionObserver.observe(sec));

    // =======================================================
    // 3. HERO TITLE — FADE-IN
    // =======================================================
    const heroTitle = document.getElementById('hero-title');
    if (heroTitle) {
        requestAnimationFrame(() => heroTitle.classList.add('visible'));
    }

    // =======================================================
    // 4. APPARITIONS AU SCROLL (text-reveal + scroll-reveal)
    // =======================================================
    const revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const el = entry.target;

            if (el.classList.contains('scroll-reveal')) {
                if (!prefersReducedMotion) {
                    // Délai en cascade entre éléments frères (max 0.3s)
                    const siblings = [...el.parentElement.children].filter(c => c.classList.contains('scroll-reveal'));
                    const index = Math.max(0, siblings.indexOf(el));
                    el.style.transitionDelay = `${Math.min(index * 0.08, 0.3)}s`;
                }
                // Une fois apparu, on retire la classe : les survols retrouvent leur propre transition
                const done = () => {
                    el.style.transitionDelay = '';
                    el.classList.remove('scroll-reveal');
                };
                el.addEventListener('transitionend', (ev) => { if (ev.propertyName === 'opacity') done(); }, { once: false });
                setTimeout(done, 1400); // filet de sécurité
            }

            el.classList.add('visible');
            obs.unobserve(el);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.text-reveal, .scroll-reveal').forEach(el => revealObserver.observe(el));

    // =======================================================
    // 5. BOUTONS MAGNÉTIQUES (souris uniquement)
    // =======================================================
    const MAGNETIC_STRENGTH = 0.25;  // ← Force d'attraction (0 = aucune, 1 = max)

    if (enableFancyEffects) {
        document.querySelectorAll('[data-magnetic]').forEach(btn => {
            btn.addEventListener('mousemove', (e) => {
                const rect = btn.getBoundingClientRect();
                const deltaX = (e.clientX - (rect.left + rect.width / 2)) * MAGNETIC_STRENGTH;
                const deltaY = (e.clientY - (rect.top + rect.height / 2)) * MAGNETIC_STRENGTH;
                btn.style.transition = 'transform 0.15s ease-out';
                btn.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
            });

            btn.addEventListener('mouseleave', () => {
                btn.style.transition = 'transform 0.5s cubic-bezier(0.25, 0.8, 0.25, 1)';
                btn.style.transform = '';
            });
        });
    }

    // =======================================================
    // 6. TILT 3D SUR LES CARTES PROJETS (souris uniquement)
    // Calcul limité à une fois par frame (requestAnimationFrame) = fluide.
    // =======================================================
    const MAX_TILT = 5;        // ← Degrés max d'inclinaison (doux pour rester lisible)
    const SCALE = 1.015;       // ← Zoom au survol
    const PERSPECTIVE = 1000;  // ← Profondeur 3D

    if (enableFancyEffects) {
        document.querySelectorAll('.projet-card').forEach(card => {
            const tilt = MAX_TILT;
            let frame = null;

            card.addEventListener('mousemove', (e) => {
                if (frame) return;
                frame = requestAnimationFrame(() => {
                    frame = null;
                    const rect = card.getBoundingClientRect();
                    const x = (e.clientX - rect.left) / rect.width - 0.5;
                    const y = (e.clientY - rect.top) / rect.height - 0.5;
                    card.style.transition = 'transform 0.12s ease-out, box-shadow 0.4s ease';
                    card.style.transform =
                        `perspective(${PERSPECTIVE}px) rotateX(${-y * tilt}deg) rotateY(${x * tilt}deg) scale(${SCALE})`;
                });
            });

            card.addEventListener('mouseleave', () => {
                if (frame) { cancelAnimationFrame(frame); frame = null; }
                card.style.transition = 'transform 0.6s cubic-bezier(0.25, 0.8, 0.25, 1), box-shadow 0.4s ease';
                card.style.transform = '';
            });
        });
    }

    // =======================================================
    // 7. FORMULAIRE DE CONTACT -> WHATSAPP
    // =======================================================
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const nom = document.getElementById('name').value.trim();
            const message = document.getElementById('message').value.trim();
            const texte = `Bonjour Cherif ! 👋\n\n*Nom :* ${nom}\n\n*Message :*\n${message}`;

            window.open(`https://wa.me/22666248140?text=${encodeURIComponent(texte)}`, '_blank', 'noopener');
            contactForm.reset();
        });
    }

    // =======================================================
    // 8. ANNÉE DU FOOTER (toujours à jour)
    // =======================================================
    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

});
