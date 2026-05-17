/* ==================================================
   🌌 ASTRA CORE INTERACTIVE NEURAL NET CANVAS
   ================================================== */

(function () {
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);
  
  const particles = [];
  const maxParticles = window.innerWidth < 768 ? 45 : 90; // scale down on mobile for high-performance
  const connectionDistance = 110;
  
  const mouse = {
    x: null,
    y: null,
    radius: 150
  };

  // Track window resizing
  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  // Track cursor movement
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  window.addEventListener('mouseleave', () => {
    mouse.x = null;
    mouse.y = null;
  });

  // Particle Blueprint
  class Particle {
    constructor() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.r = Math.random() * 1.5 + 1; // particle radius
      this.vx = Math.random() * 0.4 - 0.2; // horizontal velocity
      this.vy = Math.random() * 0.4 - 0.2; // vertical velocity
      this.baseOpacity = Math.random() * 0.5 + 0.2;
      this.opacity = this.baseOpacity;
    }

    update() {
      // Boundaries check
      if (this.x < 0 || this.x > width) this.vx = -this.vx;
      if (this.y < 0 || this.y > height) this.vy = -this.vy;

      // Update positions
      this.x += this.vx;
      this.y += this.vy;

      // Mouse gravity interaction (subtle repulsion/push)
      if (mouse.x !== null && mouse.y !== null) {
        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < mouse.radius) {
          const force = (mouse.radius - dist) / mouse.radius;
          // Apply pushing force away from mouse
          this.x += (dx / dist) * force * 0.6;
          this.y += (dy / dist) * force * 0.6;
          this.opacity = Math.min(1.0, this.baseOpacity + force * 0.4);
        } else {
          this.opacity = this.baseOpacity;
        }
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 217, 255, ${this.opacity})`;
      ctx.shadowBlur = this.r * 2;
      ctx.shadowColor = '#00D9FF';
      ctx.fill();
      ctx.shadowBlur = 0; // reset shadow
    }
  }

  // Initialise particles
  for (let i = 0; i < maxParticles; i++) {
    particles.push(new Particle());
  }

  // Orchestrate connecting filaments (constellations)
  function connect() {
    for (let i = 0; i < particles.length; i++) {
      const p1 = particles[i];
      
      // Connection link to cursor (Gold theme)
      if (mouse.x !== null && mouse.y !== null) {
        const dx = p1.x - mouse.x;
        const dy = p1.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < mouse.radius) {
          const alpha = (mouse.radius - dist) / mouse.radius * 0.25;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = `rgba(255, 215, 0, ${alpha})`; // Gold connection line
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }

      // Connection links between node pairs (Quantum Blue theme)
      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < connectionDistance) {
          const alpha = (connectionDistance - dist) / connectionDistance * 0.15;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(0, 217, 255, ${alpha})`; // Blue connection line
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
  }

  // Recursive Animation Cycle
  function animate() {
    ctx.clearRect(0, 0, width, height);
    
    // Draw grid overlays directly on the canvas for ambient structure
    drawGrid();

    particles.forEach((p) => {
      p.update();
      p.draw();
    });

    connect();
    requestAnimationFrame(animate);
  }

  // Draw futuristic background grid coordinates
  function drawGrid() {
    ctx.strokeStyle = 'rgba(0, 217, 255, 0.015)';
    ctx.lineWidth = 1;
    const step = 80;

    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  // Fire engine
  animate();
})();
