/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';

export default function ThreeDTruckCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      // Normalize to -1 to +1 range
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      setMouse((prev) => ({
        ...prev,
        targetX: Math.max(-1, Math.min(1, x)),
        targetY: Math.max(-1, Math.min(1, y)),
      }));
    };

    const container = canvasRef.current?.parentElement;
    if (container) {
      container.addEventListener('mousemove', handleMouseMove);
      container.addEventListener('mouseenter', () => setIsHovered(true));
      container.addEventListener('mouseleave', () => {
        setIsHovered(false);
        setMouse((prev) => ({ ...prev, targetX: 0.15, targetY: -0.1 })); // Standard isometric resting state
      });
    }

    return () => {
      if (container) {
        container.removeEventListener('mousemove', handleMouseMove);
      }
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let rx = 0.2; // Rotations in radians
    let ry = -0.3;
    let speedFactor = 0.05; // Spring ease speed

    // Initial mouse target resting position
    let currentMouseX = 0.15;
    let currentMouseY = -0.1;

    const resizeCanvas = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      canvas.width = (rect?.width || 500) * window.devicePixelRatio;
      canvas.height = (rect?.height || 360) * window.devicePixelRatio;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Frame rendering function
    const render = () => {
      // Ease mouse to target for smooth spring effect
      currentMouseX += (mouse.targetX - currentMouseX) * speedFactor;
      currentMouseY += (mouse.targetY - currentMouseY) * speedFactor;

      // Map mouse controls to fine-tuned YAW and TILT rotations
      rx = currentMouseY * 0.45; // Tilt pitch
      ry = currentMouseX * 0.7 - 0.4; // Steering yaw

      const w = canvas.width / window.devicePixelRatio;
      const h = canvas.height / window.devicePixelRatio;

      ctx.clearRect(0, 0, w, h);

      // Save standard state
      ctx.save();
      ctx.translate(w / 2, h / 2 + 15); // Center and drop slightly for base shadow casting

      // 1. Draw glowing digital grid highway underneath
      ctx.lineWidth = 1.2;
      const gridZ = 8;
      for (let i = -gridZ; i <= gridZ; i++) {
        // Lateral lines
        ctx.strokeStyle = `rgba(255, 193, 7, ${0.15 - Math.abs(i) * 0.015})`;
        ctx.beginPath();
        const startX1 = i * 40 - 200;
        const startY1 = 80 - i * 5;
        const endX1 = i * 70 - 300;
        const endY1 = 140 + i * 10;
        ctx.moveTo(startX1, startY1);
        ctx.lineTo(endX1, endY1);
        ctx.stroke();

        // Longitudinal highway stripes
        ctx.strokeStyle = `rgba(255, 193, 7, ${0.08 - Math.abs(i) * 0.01})`;
        ctx.beginPath();
        ctx.moveTo(-350, 70 + i * 12);
        ctx.lineTo(350, 70 + i * 12);
        ctx.stroke();
      }

      // Dynamic headlight projection glow on road surface
      const gradientLight = ctx.createLinearGradient(0, -10, -180 + ry * 240, 120 + rx * 50);
      gradientLight.addColorStop(0, 'rgba(255, 193, 7, 0.55)');
      gradientLight.addColorStop(0.3, 'rgba(255, 193, 7, 0.12)');
      gradientLight.addColorStop(1, 'rgba(255, 193, 7, 0)');

      ctx.fillStyle = gradientLight;
      ctx.beginPath();
      ctx.moveTo(-15 * Math.sin(ry) - 30, 20);
      ctx.lineTo(-120 + ry * 190, 80 + rx * 20);
      ctx.lineTo(-190 + ry * 240, 120 + rx * 50);
      ctx.lineTo(0, 30);
      ctx.closePath();
      ctx.fill();

      // 2. Base platform drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.filter = 'blur(12px)';
      ctx.beginPath();
      ctx.ellipse(0, 38, 170, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.filter = 'none';

      // Isometric drawing projection helper function
      const project3D = (x: number, y: number, z: number) => {
        // Apply YAW/pitch matrix manual rotations
        // Yaw (Y axis rotation)
        const cosY = Math.cos(ry);
        const sinY = Math.sin(ry);
        let x1 = x * cosY - z * sinY;
        let z1 = x * sinY + z * cosY;

        // Pitch (X axis rotation)
        const cosX = Math.cos(rx);
        const sinX = Math.sin(rx);
        let y2 = y * cosX - z1 * sinX;
        let z2 = y * sinX + z1 * cosX;

        // Return simplified orthographic coordinates with slight perspective scaling
        const scale = 1 + z2 * 0.0006;
        return {
          x: x1 * scale,
          y: y2 * scale,
          z: z2,
        };
      };

      // Helper to draw 3D Cubes/Boxes
      const drawBox3D = (
        centerX: number,
        centerY: number,
        centerZ: number,
        dx: number,
        dy: number,
        dz: number,
        colors: { top: string; front: string; side: string }
      ) => {
        const xMin = centerX - dx / 2;
        const xMax = centerX + dx / 2;
        const yMin = centerY - dy / 2;
        const yMax = centerY + dy / 2;
        const zMin = centerZ - dz / 2;
        const zMax = centerZ + dz / 2;

        const p1 = project3D(xMin, yMin, zMin); // Front Top Left
        const p2 = project3D(xMax, yMin, zMin); // Front Top Right
        const p3 = project3D(xMax, yMax, zMin); // Front Bottom Right
        const p4 = project3D(xMin, yMax, zMin); // Front Bottom Left
        const p5 = project3D(xMin, yMin, zMax); // Back Top Left
        const p6 = project3D(xMax, yMin, zMax); // Back Top Right
        const p7 = project3D(xMax, yMax, zMax); // Back Bottom Right
        const p8 = project3D(xMin, yMax, zMax); // Back Bottom Left

        // Top Face (P1, P2, P6, P5)
        ctx.fillStyle = colors.top;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p6.x, p6.y);
        ctx.lineTo(p5.x, p5.y);
        ctx.closePath();
        ctx.fill();

        // Front Face (P1, P2, P3, P4)
        ctx.fillStyle = colors.front;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.lineTo(p4.x, p4.y);
        ctx.closePath();
        ctx.fill();

        // Side Face (P2, P6, P7, P3) - Right side
        ctx.fillStyle = colors.side;
        ctx.beginPath();
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(p6.x, p6.y);
        ctx.lineTo(p7.x, p7.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
        ctx.fill();
        
        // Return front surface vector for text alignment (TRUXO branding on container)
        return { p1, p2, p3, p4 };
      };

      // ---- RENDER TRUCK SECTIONS ----

      // 3. Back wheels suspension framework
      drawBox3D(0, 26, 0, 160, 4, 20, {
        top: '#1E1E1E',
        front: '#121212',
        side: '#121212',
      });

      // 4. Wheels (Dynamic circles with rotation angles offsets)
      ctx.fillStyle = '#1A1A1A';
      ctx.strokeStyle = '#2D2D2D';
      ctx.lineWidth = 1.5;
      const wheelsX = [-65, -35, 15, 45, 80];
      wheelsX.forEach((wheelX) => {
        const wheelPos = project3D(wheelX, 29, 12);
        ctx.beginPath();
        ctx.arc(wheelPos.x, wheelPos.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Wheel inner hub (Premium Alloy accent)
        ctx.fillStyle = '#FFC107';
        ctx.beginPath();
        ctx.arc(wheelPos.x, wheelPos.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1A1A1A';
      });

      // Back wheels far side
      wheelsX.forEach((wheelX) => {
        const wheelPos = project3D(wheelX, 29, -12);
        ctx.beginPath();
        ctx.arc(wheelPos.x, wheelPos.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // 5. The Huge Cargo Container (The Return-trip Freighter)
      // Custom palette representing enterprise look (Premium Black & Grey with Yellow detailing)
      const containerColors = {
        top: '#242424', // Subtle metallic light reflection
        front: '#161616', // Strong premium matte profile
        side: '#1C1C1C',
      };
      
      const { p1, p2, p3, p4 } = drawBox3D(-15, -15, 0, 180, 52, 34, containerColors);

      // Draw horizontal reinforcing ribs on trailer cargo side for high-fidelity realism
      ctx.strokeStyle = 'rgba(255, 193, 7, 0.08)';
      ctx.lineWidth = 2.2;
      for (let l = -18; l <= 12; l += 6) {
        const lineStart = project3D(-95, l, 17.1);
        const lineEnd = project3D(65, l, 17.1);
        ctx.beginPath();
        ctx.moveTo(lineStart.x, lineStart.y);
        ctx.lineTo(lineEnd.x, lineEnd.y);
        ctx.stroke();
      }

      // Yellow highlights on trailer borders
      ctx.strokeStyle = '#FFC107';
      ctx.lineWidth = 2.5;
      const borderTopLeft = project3D(-105, -41, 17.1);
      const borderTopRight = project3D(75, -41, 17.1);
      const borderBottomRight = project3D(75, 11, 17.1);
      const borderBottomLeft = project3D(-105, 11, 17.1);
      ctx.beginPath();
      ctx.moveTo(borderTopLeft.x, borderTopLeft.y);
      ctx.lineTo(borderTopRight.x, borderTopRight.y);
      ctx.lineTo(borderBottomRight.x, borderBottomRight.y);
      ctx.lineTo(borderBottomLeft.x, borderBottomLeft.y);
      ctx.closePath();
      ctx.stroke();

      // Brand Logo Text overlay on side of cargo
      const brandCenter = project3D(-15, -18, 17.4);
      ctx.save();
      ctx.translate(brandCenter.x, brandCenter.y);
      // Align skew/matrix according to rotational view
      const skewX = Math.tan(ry * 0.95);
      const skewY = Math.tan(rx * 0.2);
      ctx.transform(1, skewY, skewX, 1, 0, 0);

      ctx.fillStyle = '#FFC107';
      ctx.font = 'bold 22px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#FFC107';
      ctx.shadowBlur = 8;
      ctx.fillText('TRUXO', 0, 0);

      // Slogan under text
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 6.5px "JetBrains Mono", monospace';
      ctx.fillText('FILL EVERY EMPTY MILE', 0, 8);
      ctx.restore();

      // 6. Cabin Connecting Hitch (Silver bar)
      drawBox3D(82, 18, 0, 20, 5, 8, {
        top: '#E0E0E0',
        front: '#9E9E9E',
        side: '#757575',
      });

      // 7. Dynamic Cabin Crew Head (Yellow active body)
      const cabinColors = {
        top: '#FFC107', // Golden Yellow
        front: '#E6A800',
        side: '#FFD54F',
      };
      drawBox3D(115, -4, 0, 48, 42, 32, cabinColors);

      // Sleek Dark Windshield Glass
      const windShieldColors = {
        top: '#0A0A0A',
        front: '#0D0D0D',
        side: '#141414',
      };
      drawBox3D(124, -14, 0, 26, 14, 28, windShieldColors);

      // Red active taillights
      const tailLeft = project3D(-106, 6, -12);
      const tailRight = project3D(-106, 6, 12);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.shadowColor = '#EF4444';
      ctx.shadowBlur = isHovered ? 12 : 5;
      ctx.beginPath();
      ctx.arc(tailLeft.x, tailLeft.y, 3, 0, Math.PI * 2);
      ctx.arc(tailRight.x, tailRight.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Fuel Tank (Sleek side cylinder)
      drawBox3D(96, 21, 16, 16, 8, 8, {
        top: '#A1A1A1',
        front: '#707070',
        side: '#4E4E4E',
      });

      // Front headlights
      const hlLeft = project3D(139, 12, -12);
      const hlRight = project3D(139, 12, 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = '#FFC107';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(hlLeft.x, hlLeft.y, 3.5, 0, Math.PI * 2);
      ctx.arc(hlRight.x, hlRight.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Restore states
      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [mouse, isHovered]);

  return (
    <div className="relative w-full h-[320px] md:h-[400px] flex items-center justify-center overflow-visible select-none">
      {/* Absolute floating technical HUD decorations (SaaS vibe, clean, low-jargon styling) */}
      <div className="absolute top-4 left-6 border-l border-amber-500 pl-3">
        <p className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">Interactive Prototype</p>
        <p className="text-sm font-semibold text-white tracking-wide">3D VEHICLE SIMULATOR</p>
      </div>

      <div className="absolute bottom-4 right-6 text-right border-r border-amber-500 pr-3">
        <p className="text-[9px] font-mono text-amber-500 uppercase tracking-widest animate-pulse">● Connect Active</p>
        <p className="text-xs font-semibold text-zinc-300">Move mouse to steer truck</p>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-grab active:cursor-grabbing max-w-[650px]"
        style={{ touchAction: 'none' }}
      />
    </div>
  );
}
