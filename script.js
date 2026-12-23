const invitationFilms = [...document.querySelectorAll(".hero-film, .address-film")];
let invitationFilmsStarted = false;

function prepareInvitationFilm(film) {
  film.muted = true;
  film.defaultMuted = true;
  film.loop = true;
  film.playsInline = true;
  film.controls = false;
  film.setAttribute("muted", "");
  film.setAttribute("playsinline", "");
  film.setAttribute("webkit-playsinline", "");
  film.setAttribute("loop", "");
  film.removeAttribute("controls");
}

function playInvitationFilms() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  invitationFilmsStarted = true;
  invitationFilms.forEach((film) => {
    prepareInvitationFilm(film);
    const attempt = film.play();
    if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
  });
}

invitationFilms.forEach((film) => {
  prepareInvitationFilm(film);
  film.addEventListener("pause", () => {
    if (invitationFilmsStarted) playInvitationFilms();
  });
  film.addEventListener("ended", playInvitationFilms);
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && invitationFilmsStarted) playInvitationFilms();
});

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
  let watchdogTimer = 0;
  let openedAt = 0;
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute("muted", "");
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
    if (video.ended) return true;
    const duration = video.duration;
    if (Number.isFinite(duration) && duration > 0 && video.currentTime >= duration - 0.35) return true;
    return opened && Date.now() - openedAt >= (videoDuration() + 0.8) * 1000;
  };

  const tearDownGate = () => {
    const gateVideo = document.getElementById("gateVideo");
    if (gateVideo) {
      try { gateVideo.pause(); } catch {}
      gateVideo.hidden = true;
      gateVideo.style.display = "none";
      try {
        gateVideo.removeAttribute("src");
        gateVideo.src = "";
        while (gateVideo.firstChild) gateVideo.removeChild(gateVideo.firstChild);
        gateVideo.load();
      } catch {}
      gateVideo.remove();
    }
    const gate = document.getElementById("gateIntro");
    if (gate) {
      gate.classList.add("is-gone");
      gate.style.display = "none";
      gate.setAttribute("aria-hidden", "true");
      gate.remove();
    }
    document.documentElement.classList.remove("gate-locked");
    document.body.classList.remove("gate-locked");
  };

  const revealSite = () => {
    if (revealed) {
      tearDownGate();
      return;
    }
    revealed = true;
    window.clearTimeout(fallbackTimer);
    window.clearInterval(watchdogTimer);
    tearDownGate();
    playInvitationFilms();
    window.scrollTo(0, 0);
    window.setTimeout(tearDownGate, 300);
    window.setTimeout(tearDownGate, 1000);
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

  const startWatchdog = () => {
    window.clearInterval(watchdogTimer);
    watchdogTimer = window.setInterval(() => {
      if (!opened) return;
      if (revealed || nearVideoEnd()) revealSite();
    }, 200);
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

  openBtn.addEventListener("click", () => {
    if (opened) return;
    opened = true;
    openedAt = Date.now();
    openBtn.remove();
    startSongFromTwenty();
    playInvitationFilms();
    video.muted = true;
    try {
      video.currentTime = 0;
    } catch {}
    armFallback();
    startWatchdog();
    const playAttempt = video.play();
    if (playAttempt && typeof playAttempt.catch === "function") {
      playAttempt.catch(() => revealSite());
    }
  });

  const tapThroughIfStuck = () => {
    if (!opened) return;
    if (nearVideoEnd() || (video.paused && Date.now() - openedAt > 1500)) finishGateVideo();
  };
  intro.addEventListener("click", tapThroughIfStuck);
  intro.addEventListener("touchend", tapThroughIfStuck);

  video.addEventListener("ended", finishGateVideo);
  video.addEventListener("webkitendfullscreen", finishGateVideo);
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
