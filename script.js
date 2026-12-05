const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector("#site-nav");

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
  siteNav.classList.toggle("is-open", !isExpanded);
});

siteNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    siteNav.classList.remove("is-open");
  }
});

const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const surpriseButton = document.querySelector("#surprise-button");
const surpriseReveal = document.querySelector("#surprise-reveal");
const confettiCanvas = document.querySelector("#confetti-canvas");
const confettiContext = confettiCanvas.getContext("2d");
let confettiFrame = 0;
let confettiPieces = [];
let confettiStartedAt = 0;
const confettiColors = ["#142345", "#ba832b", "#fff8e9", "#d4ab5f", "#f0dfbb"];

function resizeConfettiCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  confettiCanvas.width = Math.floor(window.innerWidth * ratio);
  confettiCanvas.height = Math.floor(window.innerHeight * ratio);
  confettiContext.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  cancelAnimationFrame(confettiFrame);
  resizeConfettiCanvas();
  confettiPieces = Array.from({ length: 115 }, () => ({
    x: window.innerWidth * (0.25 + Math.random() * 0.5),
    y: window.innerHeight * (0.2 + Math.random() * 0.25),
    vx: (Math.random() - 0.5) * 7,
    vy: Math.random() * -8 - 3,
    gravity: 0.12 + Math.random() * 0.08,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.16,
    size: 3 + Math.random() * 4,
    color: confettiColors[Math.floor(Math.random() * confettiColors.length)]
  }));
  confettiStartedAt = performance.now();

  function draw(now) {
    const elapsed = now - confettiStartedAt;
    confettiContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    confettiPieces.forEach((piece) => {
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.vy += piece.gravity;
      piece.rotation += piece.spin;
      confettiContext.save();
      confettiContext.translate(piece.x, piece.y);
      confettiContext.rotate(piece.rotation);
      confettiContext.fillStyle = piece.color;
      confettiContext.globalAlpha = Math.max(0, 1 - elapsed / 3800);
      confettiContext.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size * 1.8);
      confettiContext.restore();
    });

    if (elapsed < 3800) {
      confettiFrame = requestAnimationFrame(draw);
    } else {
      confettiContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  confettiFrame = requestAnimationFrame(draw);
}

window.addEventListener("resize", () => {
  if (confettiFrame) resizeConfettiCanvas();
});

surpriseButton.addEventListener("click", () => {
  const isOpen = surpriseButton.getAttribute("aria-expanded") === "true";
  surpriseButton.setAttribute("aria-expanded", String(!isOpen));
  surpriseButton.innerHTML = isOpen
    ? '<span class="button-spark" aria-hidden="true">✦</span> Open your birthday surprise <span aria-hidden="true">→</span>'
    : '<span class="button-spark" aria-hidden="true">✦</span> Your surprise is open <span aria-hidden="true">♥</span>';
  surpriseReveal.hidden = isOpen;

  if (!isOpen) {
    surpriseReveal.scrollIntoView({ behavior: "smooth", block: "center" });
    celebrate();
  } else {
    cancelAnimationFrame(confettiFrame);
    confettiContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
});

const musicToggle = document.querySelector("#music-toggle");
const musicLabel = document.querySelector("#music-label");
const musicStatus = document.querySelector("#music-status");
const melodyNotes = [72, 76, 79, 76, 77, 81, 79, 81, 79, 83, 84, 83, 81, 79, 76, 72];
const chordNotes = [[48, 55, 60], [53, 60, 65], [55, 62, 67], [48, 55, 64]];
const noteStep = 0.48;
let musicContext = null;
let musicSource = null;
let musicGain = null;
let musicStarting = false;

function createBirthdayMusicBuffer(context) {
  const duration = melodyNotes.length * noteStep;
  const sampleRate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(duration * sampleRate), sampleRate);
  const samples = buffer.getChannelData(0);

  function addTone(midiNote, start, toneDuration, volume, isPad) {
    const frequency = 440 * Math.pow(2, (midiNote - 69) / 12);
    const firstSample = Math.floor(start * sampleRate);
    const lastSample = Math.min(samples.length, Math.ceil((start + toneDuration) * sampleRate));
    const attack = isPad ? 0.15 : 0.025;
    const release = isPad ? 0.32 : 0.08;

    for (let index = firstSample; index < lastSample; index += 1) {
      const time = (index - firstSample) / sampleRate;
      const fadeIn = Math.min(1, time / attack);
      const fadeOut = Math.min(1, (toneDuration - time) / release);
      const decay = isPad ? 0.78 + 0.22 * Math.exp(-time) : Math.exp(-time * 1.4);
      const phase = 2 * Math.PI * frequency * time;
      const overtone = isPad ? 0.08 : 0.18;
      const wave = Math.sin(phase) + overtone * Math.sin(phase * 2) + 0.04 * Math.sin(phase * 3);
      samples[index] += volume * fadeIn * fadeOut * decay * wave;
    }
  }

  melodyNotes.forEach((note, index) => {
    addTone(note, index * noteStep, noteStep * 0.78, 0.12, false);
  });
  chordNotes.forEach((chord, bar) => {
    chord.forEach((note) => {
      addTone(note, bar * noteStep * 4, noteStep * 4, 0.025, true);
    });
  });

  return buffer;
}

function setMusicPlaying(isPlaying, statusText) {
  musicToggle.classList.toggle("is-playing", isPlaying);
  musicToggle.setAttribute("aria-pressed", String(isPlaying));
  musicToggle.setAttribute("aria-label", isPlaying ? "Pause birthday music" : "Play birthday music");
  musicLabel.textContent = isPlaying ? "Pause music" : "Play birthday music";
  musicStatus.textContent = statusText || (isPlaying
    ? "The original birthday instrumental is playing."
    : "Birthday music is paused.");
}

async function startBirthdayMusic(userInitiated) {
  if (musicStarting || musicSource) return;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    musicStatus.textContent = "Background music is not supported by this browser.";
    musicLabel.textContent = "Music unavailable";
    musicToggle.disabled = true;
    return;
  }

  musicStarting = true;
  try {
    if (!musicContext) musicContext = new AudioContextConstructor();
    if (musicContext.state !== "running") {
      if (!userInitiated) {
        musicStatus.textContent = "Autoplay may be blocked. Tap the music button to start.";
        return;
      }
      await musicContext.resume();
    }

    if (musicContext.state !== "running") {
      musicStatus.textContent = "Tap the music button to start the birthday song.";
      return;
    }

    const source = musicContext.createBufferSource();
    const gain = musicContext.createGain();
    source.buffer = createBirthdayMusicBuffer(musicContext);
    source.loop = true;
    gain.gain.value = 0.55;
    source.connect(gain);
    gain.connect(musicContext.destination);
    source.start();
    musicSource = source;
    musicGain = gain;
    setMusicPlaying(true);
  } catch (error) {
    if (userInitiated) {
      console.error("Could not start birthday music.", error);
      musicStatus.textContent = "Birthday music could not start. Tap to try again.";
    } else {
      musicStatus.textContent = "Autoplay may be blocked. Tap the music button to start.";
    }
  } finally {
    musicStarting = false;
  }
}

musicToggle.addEventListener("click", () => {
  if (musicSource) {
    musicSource.stop();
    musicSource.disconnect();
    musicGain.disconnect();
    musicSource = null;
    musicGain = null;
    setMusicPlaying(false);
    return;
  }
  startBirthdayMusic(true);
});

startBirthdayMusic(false);
