// Trang "Tài liệu" phong cách thủy mặc:
// vết mực loang mở đầu -> nét bút vẽ núi và cây từ trái qua phải -> mây trôi, chim bay, sóng nước, lá rơi
(function (App) {
  const PAGE = "documents";
  const TAU = Math.PI * 2;
  const PAINT_TIME = 7; // giây để vẽ xong bức tranh

  let canvas;
  let ctx;
  let splash;
  let raf = 0;
  let splashRaf = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let paper;
  let paint;
  let pen;
  let mist;
  let ops = [];
  let next = 0;
  let start = 0;
  let leaves = [];
  let seed = 7;

  // Ngẫu nhiên có hạt giống để tranh không đổi dáng khi vẽ lại
  const rnd = (a = 0, b = 1) => {
    seed = (seed * 16807) % 2147483647;
    return a + (seed / 2147483647) * (b - a);
  };
  const ink = (a) => `rgba(22,24,28,${a})`;

  function buffer() {
    const c = document.createElement("canvas");
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    return [c, g];
  }

  function blob(g, x, y, r, alpha, stretch = 1) {
    g.fillStyle = ink(alpha);
    g.beginPath();
    g.ellipse(x, y, r * stretch, r, rnd(-0.25, 0.25), 0, TAU);
    g.fill();
  }

  function makePaper() {
    const [c, g] = buffer();
    const wash = g.createLinearGradient(0, 0, 0, height);
    wash.addColorStop(0, "#e9e2d0");
    wash.addColorStop(0.6, "#f1ebdc");
    wash.addColorStop(1, "#ded6c2");
    g.fillStyle = wash;
    g.fillRect(0, 0, width, height);
    // Thớ giấy xuyến chỉ
    for (let i = 0; i < (width * height) / 260; i += 1) {
      g.strokeStyle = `rgba(120,100,70,${rnd(0.03, 0.11)})`;
      g.lineWidth = rnd(0.4, 1);
      const x = rnd(0, width);
      const y = rnd(0, height);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + rnd(-7, 7), y + rnd(-2, 2));
      g.stroke();
    }
    return c;
  }

  // Đường sống núi: cộng các đỉnh nhọn mềm và nhiễu nhỏ
  function ridge(base, peaks) {
    const jitter = Array.from({ length: 80 }, () => rnd(-1, 1));
    const noise = (x) => {
      const p = x / 17;
      const i = Math.floor(p);
      const f = p - i;
      return jitter[Math.abs(i) % 80] * (1 - f) + jitter[Math.abs(i + 1) % 80] * f;
    };
    // Màn hẹp: nới chân núi để đỉnh không bị nhọn
    const spread = Math.min(Math.max(900 / width, 1), 2.1);
    return (x) => {
      let h = 0;
      peaks.forEach(([px, ph, pw]) => {
        const d = Math.abs(x / width - px) / (pw * spread);
        h = Math.max(h, ph * Math.exp(-Math.pow(d, 1.35)));
      });
      return base - h * height * (spread > 1.5 ? 0.82 : 1) + noise(x) * 3 + noise(x * 3.7) * 1.6;
    };
  }

  function mountain(line, from, to, tone, depth, floor) {
    const step = 3;
    for (let x = 0; x <= width + step; x += step) {
      const at = from + (x / width) * (to - from);
      // Mảng mực loang: đậm ở sống núi, nhạt dần xuống chân
      ops.push({ at: at + 0.55, run: () => {
        const top = line(x);
        const bottom = Math.min(floor, top + depth * height);
        if (bottom <= top) return;
        const g = pen.createLinearGradient(0, top, 0, bottom);
        g.addColorStop(0, ink(tone * 0.8));
        g.addColorStop(0.35, ink(tone * 0.38));
        g.addColorStop(1, ink(0));
        pen.fillStyle = g;
        pen.fillRect(x, top, step + 0.3, bottom - top);
      } });
      // Nét bút sống núi, độ đậm nhạt thay đổi như đầu bút thật
      ops.push({ at, run: () => {
        const top = line(x);
        const press = 1.3 + Math.abs(Math.sin(x / 47) + Math.sin(x / 19)) * 1.3;
        blob(pen, x, top + press * 0.5, press, tone * 1.25, 1.9);
        if (rnd() < 0.5) blob(pen, x + rnd(-3, 3), top + rnd(3, 13), rnd(0.5, 1.6), tone * 0.8, 2.2);
        // Nét "thuân": vân đá kéo xiên theo sườn núi
        if (rnd() < 0.09) {
          let cx = x;
          let cy = top + rnd(6, 26);
          const lean = line(x + 8) > line(x - 8) ? 1 : -1;
          for (let i = 0; i < rnd(8, 26); i += 1) {
            blob(pen, cx, cy, Math.max(0.3, 1.6 - i * 0.06), tone * 0.55);
            cx += lean * rnd(0.6, 1.7);
            cy += rnd(1.2, 2.6);
          }
        }
      } });
    }
  }

  // Cây tùng: thân cong vẽ từ gốc lên, rồi đến cành và các chùm lá kim
  function pine(x, y, size, at, lean) {
    const points = [];
    for (let i = 0; i <= 30; i += 1) {
      const t = i / 30;
      points.push([x + lean * size * t * t * 0.45 + Math.sin(t * 7) * size * 0.035, y - size * t]);
    }
    points.forEach(([px, py], i) => {
      ops.push({ at: at + (i / 30) * 0.45, run: () => {
        const r = Math.max(0.8, size * 0.035 * (1 - (i / 30) * 0.75));
        blob(pen, px, py, r, 0.82);
        blob(pen, px + rnd(-r, r), py + rnd(-2, 2), r * 0.4, 0.55);
      } });
    });
    [0.42, 0.6, 0.76, 0.9, 1].forEach((t, k) => {
      const [bx, by] = points[Math.round(t * 30)];
      const side = k % 2 ? 1 : -1;
      const reach = size * (0.42 - k * 0.055);
      const ex = bx + side * reach;
      const ey = by - size * 0.03;
      const when = at + 0.4 + k * 0.1;
      ops.push({ at: when, run: () => {
        pen.strokeStyle = ink(0.75);
        pen.lineWidth = Math.max(0.8, size * 0.012);
        pen.beginPath();
        pen.moveTo(bx, by);
        pen.quadraticCurveTo((bx + ex) / 2, by - size * 0.07, ex, ey);
        pen.stroke();
      } });
      ops.push({ at: when + 0.18, run: () => {
        pen.lineWidth = 0.8;
        for (let c = 0; c < 4; c += 1) {
          const cx = bx + (ex - bx) * (0.3 + c * 0.23);
          const cy = ey - size * 0.02 + rnd(-4, 4);
          blob(pen, cx, cy, size * 0.028, 0.16, 2.6);
          for (let n = 0; n < 26; n += 1) {
            const a = -rnd(0.05, Math.PI - 0.05);
            const len = size * rnd(0.04, 0.085);
            pen.strokeStyle = ink(rnd(0.35, 0.75));
            pen.beginPath();
            pen.moveTo(cx, cy);
            pen.lineTo(cx + Math.cos(a) * len * 1.3, cy + Math.sin(a) * len * 0.7);
            pen.stroke();
          }
        }
      } });
    });
  }

  function compose() {
    seed = 7;
    [paint, pen] = buffer();
    pen.lineCap = "round";
    ops = [];
    next = 0;
    paper = makePaper();
    const h = height;

    // Núi xa (nhạt) -> núi giữa -> đồi gần (đậm)
    mountain(ridge(h * 0.68, [[0.1, 0.2, 0.09], [0.34, 0.3, 0.08], [0.56, 0.17, 0.1], [0.8, 0.26, 0.09], [1, 0.19, 0.1]]), 0, 2.6, 0.2, 0.24, h * 0.76);
    mountain(ridge(h * 0.75, [[0.02, 0.24, 0.1], [0.22, 0.14, 0.08], [0.66, 0.36, 0.085], [0.73, 0.27, 0.06], [0.95, 0.13, 0.09]]), 1.1, 4.1, 0.38, 0.27, h * 0.83);
    const left = ridge(h * 0.99, [[0.04, 0.22, 0.13], [0.2, 0.13, 0.08]]);
    const right = ridge(h * 1.01, [[0.93, 0.2, 0.12], [0.78, 0.09, 0.07]]);
    mountain((x) => Math.min(left(x), right(x)), 2.6, 5.6, 0.6, 0.2, h);

    const unit = Math.min(h * 0.2, width * 0.3);
    [[0.045, 1.15, 1], [0.12, 0.75, 1], [0.19, 0.55, -1], [0.8, 0.6, 1], [0.9, 1.2, -1], [0.965, 0.8, -1]].forEach(([fx, s, lean]) => {
      const x = fx * width;
      pine(x, Math.min(left(x), right(x)) + 5, unit * s, 3 + fx * 3, lean);
    });

    // Vệt nước mặt hồ
    for (let i = 0; i < 46; i += 1) {
      const x = rnd(0.22, 0.74) * width;
      const y = rnd(0.84, 0.98) * h;
      const len = rnd(20, 90);
      ops.push({ at: 4.4 + (x / width) * 2, run: () => {
        for (let d = 0; d < len; d += 3) blob(pen, x + d, y, 0.9 * Math.sin((Math.PI * d) / len) + 0.2, 0.22, 2.4);
      } });
    }
    ops.sort((a, b) => a.at - b.at);

    const m = document.createElement("canvas");
    m.width = 512;
    m.height = 128;
    const mg = m.getContext("2d");
    const glow = mg.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, "rgba(244,240,228,.9)");
    glow.addColorStop(1, "rgba(244,240,228,0)");
    mg.setTransform(4, 0, 0, 1, 0, 0);
    mg.fillStyle = glow;
    mg.fillRect(0, 0, 128, 128);
    mist = m;

    leaves = Array.from({ length: width < 700 ? 9 : 18 }, () => ({
      x: rnd(), y: rnd(), size: rnd(3, 6), speed: rnd(0.018, 0.045), phase: rnd(0, TAU)
    }));
  }

  function bird(x, y, s, flap) {
    ctx.strokeStyle = ink(0.7);
    ctx.lineWidth = Math.max(1, s * 0.13);
    ctx.beginPath();
    ctx.moveTo(x - s, y - flap * s * 0.6);
    ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.35, x, y);
    ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.35, x + s, y - flap * s * 0.6);
    ctx.stroke();
  }

  function boat(x, y, s) {
    ctx.fillStyle = ink(0.78);
    ctx.beginPath();
    ctx.moveTo(x - s, y - s * 0.16);
    ctx.quadraticCurveTo(x, y + s * 0.3, x + s, y - s * 0.2);
    ctx.quadraticCurveTo(x, y, x - s, y - s * 0.16);
    ctx.fill();
    // Người đội nón và cần câu
    ctx.beginPath();
    ctx.moveTo(x - s * 0.12, y - s * 0.02);
    ctx.lineTo(x, y - s * 0.36);
    ctx.lineTo(x + s * 0.14, y - s * 0.02);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - s * 0.24, y - s * 0.34);
    ctx.lineTo(x, y - s * 0.55);
    ctx.lineTo(x + s * 0.24, y - s * 0.34);
    ctx.fill();
    ctx.strokeStyle = ink(0.6);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.05, y - s * 0.2);
    ctx.quadraticCurveTo(x + s * 0.8, y - s * 0.7, x + s * 1.35, y + s * 0.15);
    ctx.stroke();
  }

  function frame(now) {
    const t = (now - start) / 1000;
    let budget = 260; // chia nhỏ việc vẽ để máy yếu không giật
    while (next < ops.length && ops[next].at <= t && budget > 0) {
      ops[next].run();
      next += 1;
      budget -= 1;
    }

    ctx.drawImage(paper, 0, 0, width, height);

    // Mặt trời son
    ctx.fillStyle = `rgba(178,58,46,${0.82 * Math.min(Math.max(t - 1, 0) / 2, 1)})`;
    ctx.beginPath();
    ctx.arc(width * 0.2, height * (width < 700 ? 0.44 : 0.27), Math.min(width, height) * 0.045, 0, TAU);
    ctx.fill();

    ctx.drawImage(paint, 0, 0, width, height);

    // Dải mây mù trôi ngang chân núi
    const alive = Math.min(Math.max(t - 3, 0) / 3, 1);
    [[0.64, 11, 0.75], [0.74, -8, 0.85], [0.83, 6, 0.6]].forEach(([y, speed, alpha], i) => {
      const w = width * 0.9;
      const span = width + w;
      const x = ((((t * speed + i * span * 0.37) % span) + span) % span) - w;
      ctx.globalAlpha = alpha * alive;
      ctx.drawImage(mist, x, height * y - height * 0.06, w, height * 0.12);
    });
    ctx.globalAlpha = alive;

    // Đàn chim bay xa
    const flock = ((t * 34) % (width + 260)) - 130;
    [[0, 0, 9], [-28, 14, 7], [-52, -6, 6], [-76, 20, 5]].forEach(([dx, dy, s], i) => {
      bird(flock + dx, height * 0.3 + dy + Math.sin(t * 0.9 + i) * 6, s, Math.sin(t * 5 + i * 1.4));
    });

    // Thuyền câu và sóng lăn tăn
    const bx = width * 0.46 + Math.sin(t * 0.07) * width * 0.08;
    const by = height * 0.89 + Math.sin(t * 1.3) * 1.5;
    const bs = Math.min(Math.max(width * 0.032, 22), 46);
    boat(bx, by, bs);
    ctx.strokeStyle = ink(0.3);
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i += 1) {
      const p = (t * 0.35 + i / 3) % 1;
      ctx.globalAlpha = alive * (1 - p);
      ctx.beginPath();
      ctx.ellipse(bx, by + bs * 0.18, bs * (0.8 + p * 1.6), bs * (0.08 + p * 0.14), 0, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
    ctx.globalAlpha = alive;

    // Lá mực rơi theo gió
    leaves.forEach((leaf) => {
      const y = ((leaf.y + t * leaf.speed) % 1.1) * height - 20;
      const x = ((((leaf.x + t * 0.012) % 1) * width) + Math.sin(t * 1.2 + leaf.phase) * 22);
      ctx.fillStyle = ink(0.45);
      ctx.beginPath();
      ctx.ellipse(x, y, leaf.size, leaf.size * 0.36, Math.sin(t * 1.7 + leaf.phase), 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    raf = requestAnimationFrame(frame);
  }

  // Vết mực loang phủ màn hình rồi tan, mở ra trang giấy
  function playSplash() {
    cancelAnimationFrame(splashRaf);
    const g = splash.getContext("2d");
    splash.width = window.innerWidth;
    splash.height = window.innerHeight;
    splash.hidden = false;
    const W = splash.width;
    const H = splash.height;
    const R = Math.hypot(W, H);
    const drops = [[0.5, 0.46, 0, 0.62], [0.2, 0.25, 0.18, 0.36], [0.82, 0.7, 0.3, 0.4], [0.78, 0.18, 0.42, 0.3], [0.18, 0.8, 0.5, 0.34]]
      .map(([x, y, delay, r]) => ({
        x: x * W,
        y: y * H,
        delay,
        r: r * R,
        edge: Array.from({ length: 72 }, (_, i) => 1 + Math.sin(i * 1.7) * 0.06 + Math.random() * 0.16 + (Math.random() < 0.08 ? 0.3 : 0)),
        specks: Array.from({ length: 26 }, () => [Math.random() * TAU, 1.05 + Math.random() * 0.55, 2 + Math.random() * 7])
      }));
    const began = performance.now();
    const step = (now) => {
      const t = (now - began) / 1000;
      g.clearRect(0, 0, W, H);
      g.globalAlpha = 1 - Math.min(Math.max(t - 1.25, 0) / 0.8, 1);
      drops.forEach((d) => {
        const p = Math.min(Math.max(t - d.delay, 0) / 0.9, 1);
        if (!p) return;
        const r = d.r * (1 - Math.pow(1 - p, 3));
        [[1.12, "rgba(12,13,16,.35)"], [1, "#0c0d10"]].forEach(([k, color]) => {
          g.fillStyle = color;
          g.beginPath();
          d.edge.forEach((e, i) => {
            const a = (i / d.edge.length) * TAU;
            g.lineTo(d.x + Math.cos(a) * r * e * k, d.y + Math.sin(a) * r * e * k);
          });
          g.fill();
        });
        g.fillStyle = "#0c0d10";
        d.specks.forEach(([a, far, size]) => {
          g.beginPath();
          g.arc(d.x + Math.cos(a) * r * far, d.y + Math.sin(a) * r * far, size * p, 0, TAU);
          g.fill();
        });
      });
      if (t < 2.1) splashRaf = requestAnimationFrame(step);
      else splash.hidden = true;
    };
    splashRaf = requestAnimationFrame(step);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    compose();
  }

  function open() {
    document.body.classList.add("ink-mode");
    canvas.hidden = false;
    resize();
    playSplash();
    start = performance.now() + 1200; // bắt đầu vẽ khi mực đang tan
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  function close() {
    document.body.classList.remove("ink-mode");
    canvas.hidden = true;
    splash.hidden = true;
    cancelAnimationFrame(raf);
    cancelAnimationFrame(splashRaf);
  }

  function update() {
    const active = window.location.hash === `#${PAGE}`;
    const shown = document.body.classList.contains("ink-mode");
    if (active && !shown) open();
    else if (!active && shown) close();
  }

  function init() {
    const page = document.querySelector(`.page[data-page="${PAGE}"]`);
    if (!page) return;
    page.innerHTML =
      '<div class="ink-page">' +
      '<h2 class="ink-page__title">Tài liệu</h2>' +
      '<span class="ink-page__seal" aria-hidden="true">PD</span>' +
      '<p class="ink-page__note">Đang bổ sung dữ liệu</p>' +
      "</div>";

    canvas = document.createElement("canvas");
    canvas.id = "ink";
    canvas.hidden = true;
    canvas.setAttribute("aria-hidden", "true");
    document.getElementById("constellations").after(canvas);
    ctx = canvas.getContext("2d");
    splash = document.createElement("canvas");
    splash.id = "inkSplash";
    splash.hidden = true;
    splash.setAttribute("aria-hidden", "true");
    document.body.appendChild(splash);

    window.addEventListener("hashchange", update);
    window.addEventListener("resize", () => {
      // Chỉ vẽ lại khi đổi chiều rộng (thanh địa chỉ điện thoại co giãn chiều cao)
      if (!canvas.hidden && window.innerWidth !== width) resize();
    });
    update();
  }

  App.ink = { init };
})(window.App = window.App || {});
