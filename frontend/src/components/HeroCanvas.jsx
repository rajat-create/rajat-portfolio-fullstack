import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const INITIAL_WORD = 'RAJAT';
const FINAL_WORD = 'PORTFOLIO';
const PORTRAIT_URL = '/images/profile.png';
const GLYPHS = ['0', '1', '{', '}', '/', '*', ';', '<', '>'];
const MOBILE_BREAKPOINT = 768;

export default function HeroCanvas({ profile, stats, onAnimationComplete }) {
  const heroRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const titleRef = useRef(null);
  const dotRef = useRef(null);
  const subrowRef = useRef(null);
  const statsRef = useRef(null);
  const onCompleteRef = useRef(onAnimationComplete);

  useEffect(() => {
    onCompleteRef.current = onAnimationComplete;
  }, [onAnimationComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const titleEl = titleRef.current;
    const dotEl = dotRef.current;
    const stageEl = stageRef.current;
    const subrowEl = subrowRef.current;
    const statsEl = statsRef.current;
    const navbarEl = document.getElementById('navbar');

    if (!canvas || !titleEl) return;

    const ctx = canvas.getContext('2d');
    const isMobile = () => window.innerWidth < MOBILE_BREAKPOINT;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let animId = null;
    let cancelled = false;
    let particles = [];
    let cachedPortraitImg = null;
    let portraitAssembled = false;

    const createParticles = (count) => {
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        tx: null,
        ty: null,
        alpha: Math.random() * 0.35 + 0.05,
        targetAlpha: 0.2,
        glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
      }));
    };

    const samplePortraitTargets = (img) => {
      const off = document.createElement('canvas');
      const octx = off.getContext('2d');
      const sampleW = 140;
      const aspect =
        img.naturalHeight && img.naturalWidth
          ? img.naturalHeight / img.naturalWidth
          : 1;
      const sampleH = Math.max(80, Math.round(sampleW * aspect));
      off.width = sampleW;
      off.height = sampleH;

      octx.drawImage(img, 0, 0, sampleW, sampleH);
      const { data } = octx.getImageData(0, 0, sampleW, sampleH);

      let hasTransparency = false;
      for (let i = 3; i < data.length; i += 16) {
        if (data[i] < 240) {
          hasTransparency = true;
          break;
        }
      }

      const targets = [];
      const scale = Math.min(canvas.width, canvas.height) * 0.0052;
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2 - 20;

      for (let y = 0; y < sampleH; y += 2) {
        const v = y / sampleH;
        for (let x = 0; x < sampleW; x += 2) {
          const u = x / sampleW;
          const idx = (y * sampleW + x) * 4;
          const alpha = data[idx + 3];
          const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
          const jitterX = (Math.random() - 0.5) * 1.6;
          const jitterY = (Math.random() - 0.5) * 1.6;

          if (hasTransparency) {
            if (alpha > 128 && brightness > 28) {
              targets.push({
                x: centerX + (x - sampleW / 2) * scale + jitterX,
                y: centerY + (y - sampleH / 2) * scale + jitterY,
                b: Math.min(1, brightness / 215),
              });
            }
            continue;
          }

          // Smart dark-background & bust-mask filtering for opaque photos
          if (u < 0.14 || u > 0.88 || v < 0.12 || v > 0.84) continue;
          const dx = (u - 0.52) / 0.36;
          const dy = (v - 0.48) / 0.37;
          const ellipseDist = dx * dx + dy * dy;
          if (ellipseDist > 1.0) continue;

          const boosted = Math.max(0, (brightness - 22) * 1.55);
          if (boosted > 18) {
            const edgeFade = Math.max(0.25, 1 - ellipseDist * 0.65);
            targets.push({
              x: centerX + (x - sampleW / 2) * scale + jitterX,
              y: centerY + (y - sampleH * 0.48) * scale + jitterY,
              b: Math.min(0.95, (boosted / 205) * edgeFade),
            });
          }
        }
      }

      // Fisher-Yates shuffle to prevent column moire
      for (let i = targets.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [targets[i], targets[j]] = [targets[j], targets[i]];
      }

      return targets;
    };

    const applyPortraitTargets = (img) => {
      if (isMobile()) return;
      const targets = samplePortraitTargets(img);
      if (!targets.length) return;

      const maxPortraitParticles = Math.floor(particles.length * 0.78);
      const stride =
        targets.length > maxPortraitParticles
          ? targets.length / maxPortraitParticles
          : 1;

      let assigned = 0;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const targetIdx = Math.floor(i * stride);
        if (assigned < maxPortraitParticles && targetIdx < targets.length) {
          p.tx = targets[targetIdx].x;
          p.ty = targets[targetIdx].y;
          p.targetAlpha = targets[targetIdx].b;
          assigned++;
        } else {
          p.tx = null;
          p.ty = null;
        }
      }
    };

    const assemblePortrait = () => {
      portraitAssembled = true;
      if (isMobile()) return;
      if (cachedPortraitImg) {
        applyPortraitTargets(cachedPortraitImg);
        return;
      }

      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.src = PORTRAIT_URL;
      img.onload = () => {
        if (cancelled) return;
        cachedPortraitImg = img;
        applyPortraitTargets(img);
      };
    };

    const resizeCanvas = () => {
      const heroRect = canvas.parentElement?.getBoundingClientRect();
      canvas.width = heroRect ? Math.round(heroRect.width) : window.innerWidth;
      canvas.height = heroRect ? Math.round(heroRect.height) : window.innerHeight;

      const desiredCount = isMobile() ? 700 : 1900;
      if (particles.length !== desiredCount) {
        createParticles(desiredCount);
      }

      if (portraitAssembled) {
        if (isMobile()) {
          for (const p of particles) {
            p.tx = null;
            p.ty = null;
          }
        } else if (cachedPortraitImg) {
          applyPortraitTargets(cachedPortraitImg);
        }
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // 60 FPS Render Loop
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = "600 9px 'JetBrains Mono', monospace";

      for (const p of particles) {
        if (p.tx !== null) {
          p.x += (p.tx - p.x) * 0.05;
          p.y += (p.ty - p.y) * 0.05;
          p.alpha += (p.targetAlpha - p.alpha) * 0.05;
        } else {
          p.x = (p.x + p.vx + canvas.width) % canvas.width;
          p.y = (p.y + p.vy + canvas.height) % canvas.height;
        }
        ctx.fillStyle = `rgba(220, 225, 235, ${p.alpha})`;
        ctx.fillText(p.glyph, p.x, p.y);
      }
      animId = requestAnimationFrame(render);
    };
    render();

    // GSAP Choreographed Timeline
    const gsapCtx = gsap.context(() => {
      if (prefersReducedMotion) {
        titleEl.textContent = FINAL_WORD;
        if (dotEl) dotEl.style.display = 'none';
        gsap.set([navbarEl, subrowEl, statsEl].filter(Boolean), { opacity: 1 });
        assemblePortrait();
        onCompleteRef.current?.();
        return;
      }

      titleEl.innerHTML = INITIAL_WORD.split('')
        .map((ch) => `<span>${ch}</span>`)
        .join('');
      const letterSpans = titleEl.querySelectorAll('span');

      const tl = gsap.timeline({
        delay: 0.25,
        onComplete: () => onCompleteRef.current?.(),
      });

      if (dotEl && letterSpans.length) {
        const firstX =
          letterSpans[0].offsetLeft +
          letterSpans[0].offsetWidth / 2 -
          titleEl.offsetWidth / 2;
        gsap.set(dotEl, {
          xPercent: -50,
          x: firstX,
          y: -110,
          opacity: 0,
          scale: 1,
          display: 'block',
        });

        tl.to(dotEl, { y: 0, opacity: 1, duration: 0.42, ease: 'bounce.out' });

        letterSpans.forEach((span) => {
          const targetX =
            span.offsetLeft + span.offsetWidth / 2 - titleEl.offsetWidth / 2;
          tl.to(dotEl, {
            x: targetX,
            y: -38,
            duration: 0.16,
            ease: 'power2.out',
          }).to(dotEl, {
            y: 0,
            duration: 0.14,
            ease: 'bounce.out',
            onStart: () => {
              gsap.to(span, { opacity: 1, y: 0, duration: 0.2 });
            },
          });
        });

        tl.to(dotEl, { scale: 0, opacity: 0, duration: 0.25 });
      } else {
        gsap.set(letterSpans, { opacity: 1, y: 0 });
      }

      // Scramble / Morph "RAJAT" -> "PORTFOLIO"
      tl.to(
        {},
        {
          duration: 0.95,
          onUpdate: function () {
            const progress = this.progress();
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
            const targetLen = Math.round(
              INITIAL_WORD.length +
                (FINAL_WORD.length - INITIAL_WORD.length) * progress
            );
            let output = '';
            for (let i = 0; i < targetLen; i++) {
              if (i < Math.floor(progress * FINAL_WORD.length)) {
                output += FINAL_WORD[i];
              } else {
                output += chars[Math.floor(Math.random() * chars.length)];
              }
            }
            titleEl.textContent = output;
          },
          onComplete: () => {
            titleEl.textContent = FINAL_WORD;
          },
        },
        '+=0.15'
      );

      // Shift stage down slightly & fade in Navbar, Subrow, Stats Strip, and Portrait
      const shiftY = isMobile() ? 16 : 32;
      tl.to(stageEl, { y: shiftY, duration: 0.8, ease: 'power3.out' })
        .to(
          [navbarEl, subrowEl, statsEl].filter(Boolean),
          { opacity: 1, duration: 0.7 },
          '<0.1'
        )
        .add(() => assemblePortrait(), '-=0.3');
    }, heroRef);

    return () => {
      cancelled = true;
      window.removeEventListener('resize', resizeCanvas);
      if (animId !== null) cancelAnimationFrame(animId);
      gsapCtx.revert();
    };
  }, []);

  return (
    <section ref={heroRef} className="hero" aria-label="Introduction">
      <canvas ref={canvasRef} id="particle-canvas" aria-hidden="true" />

      <div className="hero-stage" id="hero-stage" ref={stageRef}>
        <div className="title-wrapper">
          <div ref={dotRef} className="bouncing-dot" id="dot" aria-hidden="true" />
          <h1
            ref={titleRef}
            className="metallic-title"
            id="hero-title"
            aria-label="Rajat Portfolio"
          >
            {INITIAL_WORD}
          </h1>
        </div>

        <div ref={subrowRef} className="hero-subrow" id="hero-subrow">
          <p className="role-text" id="hero-role">
            {profile?.headline ? (
              profile.headline
            ) : (
              <>
                Full-Stack <span>Web Developer</span>
              </>
            )}
          </p>
          <div className="hero-subrow-links">
            <a href="#projects" className="contact-link">
              Projects
            </a>
            <a href="#contact" className="contact-link">
              Contact
            </a>
          </div>
        </div>
      </div>

      <div className="container hero-stats-wrap">
        <div ref={statsRef} className="stats-strip hero-stats-strip" id="stats-strip">
          <div className="stat-item">
            <span className="stat-value">{stats?.projects ?? 0}</span>
            <span className="stat-label">Projects Shipped</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">{stats?.skills ?? 0}</span>
            <span className="stat-label">Core Technologies</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">{stats?.resume_downloads ?? 0}</span>
            <span className="stat-label">Resume Downloads</span>
          </div>
        </div>
      </div>
    </section>
  );
}
