(function () {
  const RTG = window.RTG;
  const particles = [];

  function spawnDustPuff(x, y) {
    for (let i = 0; i < 12; i += 1) {
      const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      const speed = 0.04 + Math.random() * 0.1;
      particles.push({
        type: "dustPuff",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.02,
        radius: 3 + Math.random() * 5,
        age: 0,
        life: 400,
        color: `rgba(${200 + Math.floor(Math.random() * 40)}, ${200 + Math.floor(Math.random() * 40)}, ${200 + Math.floor(Math.random() * 40)}, 1)`,
      });
    }
  }

  function spawnConfetti(x, y, colors, count) {
    const palette = colors && colors.length ? colors : ["#FFD700", "#FF4A4A", "#4AFF91", "#4A9EFF"];
    const total = count || 40;
    for (let i = 0; i < total; i += 1) {
      particles.push({
        type: "confetti",
        x,
        y,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.2 - Math.random() * 0.22,
        width: 6 + Math.random() * 4,
        height: 3 + Math.random() * 3,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.4,
        gravity: 0.0006 + Math.random() * 0.0008,
        age: 0,
        life: 1500,
        color: palette[i % palette.length],
      });
    }
  }

  function spawnSparkBurst(x, y, color) {
    for (let i = 0; i < 16; i += 1) {
      const angle = (Math.PI * 2 * i) / 16;
      particles.push({
        type: "sparkBurst",
        x,
        y,
        vx: Math.cos(angle) * (0.16 + Math.random() * 0.08),
        vy: Math.sin(angle) * (0.16 + Math.random() * 0.08),
        age: 0,
        life: 300,
        color: color || "#FFD700",
      });
    }
  }

  function spawnStatChangeFloat(text, x, y, color) {
    particles.push({
      type: "statChangeFloat",
      text,
      x,
      y,
      age: 0,
      life: RTG.CONFIG.statFloatDuration,
      color: color || RTG.COLORS.text,
    });
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const particle = particles[i];
      particle.age += dt;
      if (particle.type === "dustPuff") {
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vx *= 0.98;
        particle.vy *= 0.98;
      } else if (particle.type === "confetti") {
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vy += particle.gravity * dt;
        particle.rotation += particle.spin;
      } else if (particle.type === "sparkBurst") {
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vx *= 0.96;
        particle.vy *= 0.96;
      }

      if (particle.age >= particle.life) {
        particles.splice(i, 1);
      }
    }
  }

  function drawStar(ctx, x, y, radius, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + i * (Math.PI / 5);
      const r = i % 2 === 0 ? radius : radius * 0.45;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function draw(ctx) {
    particles.forEach((particle) => {
      const progress = particle.age / particle.life;
      const alpha = 1 - progress;
      ctx.save();
      ctx.globalAlpha = alpha;

      if (particle.type === "dustPuff") {
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius * (1 - progress * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (particle.type === "confetti") {
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rotation);
        ctx.fillStyle = particle.color;
        ctx.fillRect(-particle.width / 2, -particle.height / 2, particle.width, particle.height);
      } else if (particle.type === "sparkBurst") {
        drawStar(ctx, particle.x, particle.y, 5 * alpha + 1, particle.color, alpha);
      } else if (particle.type === "statChangeFloat") {
        ctx.fillStyle = particle.color;
        ctx.font = `bold 18px ${RTG.CONFIG.fontFamily}`;
        ctx.textAlign = "center";
        ctx.fillText(particle.text, particle.x, particle.y - progress * 60);
      }

      ctx.restore();
    });
  }

  RTG.particles = {
    update,
    draw,
    spawnDustPuff,
    spawnConfetti,
    spawnSparkBurst,
    spawnStatChangeFloat,
    list: particles,
  };
})();
