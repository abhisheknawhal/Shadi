// The gate stays on the closed door until Open is tapped. That tap plays
// Ganeshji from the first frame to the end, with the video's own audio off.
(() => {
  const intro = document.getElementById("gateIntro");
  const video = document.getElementById("gateVideo");
  const openBtn = document.getElementById("gateOpen");
  if (!intro || !video || !openBtn) return;

  let opened = false;
  let revealed = false;
  let fallbackTimer = 0;
  video.muted = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  document.documentElement.classList.add("gate-locked");

  const showClosedDoor = () => {
    if (opened) return;
    video.pause();
    try { video.currentTime = 0.12; } catch {}
  };
  video.addEventListener("loadedmetadata", showClosedDoor);

  const videoDuration = () => {
    const duration = video.duration;
    return Number.isFinite(duration) && duration > 0 ? duration : 11;
  };

  const nearVideoEnd = () => {
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) return false;
    return video.ended || video.currentTime >= duration - 0.25;
  };

  const clearGateVideo = () => {
    try { video.pause(); } catch {}
    video.style.display = "none";
    try {
      video.removeAttribute("src");
      while (video.firstChild) video.removeChild(video.firstChild);
      video.load();
    } catch {}
  };

  const revealSite = () => {
    if (revealed) return;
    revealed = true;
    window.clearTimeout(fallbackTimer);
    document.documentElement.classList.remove("gate-locked");
    document.body.classList.remove("gate-locked");
    clearGateVideo();
    intro.classList.add("is-leaving");
    intro.setAttribute("aria-hidden", "true");
    const heroFilm = document.querySelector(".hero-film");
    if (heroFilm && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      heroFilm.play().catch(() => {});
    }
    const addressFilm = document.querySelector(".address-film");
    if (addressFilm && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      addressFilm.play().catch(() => {});
    }
    window.scrollTo(0, 0);
    window.setTimeout(() => {
      intro.classList.add("is-gone");
      intro.remove();
    }, 500);
    window.setTimeout(startSlowScroll, 1400);
  };

  const finishGateVideo = () => {
    if (!opened) return;
    revealSite();
  };

  const armFallback = () => {
    window.clearTimeout(fallbackTimer);
    fallbackTimer = window.setTimeout(finishGateVideo, Math.ceil((videoDuration() + 1.25) * 1000));
  };

  const startSlowScroll = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    root.style.scrollBehavior = "auto";
    let stopped = false;
    let last = performance.now();
    const speed = 58;

    const stop = () => {
      if (stopped) return;
      stopped = true;
      root.style.scrollBehavior = "";
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      window.removeEventListener("keydown", onKey);
    };
    const onKey = (event) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) stop();
    };
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    window.addEventListener("keydown", onKey);

    const step = (now) => {
      if (stopped) return;
      const max = root.scrollHeight - window.innerHeight;
      if (window.scrollY >= max - 1) {
        stop();
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      window.scrollTo(0, window.scrollY + speed * dt);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  openBtn.addEventListener("click", async () => {
    if (opened) return;
    opened = true;
    openBtn.remove();
    startSongFromTwenty();
    try {
      video.currentTime = 0;
    } catch {}
    video.muted = true;
    armFallback();
    try {
      await video.play();
      armFallback();
    } catch {
      revealSite();
    }
  });

  intro.addEventListener("click", () => {
    if (opened && nearVideoEnd()) finishGateVideo();
  });

  video.addEventListener("ended", finishGateVideo);
  video.addEventListener("timeupdate", () => {
    if (opened && nearVideoEnd()) finishGateVideo();
  });
  video.addEventListener("pause", () => {
    if (opened && nearVideoEnd()) finishGateVideo();
  });
  video.addEventListener("error", () => {
    if (opened) {
      revealSite();
      return;
    }
    const hint = openBtn.querySelector(".gate-open-hint");
    if (hint) hint.textContent = "Tap to enter";
    openBtn.addEventListener("click", revealSite, { once: true });
  });
})();

const weddingDate = new Date("2027-02-16T00:00:00+05:30").getTime();

const countdownEls = {
  days: document.getElementById("days"),
  hours: document.getElementById("hours"),
  minutes: document.getElementById("minutes"),
  seconds: document.getElementById("seconds")
};

function updateCountdown() {
  const distance = weddingDate - Date.now();
  if (distance <= 0) {
    Object.values(countdownEls).forEach(el => { if (el) el.textContent = "00"; });
    const caption = document.querySelector(".countdown-caption");
    if (caption) caption.textContent = "The celebrations are here!";
    return;
  }
  if (!countdownEls.days) return;
  countdownEls.days.textContent = String(Math.floor(distance / 86400000)).padStart(2, "0");
  countdownEls.hours.textContent = String(Math.floor((distance % 86400000) / 3600000)).padStart(2, "0");
  countdownEls.minutes.textContent = String(Math.floor((distance % 3600000) / 60000)).padStart(2, "0");
  countdownEls.seconds.textContent = String(Math.floor((distance % 60000) / 1000)).padStart(2, "0");
}
updateCountdown();
setInterval(updateCountdown, 1000);

const music = document.getElementById("weddingMusic");
const musicToggle = document.getElementById("musicToggle");
const musicLabel = document.getElementById("musicLabel");
let songStarted = false;

function syncMusicLabel() {
  if (!music || !musicToggle || !musicLabel) return;
  const playing = !music.paused;
  musicLabel.textContent = playing ? "Pause music" : "Play music";
  musicToggle.setAttribute("aria-label", playing ? "Pause background music" : "Play background music");
}

function startSongFromTwenty() {
  if (!music || songStarted) return;
  songStarted = true;
  music.play().then(syncMusicLabel).catch(() => { songStarted = false; });
}

if (music && musicToggle && musicLabel) {
  musicToggle.addEventListener("click", async () => {
    if (!songStarted) return;
    if (music.paused) {
      try {
        await music.play();
        syncMusicLabel();
      } catch {}
    } else {
      music.pause();
      syncMusicLabel();
    }
  });
}

// Floating rose-petal / flower animation, automatically disabled for reduced-motion users.
(() => {
  const layer = document.querySelector(".petal-layer");
  if (!layer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const flowers = ["✿", "❀", "❁", "✽"];
  const count = window.innerWidth < 600 ? 13 : 22;
  for (let i = 0; i < count; i++) {
    const petal = document.createElement("span");
    petal.className = "falling-petal";
    petal.textContent = flowers[Math.floor(Math.random() * flowers.length)];
    petal.style.left = `${Math.random() * 100}%`;
    petal.style.animationDelay = `${Math.random() * 13}s`;
    petal.style.animationDuration = `${11 + Math.random() * 12}s`;
    petal.style.setProperty("--drift", `${-70 + Math.random() * 140}px`);
    petal.style.fontSize = `${12 + Math.random() * 13}px`;
    layer.appendChild(petal);
  }
})();
