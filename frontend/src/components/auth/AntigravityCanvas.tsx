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

    const mouse = {
      x: -1000,
      y: -1000,
      prevX: -1000,
      prevY: -1000,
      vx: 0,
      vy: 0,
      radius: 190,
      isHovering: false,
    };

    let particles: DashParticle[] = [];

    // Interpolate vibrant Antigravity palette (Blue -> Purple -> Magenta -> Pink -> Orange)
    const getParticleColor = (normX: number, normY: number) => {
      // 2D diagonal factor from bottom-left (blue) to top-right (pink/orange)
      const factor = (normX * 0.65 + (1 - normY) * 0.35);

      if (factor < 0.25) {
        // Deep Blue to Electric Blue
        return '#3B82F6';
      } else if (factor < 0.45) {
        // Indigo to Violet
        return '#6366F1';
      } else if (factor < 0.65) {
        // Purple to Magenta
        return '#A855F7';
      } else if (factor < 0.82) {
        // Hot Pink to Crimson / Rose
        return '#EC4899';
      } else {
        // Vibrant Orange / Coral
        return '#F97316';
      }
    };

    const initParticles = () => {
      particles = [];
      const spacing = Math.max(26, Math.min(34, Math.floor(Math.sqrt((width * height) / 1400))));
      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / spacing) + 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          // Add subtle organic jitter so it feels natural, not rigid
          const jitterX = (Math.random() - 0.5) * (spacing * 0.45);
          const jitterY = (Math.random() - 0.5) * (spacing * 0.45);

          const posX = c * spacing + jitterX;
          const posY = r * spacing + jitterY;

          const normX = posX / width;
          const normY = posY / height;

          // Base resting angle (subtle swirling / natural tilt ~ -35 to 45 deg)
          const baseAngle = (Math.random() * 0.4 - 0.2) + Math.atan2(posY - height * 0.5, posX - width * 0.5) * 0.2;

          particles.push({
            originX: posX,
            originY: posY,
            x: posX,
            y: posY,
            vx: 0,
            vy: 0,
            length: Math.random() * 3 + 5.5, // 5.5px to 8.5px dash length
            width: Math.random() * 0.6 + 2.0,  // 2.0px to 2.6px stroke width
            angle: baseAngle,
            targetAngle: baseAngle,
            baseAngle,
            color: getParticleColor(normX, normY),
            alpha: Math.random() * 0.25 + 0.65, // 0.65 to 0.9 opacity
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
      mouse.prevX = mouse.x;
      mouse.prevY = mouse.y;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.vx = (mouse.x - mouse.prevX) * 0.6;
      mouse.vy = (mouse.y - mouse.prevY) * 0.6;
      mouse.isHovering = true;
    };

    const handleMouseLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
      mouse.isHovering = false;
    };

    const handleMouseDown = (e: MouseEvent) => {
      // Outward impulse shockwave on click
      particles.forEach((p) => {
        const dx = p.x - e.clientX;
        const dy = p.y - e.clientY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 260 && dist > 0) {
          const force = (1 - dist / 260) * 22;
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

    // Spring physics configuration
    const springK = 0.085; // Hooke's spring constant
    const damping = 0.82;  // Velocity friction / decay

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // Soft ambient background tint
      ctx.fillStyle = '#FAFCFF';
      ctx.fillRect(0, 0, width, height);

      // Update & render all dash particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Vector from cursor to particle
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < mouse.radius && dist > 0) {
          // Normalized proximity (1 at cursor center, 0 at outer boundary)
          const proximity = 1 - dist / mouse.radius;
          const repulsionForce = Math.pow(proximity, 1.8) * 6.5;

          const angleFromMouse = Math.atan2(dy, dx);

          // Displace outward along radius + mouse velocity wake
          p.vx += Math.cos(angleFromMouse) * repulsionForce + mouse.vx * 0.15 * proximity;
          p.vy += Math.sin(angleFromMouse) * repulsionForce + mouse.vy * 0.15 * proximity;

          // Rotate dash to align with cursor displacement field
          p.targetAngle = angleFromMouse + Math.PI / 2;
        } else {
          // Smoothly return target angle to resting angle
          p.targetAngle = p.baseAngle;
        }

        // Hooke's law spring force pulling back to anchor origin
        const springForceX = (p.originX - p.x) * springK;
        const springForceY = (p.originY - p.y) * springK;

        p.vx = (p.vx + springForceX) * damping;
        p.vy = (p.vy + springForceY) * damping;

        p.x += p.vx;
        p.y += p.vy;

        // Smooth angular interpolation
        p.angle += (p.targetAngle - p.angle) * 0.12;

        // Calculate dynamic velocity stretch
        const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        const currentLength = p.length + Math.min(speed * 1.4, 8);

        // Render Capsule Dash
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        ctx.beginPath();
        ctx.moveTo(0, -currentLength * 0.5);
        ctx.lineTo(0, currentLength * 0.5);

        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.width;
        ctx.lineCap = 'round';
        ctx.globalAlpha = p.alpha;
        ctx.stroke();

        ctx.restore();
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
