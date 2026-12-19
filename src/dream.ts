// The sky and the calendar share one clock, including when play is paused.
const morning = 1.6;
const duration = 3.6;

function fade(time: number, from: number, to: number) {
  const phase = Math.max(0, Math.min(1, (time - from) / (to - from)));
  return phase * phase * (3 - 2 * phase);
}

function sky() {
  const stars = Array.from({ length: 64 }, (_, i) => {
    const x = (i * 73 + 2) % 101;
    const y = (i * i * 7 + 11 * i + 3) % 87;
    const radius = i % 8 === 0 ? 1.7 : i % 3 === 0 ? 0.94 : 0.45;
    return `<use href="#dream-star" x="${x}%" y="${y}%" width="${radius}em" height="${radius}em" />`;
  });
  const rays = Array.from({ length: 16 }, (_, i) => {
    const shine = i % 2 === 0 ? 84 : 72;
    return `<path transform="rotate(${i * 22.5})" d="M-5 -43 Q-5 -55 0 -${shine} Q5 -55 5 -43 Z"/>`;
  });
  return `
    <div class="dream-dawn"></div>
    <svg class="dream-stars" aria-hidden="true">
      <symbol id="dream-star" viewBox="0 0 24 24">
        <path d="M12 0L14 10L24 12L14 14L12 24L10 14L0 12L10 10Z"/>
      </symbol>
      ${stars.join("")}
    </svg>
    <div class="dream-beams"></div>
    <svg class="dream-orbit" aria-hidden="true" viewBox="-110 -110 220 220">
      <defs>
        <linearGradient id="dream-gold" x1="20%" y1="0" x2="70%" y2="100%">
          <stop stop-color="#fffdec"/>
          <stop offset=".6" stop-color="#ffdc82"/>
          <stop offset="1" stop-color="#ff9e38"/>
        </linearGradient>
        <radialGradient id="dream-disc">
          <stop stop-color="#fffef0"/>
          <stop offset=".8" stop-color="#fff1aa"/>
          <stop offset="1" stop-color="#ffd169"/>
        </radialGradient>
      </defs>
      <g fill="none" stroke="#ffdf92">
        <circle r="91" opacity=".66" stroke-width=".65"/>
        <circle r="95" opacity=".65" stroke-width="1.3" stroke-dasharray="1 6" stroke-linecap="round"/>
      </g>
      <g fill="#ffefb5">
        <use href="#dream-star" x="-101" y="-10" width="20" height="20"/>
        <use href="#dream-star" x="81" y="-10" width="20" height="20"/>
        <use href="#dream-star" x="-10" y="-101" width="20" height="20"/>
        <use href="#dream-star" x="-10" y="81" width="20" height="20"/>
      </g>
      <g class="dream-moon" fill="url(#dream-gold)">
        <path d="M9 -59 A60 60 0 1 0 58 16 A49 49 0 0 1 9 -59Z"/>
        <path d="M30 -44 L33 -30 L42 -34 L38 -25 L52 -22 L38 -19 L42 -10 L33 -14 L30 0 L27 -14 L18 -10 L22 -19 L8 -22 L22 -25 L18 -34 L27 -30Z"/>
        <use href="#dream-star" x="55" y="-38" width="9" height="9"/>
      </g>
      <g class="dream-sun">
        <g fill="url(#dream-gold)">${rays.join("")}</g>
        <circle r="40" fill="url(#dream-disc)" stroke="#ffdd81" stroke-width="2"/>
      </g>
    </svg>
    <svg class="dream-clouds" aria-hidden="true" viewBox="0 0 1200 400" preserveAspectRatio="none">
      <path d="M-20 1 Q50 3 97 74 Q222 16 293 156 Q345 130 399 183 Q570 121 731 179 Q816 124 915 158 Q980 62 1082 98 Q1102 24 1220 8 V410 H-20Z"/>
      <path d="M-20 60 Q89 74 118 160 Q225 110 321 216 Q506 166 601 235 Q728 193 794 215 Q875 175 952 205 Q1016 138 1079 156 Q1121 103 1220 104 V410 H-20Z"/>
      <path d="M-20 170 Q72 164 129 237 Q189 223 236 276 Q332 220 415 286 Q462 267 530 308 Q673 263 771 298 Q850 235 962 266 Q1050 184 1110 232 Q1177 170 1220 181 V410 H-20Z"/>
    </svg>`;
}

export function dream() {
  const overlay = document.createElement("div");
  overlay.id = "dream";
  overlay.hidden = true;
  overlay.innerHTML = sky();
  const caption = document.createElement("div");
  caption.className = "dream-caption";
  caption.setAttribute("role", "status");
  caption.setAttribute("aria-atomic", "true");
  const date = document.createElement("span");
  const greeting = document.createElement("strong");
  caption.append(date, greeting);
  overlay.append(caption);
  document.body.append(overlay);

  let elapsed = 0;
  let dawn = false;
  function paint(time: number) {
    // At the darkest point the bedroom can switch seasons behind the curtain.
    const cover = fade(time, 0, 0.72) * (1 - fade(time, 3.01, duration));
    const night = fade(time, 0.24, 0.71) * (1 - fade(time, 1.21, morning));
    const sunrise = fade(time, morning, 2.08);
    overlay.style.opacity = String(cover);
    overlay.style.setProperty("--nightfall", String(night));
    overlay.style.setProperty("--sunrise", String(sunrise));
    overlay.style.setProperty("--wave", String(fade(time, 0, 1.22)));
    overlay.style.setProperty("--drift", String(time / duration));
  }
  function start(tomorrow: string, heroName: string) {
    if (!overlay.hidden) {
      return;
    }
    elapsed = 0;
    dawn = false;
    date.textContent = tomorrow;
    greeting.textContent = `Доброе утро, ${heroName}!`;
    caption.hidden = true;
    paint(0);
    overlay.hidden = false;
  }
  function update(dt: number): "day" | "end" | undefined {
    if (overlay.hidden) {
      return;
    }
    elapsed += dt;
    if (!dawn && elapsed >= morning) {
      dawn = true;
      caption.hidden = false;
      paint(morning);
      return "day";
    }
    if (elapsed >= duration) {
      overlay.hidden = true;
      return "end";
    }
    paint(elapsed);
  }
  return {
    get active() {
      return !overlay.hidden;
    },
    start,
    update,
  };
}
