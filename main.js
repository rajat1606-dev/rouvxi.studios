/* ==========================================================================
   ROUVXI — Main Interactive & Animation Controller
   Libraries: GSAP 3, ScrollTrigger, Lenis Smooth Scroll
   ========================================================================== */

(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const isDataSaver = Boolean(connection && connection.saveData);

  const body = document.body;
  const preloader = document.getElementById("preloader");
  const header = document.getElementById("site-header");
  const heroVideo = document.getElementById("hero-video");

  let lenis = null;

  /* ------------------------------------------------------------------------
     Safety Fallback: Never leave the page trapped behind preloader
     ------------------------------------------------------------------------ */
  function releaseLoadingState() {
    body.classList.remove("is-loading");
    if (preloader) {
      preloader.style.opacity = "0";
      preloader.style.pointerEvents = "none";
      window.setTimeout(() => {
        preloader.style.display = "none";
      }, 650);
    }
    // Ensure hero elements are always visible even if GSAP fails or times out
    document
      .querySelectorAll(".hero__logo-stage, .hero-reveal-line, .hero-fade")
      .forEach((el) => {
        if (getComputedStyle(el).opacity === "0") {
          el.style.opacity = "1";
          el.style.transform = "none";
        }
      });
  }

  const safetyTimer = window.setTimeout(releaseLoadingState, 2800);

  /* ------------------------------------------------------------------------
     1. Hero Video Setup (First 4 seconds slow loop, disabled on reduced/saveData)
     ------------------------------------------------------------------------ */
  function initHeroVideo() {
    if (!heroVideo) return;

    if (prefersReducedMotion || isDataSaver) {
      // Fall back to static black hero when user prefers reduced motion or data saver
      const sources = heroVideo.querySelectorAll("source");
      sources.forEach((src) => src.remove());
      heroVideo.removeAttribute("poster");
      heroVideo.load();
      heroVideo.style.display = "none";
      return;
    }

    const loopEnd = parseFloat(heroVideo.dataset.heroLoopEnd || "4");

    heroVideo.addEventListener("loadedmetadata", () => {
      heroVideo.playbackRate = 0.72;
    });

    heroVideo.addEventListener("timeupdate", () => {
      if (heroVideo.currentTime >= loopEnd) {
        heroVideo.currentTime = 0;
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Viewport-Gated Video Playback (Play in view, pause out of view)
     ------------------------------------------------------------------------ */
  function initViewportVideos() {
    const videos = document.querySelectorAll(".js-viewport-video");
    if (!videos.length) return;

    const tryPlay = (video) => {
      if (video.id === "hero-video" && (prefersReducedMotion || isDataSaver)) return;
      if (video.id === "hero-video") {
        video.playbackRate = 0.72;
      }
      const promise = video.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {
          // Autoplay blocked by browser policy; user can still interact safely
        });
      }
    };

    if (!("IntersectionObserver" in window)) {
      videos.forEach(tryPlay);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          if (entry.isIntersecting) {
            tryPlay(video);
          } else {
            video.pause();
          }
        });
      },
      { threshold: [0, 0.05, 0.2] }
    );

    videos.forEach((video) => {
      observer.observe(video);
      if (video.classList.contains("showcase-video")) {
        video.addEventListener("click", () => {
          if (video.paused) {
            tryPlay(video);
          } else {
            video.pause();
          }
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Sample Reel Sound Toggles (Muted by default)
     ------------------------------------------------------------------------ */
  function initSoundToggles() {
    const toggles = document.querySelectorAll(".sound-toggle[data-video-target]");
    if (!toggles.length) return;

    const syncButtonState = (btn, isMuted) => {
      const labelEl = btn.querySelector(".sound-toggle__label");
      btn.classList.toggle("is-unmuted", !isMuted);
      btn.setAttribute("aria-pressed", String(!isMuted));
      btn.setAttribute(
        "aria-label",
        isMuted ? "Turn sound on for sample video" : "Mute sample video"
      );
      if (labelEl) {
        labelEl.textContent = isMuted ? "Sound off" : "Sound on";
      }
    };

    toggles.forEach((btn) => {
      const targetId = btn.getAttribute("data-video-target");
      const targetVideo = targetId ? document.getElementById(targetId) : null;
      if (!targetVideo) return;

      // Ensure muted by default
      targetVideo.muted = true;
      syncButtonState(btn, true);

      btn.addEventListener("click", () => {
        const willUnmute = targetVideo.muted;

        // Mute other sample videos when unmuting this one so audio stays clean
        if (willUnmute) {
          toggles.forEach((otherBtn) => {
            if (otherBtn === btn) return;
            const otherId = otherBtn.getAttribute("data-video-target");
            const otherVideo = otherId ? document.getElementById(otherId) : null;
            if (otherVideo && !otherVideo.muted) {
              otherVideo.muted = true;
              syncButtonState(otherBtn, true);
            }
          });
        }

        targetVideo.muted = !willUnmute;
        syncButtonState(btn, targetVideo.muted);

        if (targetVideo.paused) {
          targetVideo.play().catch(() => {});
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Floating Champagne Gold Dust Particles
     ------------------------------------------------------------------------ */
  function initGoldDust() {
    if (prefersReducedMotion || isDataSaver) return;

    const canvas = document.getElementById("gold-dust-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let particles = [];
    let rafId = null;

    const createParticles = () => {
      const count = Math.min(40, Math.max(18, Math.floor((width * height) / 42000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.65 + Math.random() * 1.45,
        vy: -(0.12 + Math.random() * 0.28),
        vx: (Math.random() - 0.5) * 0.14,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: 0.006 + Math.random() * 0.012,
        baseAlpha: 0.12 + Math.random() * 0.28,
        warm: Math.random() > 0.45
      }));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createParticles();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.phase += p.phaseSpeed;
        p.x += p.vx + Math.sin(p.phase) * 0.08;
        p.y += p.vy;

        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const alpha = p.baseAlpha * (0.65 + 0.35 * Math.sin(p.phase * 1.3));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.warm
          ? `rgba(235, 217, 168, ${alpha.toFixed(3)})`
          : `rgba(184, 146, 74, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    resize();
    draw();

    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && !rafId) {
        draw();
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Lenis Smooth Scrolling + Navigation Hide/Show
     ------------------------------------------------------------------------ */
  function initNavigationAndScroll() {
    let lastScrollY = window.scrollY || 0;

    const updateHeaderVisibility = (currentY) => {
      if (!header) return;
      if (currentY <= 64) {
        header.classList.remove("is-hidden");
      } else if (currentY > lastScrollY + 4) {
        header.classList.add("is-hidden");
      } else if (currentY < lastScrollY - 4) {
        header.classList.remove("is-hidden");
      }
      lastScrollY = currentY;
    };

    if (!prefersReducedMotion && typeof window.Lenis === "function") {
      lenis = new window.Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.5
      });

      lenis.on("scroll", (e) => {
        if (window.ScrollTrigger) {
          window.ScrollTrigger.update();
        }
        updateHeaderVisibility(e.scroll);
      });

      if (window.gsap) {
        window.gsap.ticker.add((time) => {
          lenis.raf(time * 1000);
        });
        window.gsap.ticker.lagSmoothing(0);
      } else {
        const raf = (time) => {
          lenis.raf(time);
          window.requestAnimationFrame(raf);
        };
        window.requestAnimationFrame(raf);
      }
    } else {
      window.addEventListener(
        "scroll",
        () => updateHeaderVisibility(window.scrollY || window.pageYOffset),
        { passive: true }
      );
    }

    // Smooth anchor scrolling for buttons & nav links
    const scrollTriggers = document.querySelectorAll("[data-scroll-to]");
    scrollTriggers.forEach((el) => {
      el.addEventListener("click", (event) => {
        const selector = el.getAttribute("data-scroll-to");
        if (!selector) return;
        const target = document.querySelector(selector);
        if (!target) return;

        event.preventDefault();
        if (lenis) {
          lenis.scrollTo(target, { duration: 1.2 });
        } else {
          target.scrollIntoView({
            behavior: prefersReducedMotion ? "auto" : "smooth",
            block: "start"
          });
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Contact Us Options Toggle (Reveal Mail / Insta on Click)
     ------------------------------------------------------------------------ */
  function initContactOptions() {
    const toggleBtn = document.getElementById("contact-toggle-btn");
    const optionsEl = document.getElementById("contact-options");
    if (!toggleBtn || !optionsEl) return;

    const links = optionsEl.querySelectorAll("a");

    const setOpen = (isOpen) => {
      optionsEl.classList.toggle("is-open", isOpen);
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
      optionsEl.setAttribute("aria-hidden", String(!isOpen));
      links.forEach((link) => {
        if (isOpen) {
          link.removeAttribute("tabindex");
        } else {
          link.setAttribute("tabindex", "-1");
        }
      });
    };

    toggleBtn.addEventListener("click", () => {
      const nextOpen = !optionsEl.classList.contains("is-open");
      setOpen(nextOpen);
    });
  }

  /* ------------------------------------------------------------------------
     7. Word-Splitting Helper for Headline Reveals
     ------------------------------------------------------------------------ */
  function splitHeadlineWords(el) {
    const text = el.textContent.trim().replace(/\s+/g, " ");
    const words = text.split(" ");
    el.innerHTML = words
      .map(
        (word) =>
          `<span class="word-mask"><span class="word-inner">${word}</span></span>`
      )
      .join(" ");
    return el.querySelectorAll(".word-inner");
  }

  /* ------------------------------------------------------------------------
     8. GSAP Preloader + ScrollTrigger Animations
     ------------------------------------------------------------------------ */
  function initAnimations() {
    if (prefersReducedMotion || !window.gsap || !window.ScrollTrigger) {
      window.clearTimeout(safetyTimer);
      releaseLoadingState();
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // Preloader + Hero Entrance Timeline (~1.5s preloader)
    const preloaderLogo = document.querySelector(".preloader__logo-wrap");
    const preloaderSweep = document.querySelector(".preloader__sweep");
    const heroLines = document.querySelectorAll(".hero-reveal-line");
    const heroFades = document.querySelectorAll(".hero-fade");
    const heroLogoStage = document.querySelector(".hero__logo-stage");

    gsap.set(heroLines, { y: 40, opacity: 0 });
    gsap.set(heroFades, { y: 30, opacity: 0 });
    gsap.set(heroLogoStage, { y: 24, opacity: 0, scale: 0.96 });

    const introTl = gsap.timeline({
      onComplete: () => {
        window.clearTimeout(safetyTimer);
        releaseLoadingState();
        ScrollTrigger.refresh();
      }
    });

    if (preloader && preloaderLogo && preloaderSweep) {
      introTl
        .to(preloaderLogo, {
          opacity: 1,
          duration: 0.6,
          ease: "power3.out"
        })
        .to(
          preloaderSweep,
          {
            x: "160%",
            duration: 0.75,
            ease: "power2.inOut"
          },
          "-=0.2"
        )
        .to(
          preloader,
          {
            opacity: 0,
            duration: 0.75,
            ease: "power2.inOut",
            onStart: () => {
              body.classList.remove("is-loading");
              preloader.style.pointerEvents = "none";
            },
            onComplete: () => {
              preloader.style.display = "none";
            }
          },
          "+=0.2"
        );
    } else {
      window.clearTimeout(safetyTimer);
      releaseLoadingState();
    }

    introTl
      .to(
        heroLogoStage,
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.9,
          ease: "power3.out"
        },
        "-=0.25"
      )
      .to(
        heroLines,
        {
          y: 0,
          opacity: 1,
          duration: 0.95,
          stagger: 0.14,
          ease: "power3.out"
        },
        "-=0.55"
      )
      .to(
        heroFades,
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.12,
          ease: "power3.out"
        },
        "-=0.55"
      );

    // Word-by-word Headline Reveals
    document.querySelectorAll(".js-word-reveal").forEach((headline) => {
      const words = splitHeadlineWords(headline);
      gsap.from(words, {
        y: 36,
        opacity: 0,
        duration: 0.9,
        stagger: 0.055,
        ease: "power3.out",
        scrollTrigger: {
          trigger: headline,
          start: "top 85%",
          once: true
        }
      });
    });

    // Standard Subtle Fade-Up Elements
    document.querySelectorAll(".js-fade-up").forEach((el) => {
      gsap.from(el, {
        y: 34,
        opacity: 0,
        duration: 0.95,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el,
          start: "top 86%",
          once: true
        }
      });
    });

    // Staggered Card / List Groups (0.12s stagger)
    document
      .querySelectorAll(".pillars-grid, .trust-points, .process-steps")
      .forEach((group) => {
        const items = group.querySelectorAll(".js-card-stagger");
        if (!items.length) return;
        gsap.from(items, {
          y: 36,
          opacity: 0,
          duration: 0.95,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: group,
            start: "top 84%",
            once: true
          }
        });
      });

    // Section 3: The Promise (Scale & Fade Gold Headline)
    const promiseHeadline = document.querySelector(".js-promise-headline");
    if (promiseHeadline) {
      gsap.from(promiseHeadline, {
        scale: 0.9,
        y: 36,
        opacity: 0,
        duration: 1.1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: promiseHeadline,
          start: "top 84%",
          once: true
        }
      });
    }

    // Section 4: Sample Reel 01 — Feastables (Pinned Phone Scale 85% -> 100% + Slide-In Copy)
    const feastablesSection = document.getElementById("sample-feastables");
    const phoneFrame = document.querySelector(".js-phone-frame");
    const slideLeftLines = document.querySelectorAll(".js-slide-left-line");

    if (feastablesSection && phoneFrame) {
      gsap.from(slideLeftLines, {
        x: -44,
        opacity: 0,
        duration: 0.95,
        stagger: 0.12,
        ease: "power3.out",
        scrollTrigger: {
          trigger: feastablesSection,
          start: "top 72%",
          once: true
        }
      });

      const mm = gsap.matchMedia();

      mm.add("(min-width: 900px)", () => {
        const feastablesVideo = document.getElementById("video-feastables");
        gsap.fromTo(
          phoneFrame,
          { scale: 0.85 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: feastablesSection,
              start: "top top",
              end: "+=85%",
              pin: true,
              scrub: 0.75,
              anticipatePin: 1,
              onEnter: () => feastablesVideo && feastablesVideo.play().catch(() => {}),
              onEnterBack: () => feastablesVideo && feastablesVideo.play().catch(() => {})
            }
          }
        );
      });

      mm.add("(max-width: 899px)", () => {
        gsap.fromTo(
          phoneFrame,
          { scale: 0.85 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: phoneFrame,
              start: "top 82%",
              end: "center 45%",
              scrub: 0.65
            }
          }
        );
      });
    }

    // Section 5: Sample Reel 02 — The Man Company (Pinned Expanding Widescreen Frame)
    const tmcSection = document.getElementById("sample-the-man-company");
    const cinemaFrame = document.querySelector(".js-cinema-frame");

    if (tmcSection && cinemaFrame) {
      const mmCinema = gsap.matchMedia();

      mmCinema.add("(min-width: 900px)", () => {
        const tmcVideo = document.getElementById("video-tmc");
        gsap.fromTo(
          cinemaFrame,
          {
            scale: 0.82,
            borderRadius: "20px"
          },
          {
            scale: 1,
            borderRadius: "2px",
            ease: "none",
            scrollTrigger: {
              trigger: tmcSection,
              start: "top top",
              end: "+=90%",
              pin: true,
              scrub: 0.8,
              anticipatePin: 1,
              onEnter: () => tmcVideo && tmcVideo.play().catch(() => {}),
              onEnterBack: () => tmcVideo && tmcVideo.play().catch(() => {})
            }
          }
        );
      });

      mmCinema.add("(max-width: 899px)", () => {
        gsap.fromTo(
          cinemaFrame,
          {
            scale: 0.86,
            borderRadius: "16px"
          },
          {
            scale: 1,
            borderRadius: "2px",
            ease: "none",
            scrollTrigger: {
              trigger: cinemaFrame,
              start: "top 85%",
              end: "center 42%",
              scrub: 0.7
            }
          }
        );
      });
    }

    // Section 6: How It Works (Gold Line Drawing on Scroll)
    const processLine = document.querySelector(".js-process-line");
    const processTrack = document.querySelector(".process-track");

    if (processLine && processTrack) {
      const mmProcess = gsap.matchMedia();

      mmProcess.add("(min-width: 768px)", () => {
        gsap.fromTo(
          processLine,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: processTrack,
              start: "top 80%",
              end: "top 40%",
              scrub: 0.65
            }
          }
        );
      });

      mmProcess.add("(max-width: 767px)", () => {
        gsap.fromTo(
          processLine,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: processTrack,
              start: "top 80%",
              end: "bottom 60%",
              scrub: 0.65
            }
          }
        );
      });
    }
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initHeroVideo();
    initViewportVideos();
    initSoundToggles();
    initGoldDust();
    initNavigationAndScroll();
    initContactOptions();
    initAnimations();
  });
})();
