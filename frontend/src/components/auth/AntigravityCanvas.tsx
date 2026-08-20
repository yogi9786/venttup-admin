import React, { useEffect, useRef } from 'react';

interface DashParticle {
  originX: number;
  originY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  width: number;
  angle: number;
  targetAngle: number;
  baseAngle: number;
  color: string;
  alpha: number;
}

export const AntigravityCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // 2 inches on standard 96dpi display = ~192px diameter -> ~96px to 105px radius
    const SPOTLIGHT_RADIUS = 105;

    const mouse = {
      x: -1000,
      y: -1000,
      targetX: -1000,
      targetY: -1000,
      prevX: -1000,
      prevY: -1000,
      vx: 0,
      vy: 0,
      radius: SPOTLIGHT_RADIUS,
      isHovering: false,
      hoverAlpha: 0,
    };

    let particles: DashParticle[] = [];

    // Pure Blue Palette (Electric Blue -> Royal Blue -> Sky Blue -> Deep Blue) - 100% Blue
    const bluePalette = [
      '#1D4ED8', // Royal Blue
      '#2563EB', // Electric Blue
      '#3B82F6', // Primary Blue
      '#60A5FA', // Light Blue
      '#0284C7', // Sky Cyan Blue
      '#0369A1', // Deep Blue
    ];

    const getParticleColor = (normX: number, normY: number) => {
      const idx = Math.floor((normX * 0.5 + normY * 0.5) * bluePalette.length) % bluePalette.length;
      return bluePalette[idx];
    };

    const initParticles = () => {
      particles = [];
      const spacing = 22; // High density grid for smooth spotlight reveal
      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / spacing) + 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const posX = c * spacing;
          const posY = r * spacing;

          const normX = posX / width;
          const normY = posY / height;
          const baseAngle = (Math.random() * 0.3 - 0.15) + Math.atan2(posY - height * 0.5, posX - width * 0.5) * 0.12;

          particles.push({
            originX: posX,
            originY: posY,
            x: posX,
            y: posY,
            vx: 0,
            vy: 0,
            length: Math.random() * 3 + 6,
            width: Math.random() * 0.4 + 1.6, // Fine sharp vector stroke
            angle: baseAngle,
            targetAngle: baseAngle,
            baseAngle,
            color: getParticleColor(normX, normY),
            alpha: 0.9,
          });
        }
      }
    };

    initParticles();

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      initParticles();
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.prevX = mouse.targetX;
      mouse.prevY = mouse.targetY;
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
      mouse.vx = (mouse.targetX - mouse.prevX) * 0.5;
      mouse.vy = (mouse.targetY - mouse.prevY) * 0.5;
      mouse.isHovering = true;
    };

    const handleMouseLeave = () => {
      mouse.isHovering = false;
    };

    const handleMouseDown = (e: MouseEvent) => {
      // Outward kinetic expansion inside the 2-inch radius
      particles.forEach((p) => {
        const dx = p.x - e.clientX;
        const dy = p.y - e.clientY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < SPOTLIGHT_RADIUS && dist > 0) {
          const force = (1 - dist / SPOTLIGHT_RADIUS) * 16;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
          p.targetAngle = Math.atan2(dy, dx);
        }
      });
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('mousedown', handleMouseDown);

    const springK = 0.09;
    const damping = 0.82;

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // Clean, blank minimalist background
      ctx.fillStyle = '#FAFCFF';
      ctx.fillRect(0, 0, width, height);

      // Smooth cursor interpolation
      mouse.x += (mouse.targetX - mouse.x) * 0.25;
      mouse.y += (mouse.targetY - mouse.y) * 0.25;

      // Smooth fade-in / fade-out of hover spotlight
      const targetAlpha = mouse.isHovering ? 1.0 : 0.0;
      mouse.hoverAlpha += (targetAlpha - mouse.hoverAlpha) * 0.12;

      // Draw subtle pure blue ambient glow strictly around cursor
      if (mouse.hoverAlpha > 0.01 && mouse.x > 0 && mouse.y > 0) {
        const glowGrad = ctx.createRadialGradient(
          mouse.x, mouse.y, 0,
          mouse.x, mouse.y, SPOTLIGHT_RADIUS
        );
        glowGrad.addColorStop(0, `rgba(37, 99, 235, ${0.14 * mouse.hoverAlpha})`);
        glowGrad.addColorStop(0.5, `rgba(59, 130, 246, ${0.06 * mouse.hoverAlpha})`);
        glowGrad.addColorStop(1, 'rgba(250, 252, 255, 0)');

        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, SPOTLIGHT_RADIUS, 0, Math.PI * 2);
        ctx.fill();

        // NO round boundary stroke or radius outline ring - seamless falloff!
      }

      // Update & render ONLY particles within the ~2-inch cursor spotlight
      if (mouse.hoverAlpha > 0.01) {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];

          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          // If outside the ~2-inch spotlight radius, skip rendering (remain blank!)
          if (dist >= SPOTLIGHT_RADIUS) {
            // Gently settle position in case it was displaced
            if (Math.abs(p.vx) > 0.01 || Math.abs(p.vy) > 0.01 || Math.abs(p.x - p.originX) > 0.1) {
              const springForceX = (p.originX - p.x) * springK;
              const springForceY = (p.originY - p.y) * springK;
              p.vx = (p.vx + springForceX) * damping;
              p.vy = (p.vy + springForceY) * damping;
              p.x += p.vx;
              p.y += p.vy;
              p.angle += (p.baseAngle - p.angle) * 0.1;
            }
            continue;
          }

          // Inside 2-inch spotlight: calculate smooth radial expansion and visibility
          const proximity = 1 - dist / SPOTLIGHT_RADIUS;
          const visibility = Math.pow(proximity, 1.2) * mouse.hoverAlpha;

          // Outward kinetic expansion within the 2-inch cursor zone
          const repulsionForce = Math.pow(proximity, 1.6) * 5.5;
          const angleFromMouse = Math.atan2(dy, dx);

          p.vx += Math.cos(angleFromMouse) * repulsionForce + mouse.vx * 0.12 * proximity;
          p.vy += Math.sin(angleFromMouse) * repulsionForce + mouse.vy * 0.12 * proximity;
          p.targetAngle = angleFromMouse + Math.PI / 2;

          const springForceX = (p.originX - p.x) * springK;
          const springForceY = (p.originY - p.y) * springK;
          p.vx = (p.vx + springForceX) * damping;
          p.vy = (p.vy + springForceY) * damping;
          p.x += p.vx;
          p.y += p.vy;
          p.angle += (p.targetAngle - p.angle) * 0.14;

          // Render Particle Dash strictly within the spotlight
          const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
          const currentLength = p.length + Math.min(speed * 1.5, 6);

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);

          ctx.beginPath();
          ctx.moveTo(0, -currentLength * 0.5);
          ctx.lineTo(0, currentLength * 0.5);

          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.width;
          ctx.lineCap = 'butt'; // Sharp, clean vector dashes without round edge radius
          ctx.globalAlpha = visibility * p.alpha;
          ctx.stroke();

          ctx.restore();
        }
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-auto z-0"
    />
  );
};
