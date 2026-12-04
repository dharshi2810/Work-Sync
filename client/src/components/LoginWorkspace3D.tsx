import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  hue: string;
}

interface FloatingPoly {
  nx: number;
  ny: number;
  radius: number;
  sides: number;
  angle: number;
  speed: number;
  phase: number;
  stroke: string;
  fill: string;
}

/**
 * Full-page ambient backdrop canvas spanning the unified login gradient.
 * Renders subtle glowing purple/magenta particles and gently rotating geometric facets
 * while respecting prefers-reduced-motion and cleaning up cleanly on unmount.
 */
export function LoginBackdropCanvas({
  containerRef,
}: {
  containerRef: React.RefObject<HTMLElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (motionQuery?.matches) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let frameId = 0;
    let disposed = false;

    const resizeCanvas = () => {
      canvas.width = container.clientWidth || window.innerWidth;
      canvas.height = container.clientHeight || window.innerHeight;
    };

    resizeCanvas();

    const particles: Particle[] = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2.2 + 0.9,
      vx: (Math.random() - 0.5) * 0.26,
      vy: (Math.random() - 0.5) * 0.26,
      alpha: Math.random() * 0.42 + 0.16,
      hue: i % 3 === 0 ? '192, 45, 131' : '129, 72, 232',
    }));

    const shapes: FloatingPoly[] = [
      {
        nx: 0.1,
        ny: 0.22,
        radius: 26,
        sides: 6,
        angle: 0.3,
        speed: 0.004,
        phase: 0,
        stroke: 'rgba(129, 72, 232, 0.32)',
        fill: 'rgba(129, 72, 232, 0.08)',
      },
      {
        nx: 0.46,
        ny: 0.16,
        radius: 22,
        sides: 4,
        angle: 0.8,
        speed: -0.005,
        phase: 1.4,
        stroke: 'rgba(192, 45, 131, 0.28)',
        fill: 'rgba(192, 45, 131, 0.07)',
      },
      {
        nx: 0.12,
        ny: 0.78,
        radius: 20,
        sides: 5,
        angle: 1.1,
        speed: 0.0045,
        phase: 2.7,
        stroke: 'rgba(84, 37, 168, 0.28)',
        fill: 'rgba(129, 72, 232, 0.07)',
      },
      {
        nx: 0.9,
        ny: 0.82,
        radius: 24,
        sides: 6,
        angle: 0.5,
        speed: -0.004,
        phase: 3.9,
        stroke: 'rgba(192, 45, 131, 0.25)',
        fill: 'rgba(192, 45, 131, 0.06)',
      },
    ];

    let tick = 0;

    const renderFrame = () => {
      if (disposed) return;
      tick += 0.016;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Subtle floating geometric facets
      for (const s of shapes) {
        s.angle += s.speed;
        const cx = s.nx * canvas.width;
        const cy = s.ny * canvas.height + Math.sin(tick + s.phase) * 10;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(s.angle);
        ctx.beginPath();
        for (let idx = 0; idx < s.sides; idx++) {
          const theta = (idx / s.sides) * Math.PI * 2;
          const px = Math.cos(theta) * s.radius;
          const py = Math.sin(theta) * s.radius;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = s.fill;
        ctx.fill();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = s.stroke;
        ctx.stroke();
        ctx.restore();
      }

      // Soft ambient purple & magenta particles
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.hue}, ${p.alpha})`;
        ctx.fill();
      }

      frameId = window.requestAnimationFrame(renderFrame);
    };

    window.addEventListener('resize', resizeCanvas);
    frameId = window.requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [containerRef]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none opacity-80 z-0"
      aria-hidden="true"
    />
  );
}

/**
 * Interactive 3D animated workspace showcase rendered on the left side of the unified backdrop.
 * Preserves mouse-responsive 3D parallax, isometric laptop + keyboard deck, floating cards,
 * animated SVG progress rings, and reduced-motion accessibility.
 */
export function LoginWorkspace3D() {
  const stageRef = useRef<HTMLElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const scene = sceneRef.current;
    if (!stage || !scene) return;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (motionQuery?.matches) {
      scene.style.transform = '';
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frameId = 0;
    let disposed = false;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = stage.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetY = nx * 7;
      targetX = -ny * 5;
    };

    const handleMouseLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    const animateParallax = () => {
      if (disposed) return;
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      scene.style.transform = `rotateX(${currentX.toFixed(2)}deg) rotateY(${currentY.toFixed(2)}deg)`;
      frameId = window.requestAnimationFrame(animateParallax);
    };

    stage.addEventListener('mousemove', handleMouseMove);
    stage.addEventListener('mouseleave', handleMouseLeave);
    frameId = window.requestAnimationFrame(animateParallax);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      stage.removeEventListener('mousemove', handleMouseMove);
      stage.removeEventListener('mouseleave', handleMouseLeave);
      scene.style.transform = '';
    };
  }, []);

  return (
    <section
      ref={stageRef}
      id="workspace-stage"
      aria-label="WorkSync 3D Workspace Preview"
      className="relative z-10 flex flex-col justify-between p-gutter-lg sm:p-gutter-xl lg:p-10"
    >
      {/* Top-Left Brand Lockup */}
      <header className="relative z-20 flex items-center gap-gutter-md">
        <div className="w-11 h-11 rounded-md bg-gradient-to-br from-deep-violet via-electric-purple to-magenta flex items-center justify-center shadow-lg shadow-deep-violet/30 border border-light-on-primary/20">
          <svg className="w-6 h-6 text-light-on-primary" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <path
              d="M5 9L10.5 23L16 12L21.5 23L27 9"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="flex flex-col">
          <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface leading-tight">
            WorkSync
          </span>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Project Management
          </span>
        </div>
      </header>

      {/* Center: Interactive 3D Workspace Scene */}
      <div className="relative z-20 my-gutter-md lg:my-auto py-gutter-sm lg:py-gutter-md stage-perspective flex items-center justify-center">
        <div
          ref={sceneRef}
          id="scene-3d"
          className="scene-3d relative w-full max-w-[540px] h-[240px] sm:h-[330px] lg:h-[380px] flex items-center justify-center"
        >
          {/* Subtle Dotted Orbital Arcs */}
          <svg
            className="hidden sm:block absolute inset-0 w-full h-full pointer-events-none z-0 opacity-50 dark:opacity-35"
            viewBox="0 0 560 420"
            fill="none"
            aria-hidden="true"
          >
            <ellipse
              cx="280"
              cy="210"
              rx="235"
              ry="135"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="5 7"
              className="text-electric-purple dark:text-dark-primary"
            />
            <circle
              cx="280"
              cy="210"
              r="175"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="3 6"
              className="text-magenta/60 dark:text-dark-tertiary/60"
            />
          </svg>

          {/* Centerpiece True 3D Isometric Laptop + Keyboard Deck */}
          <div className="animate-pop-1 relative z-10 flex flex-col items-center justify-center scale-[0.76] sm:scale-90 lg:scale-95">
            <div
              className="absolute -bottom-8 w-[320px] sm:w-[390px] h-8 rounded-full bg-deep-violet/25 dark:bg-black/60 blur-xl pointer-events-none"
              aria-hidden="true"
            />

            <div className="laptop-3d-wrap flex flex-col items-center">
              {/* 3D Laptop Display Lid */}
              <div className="laptop-3d-lid relative w-[290px] sm:w-[344px] rounded-t-lg p-2 bg-dark-surface dark:bg-dark-surface-container-high border-2 border-light-outline-variant/60 dark:border-dark-outline-variant">
                <div className="w-1.5 h-1.5 rounded-full bg-electric-purple/70 mx-auto mb-1" />

                <div className="w-full h-[176px] sm:h-[196px] rounded-sm bg-light-surface dark:bg-dark-surface-container-low p-gutter-sm flex flex-col gap-gutter-xs overflow-hidden border border-light-outline-variant/30 dark:border-dark-outline-variant/30">
                  <div className="flex items-center justify-between border-b border-light-outline-variant/40 dark:border-dark-outline-variant/30 pb-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-magenta" />
                      <span className="w-2 h-2 rounded-full bg-electric-purple" />
                      <span className="w-2 h-2 rounded-full bg-success" />
                      <span className="font-label text-[10px] leading-none font-semibold text-light-on-surface dark:text-dark-on-surface ml-1">
                        WorkSync &middot; project management
                      </span>
                    </div>
                    <span className="font-mono text-[10px] leading-none text-deep-violet dark:text-dark-primary bg-lavender dark:bg-dark-primary-container px-1.5 py-1 rounded-sm tabular-nums">
                      86% On Track
                    </span>
                  </div>

                  <div className="grid grid-cols-12 gap-gutter-xs flex-1 min-h-0">
                    {/* Mini Sidebar */}
                    <div className="col-span-3 bg-light-surface-container-low dark:bg-dark-surface-container rounded-sm p-1.5 flex flex-col gap-1.5">
                      <div className="h-2 w-full rounded-full bg-gradient-to-r from-deep-violet to-magenta" />
                      <div className="h-1.5 w-4/5 rounded-full bg-light-outline-variant dark:bg-dark-outline-variant" />
                      <div className="h-1.5 w-3/4 rounded-full bg-light-outline-variant/70 dark:bg-dark-outline-variant/70" />
                      <div className="h-1.5 w-4/5 rounded-full bg-light-outline-variant/50 dark:bg-dark-outline-variant/50" />
                      <div className="mt-auto flex items-center gap-1">
                        <span className="w-4 h-4 rounded-full bg-deep-violet text-[7px] text-light-on-primary flex items-center justify-center font-label">
                          DH
                        </span>
                        <span className="w-4 h-4 rounded-full bg-dark-surface-container-high text-[7px] text-light-on-primary flex items-center justify-center font-label">
                          WS
                        </span>
                      </div>
                    </div>

                    {/* Mini Metrics & Velocity Chart */}
                    <div className="col-span-9 flex flex-col gap-1.5">
                      <div className="grid grid-cols-3 gap-1.5">
                        <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded-sm p-1.5">
                          <div className="text-[9px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Active
                          </div>
                          <div className="font-mono text-[12px] font-medium text-deep-violet dark:text-dark-primary tabular-nums">
                            18
                          </div>
                        </div>
                        <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded-sm p-1.5">
                          <div className="text-[9px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Done
                          </div>
                          <div className="font-mono text-[12px] font-medium text-light-on-surface dark:text-dark-on-surface tabular-nums">
                            42
                          </div>
                        </div>
                        <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded-sm p-1.5">
                          <div className="text-[9px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Velocity
                          </div>
                          <div className="font-mono text-[12px] font-medium text-deep-violet dark:text-dark-tertiary tabular-nums">
                            +24%
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 bg-light-surface-container-low dark:bg-dark-surface-container rounded-sm p-2 flex items-end justify-between gap-1.5">
                        <div className="w-full bg-lavender dark:bg-dark-primary-container rounded-t-sm h-[42%]" />
                        <div className="w-full bg-electric-purple/60 rounded-t-sm h-[65%]" />
                        <div className="w-full bg-electric-purple/80 rounded-t-sm h-[54%]" />
                        <div className="w-full bg-gradient-to-t from-deep-violet to-electric-purple rounded-t-sm h-[86%]" />
                        <div className="w-full bg-gradient-to-t from-deep-violet to-magenta rounded-t-sm h-[96%]" />
                        <div className="w-full bg-electric-purple/75 rounded-t-sm h-[72%]" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3D Angled Keyboard & Trackpad Deck */}
              <div className="laptop-3d-deck w-[312px] sm:w-[370px] h-16 sm:h-20 rounded-b-lg bg-gradient-to-b from-light-surface-container-high to-light-outline-variant dark:from-dark-surface-container-high dark:to-dark-surface border-t border-light-on-primary/70 dark:border-dark-outline-variant px-gutter-md py-2 flex flex-col items-center justify-between">
                <div className="w-full h-7 sm:h-9 rounded-sm bg-dark-surface/80 dark:bg-dark-surface/90 p-1 grid grid-rows-3 gap-0.5">
                  <div className="grid grid-cols-12 gap-0.5">
                    {Array.from({ length: 12 }).map((_, idx) => (
                      <span key={idx} className="bg-light-outline-variant/40" />
                    ))}
                  </div>
                  <div className="grid grid-cols-12 gap-0.5">
                    <span className="col-span-2 bg-light-outline-variant/40" />
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <span key={idx} className="bg-light-outline-variant/40" />
                    ))}
                    <span className="col-span-2 bg-light-outline-variant/40" />
                  </div>
                  <div className="grid grid-cols-12 gap-0.5">
                    <span className="col-span-3 bg-light-outline-variant/40" />
                    <span className="col-span-6 bg-light-outline-variant/50" />
                    <span className="col-span-3 bg-light-outline-variant/40" />
                  </div>
                </div>
                <div className="w-24 sm:w-28 h-4 sm:h-5 rounded-sm bg-light-surface-container/60 dark:bg-dark-surface-container/70 border border-light-outline-variant/40 dark:border-dark-outline-variant/40" />
              </div>
            </div>
          </div>

          {/* Floating Circular Checkmark Medallion */}
          <div className="animate-pop-2 card-3d-extrude hidden sm:flex absolute top-0 left-1/3 w-11 h-11 rounded-full bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant items-center justify-center z-30">
            <span
              className="material-symbols-outlined text-[22px] text-success"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              check_circle
            </span>
          </div>

          {/* Floating 3D Project Card: Top-Left */}
          <div className="animate-pop-3 card-3d-extrude hidden sm:flex absolute -top-3 left-0 lg:-left-3 items-center gap-gutter-sm p-gutter-sm px-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 z-30">
            <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
              <svg className="w-11 h-11 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-lavender dark:text-dark-primary-container"
                />
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="url(#ws-grad-ring-1)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  className="ring-84"
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                />
                <defs>
                  <linearGradient id="ws-grad-ring-1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#5425A8" />
                    <stop offset="100%" stopColor="#C02D83" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="absolute font-mono text-[11px] text-light-on-surface dark:text-dark-on-surface tabular-nums">
                84%
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-label text-label-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                Design System v3
              </span>
              <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                14 / 17 tasks done
              </span>
            </div>
          </div>

          {/* Floating 3D Calendar Card: Top-Right */}
          <div className="animate-pop-4 card-3d-extrude hidden sm:flex flex-col gap-gutter-xs absolute -top-4 right-0 lg:-right-3 p-gutter-sm px-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 z-30">
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-label text-label-sm text-deep-violet dark:text-dark-primary font-semibold">
                Dec 2026
              </span>
              <span className="material-symbols-outlined text-[16px] text-magenta" aria-hidden="true">
                calendar_month
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1 font-mono text-[11px] tabular-nums text-center">
              <span className="px-1.5 py-1 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                02
              </span>
              <span className="px-1.5 py-1 rounded-sm bg-deep-violet text-light-on-primary font-semibold">
                03
              </span>
              <span className="px-1.5 py-1 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                04
              </span>
              <span className="px-1.5 py-1 rounded-sm bg-lavender dark:bg-dark-primary-container text-deep-violet dark:text-dark-on-primary-container">
                05
              </span>
              <span className="px-1.5 py-1 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                06
              </span>
            </div>
            <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Release Milestone
            </span>
          </div>

          {/* Floating 3D Task Card: Bottom-Left */}
          <div className="animate-pop-5 card-3d-extrude hidden sm:flex flex-col gap-gutter-xs absolute bottom-2 left-0 lg:-left-2 p-gutter-sm rounded-lg bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 min-w-[185px] z-30">
            <div className="flex items-center gap-gutter-xs px-gutter-xs py-1 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-high">
              <span
                className="material-symbols-outlined text-[16px] text-success"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                check_circle
              </span>
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                API Auth Sync
              </span>
            </div>
            <div className="flex items-center gap-gutter-xs px-gutter-xs py-1 rounded-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-electric-purple shrink-0" />
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sprint Capacity
              </span>
              <span className="ml-auto font-mono text-[11px] text-deep-violet dark:text-dark-primary font-semibold tabular-nums">
                92%
              </span>
            </div>
          </div>

          {/* Floating 3D Capacity Ring Card: Bottom-Right */}
          <div className="animate-pop-3 card-3d-extrude hidden sm:flex items-center gap-gutter-sm absolute bottom-3 right-0 lg:-right-2 p-gutter-sm px-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 z-30">
            <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
              <svg className="w-10 h-10 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="text-lavender dark:text-dark-primary-container"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="url(#ws-grad-ring-2)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  className="ring-92"
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                />
                <defs>
                  <linearGradient id="ws-grad-ring-2" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#8148E8" />
                    <stop offset="100%" stopColor="#C02D83" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="absolute font-mono text-[10px] text-light-on-surface dark:text-dark-on-surface tabular-nums">
                92%
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface font-semibold">
                Team Aligned
              </span>
              <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                12 members active
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-Left Editorial Copy */}
      <div className="relative z-20 max-w-lg flex flex-col gap-gutter-xs">
        <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
          Manage Projects. Track Tasks. Grow Together.
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
          Keep sprints, deadlines, and team capacity aligned in one unified workspace.
        </p>
      </div>
    </section>
  );
}
