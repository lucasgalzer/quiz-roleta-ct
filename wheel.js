'use strict';
(function(){
  const { THEMES } = window.CTQuiz.data;
  const ui = window.CTQuiz.ui;

  const wheel = {
    canvas: null,
    ctx: null,
    spinning: false,
    angle: 0,
    onComplete: null,
    init(){
      this.canvas = document.getElementById('wheel-canvas');
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      this.resize();
      this.draw(0);
      window.addEventListener('resize', () => this.resize());
    },
    resize(){
      if (!this.canvas) return;
      const size = Math.min(430, Math.max(320, window.innerWidth - 48));
      this.canvas.width = size;
      this.canvas.height = size;
      this.draw(this.angle);
    },
    draw(angle){
      if (!this.ctx || !this.canvas) return;
      this.angle = angle;
      const ctx = this.ctx;
      const { width, height } = this.canvas;
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(cx, cy) - 10;
      const arc = (Math.PI * 2) / THEMES.length;

      ctx.clearRect(0, 0, width, height);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(20,34,48,.20)';
      ctx.shadowBlur = 28;
      ctx.fill();
      ctx.restore();

      THEMES.forEach((theme, index) => {
        const start = angle + index * arc;
        const end = start + arc;
        const gradient = ctx.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, theme.color);
        gradient.addColorStop(1, shade(theme.color, -18));

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, start, end);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,.9)';
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, start, end);
        ctx.closePath();
        ctx.clip();
        const gloss = ctx.createLinearGradient(0, 0, 0, height);
        gloss.addColorStop(0, 'rgba(255,255,255,.28)');
        gloss.addColorStop(.4, 'rgba(255,255,255,.05)');
        gloss.addColorStop(1, 'rgba(0,0,0,.08)');
        ctx.fillStyle = gloss;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();

        const middle = start + arc / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(middle);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.font = '900 28px system-ui, sans-serif';
        ctx.shadowColor = 'rgba(0,0,0,.18)';
        ctx.shadowBlur = 8;
        ctx.fillText(theme.icon, radius * 0.67, -8);
        ctx.font = '700 13px system-ui, sans-serif';
        wrapText(ctx, theme.label, radius * 0.67, 20, 100, 15);
        ctx.restore();
      });

      ctx.beginPath();
      ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
      ctx.lineWidth = 8;
      const rim = ctx.createLinearGradient(0, 0, width, height);
      rim.addColorStop(0, '#ffffff');
      rim.addColorStop(1, '#d8e2ee');
      ctx.strokeStyle = rim;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      const centerGradient = ctx.createRadialGradient(cx - 8, cy - 10, 2, cx, cy, 42);
      centerGradient.addColorStop(0, '#ffffff');
      centerGradient.addColorStop(1, '#d9e4ef');
      ctx.fillStyle = centerGradient;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(255,255,255,.95)';
      ctx.stroke();
      ctx.fillStyle = '#243445';
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CT', cx, cy + 5);
    },
    spin(themeIndex, onComplete){
      if (this.spinning) return;
      this.spinning = true;
      this.onComplete = onComplete;
      const arc = (Math.PI * 2) / THEMES.length;
      const target = -Math.PI / 2 - (themeIndex * arc + arc / 2);
      const extraTurns = (6 + Math.floor(Math.random() * 3)) * Math.PI * 2;
      const finalAngle = target + extraTurns;
      const duration = 3900;
      const startAngle = this.angle;
      const startTime = performance.now();

      const frame = now => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 4);
        this.angle = startAngle + (finalAngle - startAngle) * eased;
        this.draw(this.angle);
        if (progress < 1) {
          requestAnimationFrame(frame);
        } else {
          this.angle = finalAngle;
          this.draw(this.angle);
          this.spinning = false;
          if (typeof this.onComplete === 'function') this.onComplete(THEMES[themeIndex]);
        }
      };
      requestAnimationFrame(frame);
    }
  };

  function shade(hex, percent){
    const value = parseInt(hex.slice(1), 16);
    const amount = Math.round(2.55 * percent);
    const red = Math.max(0, Math.min(255, (value >> 16) + amount));
    const green = Math.max(0, Math.min(255, ((value >> 8) & 255) + amount));
    const blue = Math.max(0, Math.min(255, (value & 255) + amount));
    return `#${(1 << 24 | red << 16 | green << 8 | blue).toString(16).slice(1)}`;
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight){
    const words = text.split(' ');
    let line = '';
    let offsetY = y;
    words.forEach((word, index) => {
      const testLine = `${line}${word} `;
      if (ctx.measureText(testLine).width > maxWidth && index > 0) {
        ctx.fillText(line.trim(), x, offsetY);
        line = `${word} `;
        offsetY += lineHeight;
      } else {
        line = testLine;
      }
    });
    ctx.fillText(line.trim(), x, offsetY);
  }

  window.CTQuiz = window.CTQuiz || {};
  window.CTQuiz.wheel = wheel;
})();
