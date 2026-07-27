// Birthday Surprise Site Logic

// 1. Core State and Default Customization Configurations
let config = {
  name: "Selvi",
  letterText: "Dear Selvi,\n\nToday is your special day, and I just wanted to remind you how amazing you are. You bring so much warmth, light, and happiness into the lives of everyone around you.\n\nNo matter where life takes us, I hope your days are always filled with laughter, beautiful moments, and endless joy.\n\nHappy Birthday once again! 🎂🎉❤️",
  memory1: "One of my favorite memories.",
  memory2: "Your beautiful smile.",
  memory3: "Our happiest day.",
  musicUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" // Default fallback stream
};

// State Manager
let currentState = "loading";
let isMusicPlaying = false;
let audioContext = null;
let synthInterval = null;
let currentSlideIndex = 0;
let slideInterval = null;
let canvas = null;
let ctx = null;
let particles = [];
let animFrameId = null;
let balloonSpawnInterval = null;
let fireworkSpawnInterval = null;
let typewriterTimeout = null;

// Audio Variables
let audioEl = new Audio();
audioEl.crossOrigin = "anonymous";
audioEl.loop = true;
let isUsingSynth = false;

// 2. Initialize Page Settings & UI
document.addEventListener("DOMContentLoaded", () => {
  // Load query parameter '?name=...' if available
  const urlParams = new URLSearchParams(window.location.search);
  const nameParam = urlParams.get('name');
  if (nameParam) {
    config.name = nameParam;
    // Pre-populate name-specific letter text
    config.letterText = config.letterText.replace(/Selvi/g, nameParam);
  }

  // Load from local storage if exists
  if (localStorage.getItem("gift_surprise_config")) {
    try {
      config = JSON.parse(localStorage.getItem("gift_surprise_config"));
      // Query param still takes precedence if explicitly provided
      if (nameParam) {
        config.name = nameParam;
      }
    } catch (e) {
      console.error("Error loading saved config, resetting to default.", e);
    }
  }

  // Set up elements with current config values
  updateTextElements();
  setupCanvas();
  setupSettingsModal();
  setupAudio();
  startLoadingScreen();

  // Add event listeners to buttons
  document.getElementById("btn-open-gift").addEventListener("click", handleOpenGift);
  document.getElementById("gift-scene-id").addEventListener("click", handleBoxClick);
  document.getElementById("btn-read-letter").addEventListener("click", handleReadLetter);
  document.getElementById("btn-celebrate").addEventListener("click", handleStartCelebration);
  document.getElementById("btn-last-surprise").addEventListener("click", handleOneLastSurprise);
  document.getElementById("btn-replay").addEventListener("click", handleReplay);
  document.getElementById("btn-close-last-surprise").addEventListener("click", () => {
    document.getElementById("last-surprise-overlay").classList.remove("active");
  });

  // 50+ Memory Lane bindings
  document.getElementById("btn-open-memory-lane").addEventListener("click", handleOpenMemoryLane);
  document.getElementById("btn-close-memory-lane").addEventListener("click", handleCloseMemoryLane);
  generateMemoryLaneCards();

  // Gallery Navigation Buttons
  document.getElementById("gallery-prev-btn").addEventListener("click", showPrevSlide);
  document.getElementById("gallery-next-btn").addEventListener("click", showNextSlide);

  // Keyboard navigation for gallery
  document.addEventListener("keydown", (e) => {
    if (currentState === "gallery") {
      if (e.key === "ArrowLeft") showPrevSlide();
      if (e.key === "ArrowRight") showNextSlide();
    }
  });
});

// Update customized text fields on the pages
function updateTextElements() {
  document.getElementById("welcome-name").textContent = `🎉 Happy Birthday, ${config.name} ❤️`;
  document.getElementById("caption-1").textContent = config.memory1;
  document.getElementById("caption-2").textContent = config.memory2;
  document.getElementById("caption-3").textContent = config.memory3;
}

// 3. Canvas Particles Core System
function setupCanvas() {
  canvas = document.getElementById("animation-canvas");
  ctx = canvas.getContext("2d");

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  // Start general update loop
  if (animFrameId) cancelAnimationFrame(animFrameId);
  updateParticlesLoop();
}

// Custom particle class definition
class Particle {
  constructor(options) {
    this.x = options.x || 0;
    this.y = options.y || 0;
    this.vx = options.vx || 0;
    this.vy = options.vy || 0;
    this.size = options.size || 5;
    this.color = options.color || "#ffb7b2";
    this.alpha = 1;
    this.fade = options.fade || 0.01;
    this.shape = options.shape || "circle"; // circle, heart, balloon, spark, star
    this.spin = options.spin || 0;
    this.spinSpeed = options.spinSpeed || 0;
    this.gravity = options.gravity || 0;
    this.life = 1;
    this.balloonColor = options.balloonColor || "#ffb7b2";
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += this.gravity;
    this.spin += this.spinSpeed;
    this.life -= this.fade;
    this.alpha = Math.max(0, this.life);
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.spin);

    if (this.shape === "circle") {
      ctx.beginPath();
      ctx.arc(0, 0, this.size, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
    } 
    else if (this.shape === "sparkle") {
      // Draw 4-point star sparkles
      ctx.beginPath();
      ctx.moveTo(0, -this.size);
      ctx.quadraticCurveTo(0, 0, this.size, 0);
      ctx.quadraticCurveTo(0, 0, 0, this.size);
      ctx.quadraticCurveTo(0, 0, -this.size, 0);
      ctx.quadraticCurveTo(0, 0, 0, -this.size);
      ctx.fillStyle = this.color;
      ctx.fill();
    }
    else if (this.shape === "heart") {
      // Draw vector heart
      ctx.beginPath();
      let d = this.size;
      ctx.moveTo(0, d / 4);
      ctx.bezierCurveTo(d / 2, -d / 2, d * 1.5, -d / 3, 0, d * 1.2);
      ctx.bezierCurveTo(-d * 1.5, -d / 3, -d / 2, -d / 2, 0, d / 4);
      ctx.fillStyle = this.color;
      ctx.fill();
    }
    else if (this.shape === "balloon") {
      // Draw balloon
      let w = this.size * 1.2;
      let h = this.size * 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
      ctx.fillStyle = this.balloonColor;
      ctx.fill();

      // Draw bottom tie triangle
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(-4, h + 6);
      ctx.lineTo(4, h + 6);
      ctx.closePath();
      ctx.fillStyle = this.balloonColor;
      ctx.fill();

      // String line
      ctx.beginPath();
      ctx.moveTo(0, h + 6);
      ctx.bezierCurveTo(-3, h + 20, 3, h + 35, 0, h + 50);
      ctx.strokeStyle = "rgba(74, 55, 54, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    else if (this.shape === "confetti") {
      ctx.fillStyle = this.color;
      ctx.fillRect(-this.size, -this.size / 2, this.size * 2, this.size);
    }
    ctx.restore();
  }
}

function updateParticlesLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.update();
    if (p.alpha <= 0 || p.y < -100 || p.x < -100 || p.x > canvas.width + 100) {
      particles.splice(i, 1);
    } else {
      p.draw();
    }
  }

  // Keep ambient sparkle particles during loading screen
  if (currentState === "loading") {
    if (Math.random() < 0.1) {
      spawnSparkleAroundCake();
    }
  }

  animFrameId = requestAnimationFrame(updateParticlesLoop);
}

// 4. Loading screen progression
function startLoadingScreen() {
  showScreen("screen-loading");
  let progressBar = document.getElementById("load-progress");
  let progressText = document.getElementById("load-percentage");
  let count = 0;

  let timer = setInterval(() => {
    count += Math.floor(Math.random() * 4) + 1;
    if (count >= 100) {
      count = 100;
      clearInterval(timer);
      setTimeout(() => {
        // Transition to Welcome
        transitionToWelcomeScreen();
      }, 500);
    }
    progressBar.style.width = count + "%";
    progressText.textContent = count + "%";
  }, 120);
}

function spawnSparkleAroundCake() {
  let cakeEl = document.querySelector(".cake-wrapper");
  if (!cakeEl) return;
  let rect = cakeEl.getBoundingClientRect();
  let x = rect.left + rect.width / 2 + (Math.random() - 0.5) * 80;
  let y = rect.top + rect.height / 2 + (Math.random() - 0.5) * 50;

  particles.push(new Particle({
    x: x,
    y: y,
    vx: (Math.random() - 0.5) * 1.5,
    vy: -Math.random() * 1.2 - 0.5,
    size: Math.random() * 8 + 4,
    color: `hsl(${Math.random() * 360}, 100%, 85%)`,
    shape: "sparkle",
    fade: 0.015
  }));
}

function transitionToWelcomeScreen() {
  showScreen("screen-welcome");
}

// Show specific screen handler
function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach(s => {
    s.classList.remove("active");
  });
  const activeScreen = document.getElementById(screenId);
  if (activeScreen) {
    activeScreen.classList.add("active");
    currentState = screenId.replace("screen-", "");
  }
}

// 5. Settings Customization overlay functions
function setupSettingsModal() {
  const gear = document.getElementById("open-settings-gear");
  const modal = document.getElementById("settings-customizer");
  const closeBtn = document.getElementById("btn-settings-close");
  const saveBtn = document.getElementById("btn-settings-save");

  // Input Fields
  const inputName = document.getElementById("setting-name");
  const inputLetterText = document.getElementById("setting-letter");
  const inputMemory1 = document.getElementById("setting-mem1");
  const inputMemory2 = document.getElementById("setting-mem2");
  const inputMemory3 = document.getElementById("setting-mem3");

  gear.addEventListener("click", () => {
    inputName.value = config.name;
    inputLetterText.value = config.letterText;
    inputMemory1.value = config.memory1;
    inputMemory2.value = config.memory2;
    inputMemory3.value = config.memory3;

    modal.classList.add("active");
  });

  closeBtn.addEventListener("click", () => {
    modal.classList.remove("active");
  });

  saveBtn.addEventListener("click", () => {
    config.name = inputName.value.trim() || config.name;
    config.letterText = inputLetterText.value.trim() || config.letterText;
    config.memory1 = inputMemory1.value.trim() || config.memory1;
    config.memory2 = inputMemory2.value.trim() || config.memory2;
    config.memory3 = inputMemory3.value.trim() || config.memory3;

    localStorage.setItem("gift_surprise_config", JSON.stringify(config));
    updateTextElements();
    modal.classList.remove("active");
  });
}

// 6. Audio controls, Web Audio Synthesizer, and Fallbacks
function setupAudio() {
  audioEl.src = "Nuvvu Nenu Prema Love BGM Ringtone _ Gautham Meets Aishu BGM _ Gautham And Aishu BGM Ringtone [xk5ApL-Vpn0].mp3";

  // Seamless fallback to synthesizer if audio loading errors
  audioEl.addEventListener("error", (e) => {
    console.warn("Standard audio track failed to load. Fallback to Web Audio chimes.", e);
    if (isMusicPlaying && !isUsingSynth) {
      startWebAudioChimes();
    }
  });
  
  const playPauseBtn = document.getElementById("audio-toggle");
  const volumeSlider = document.getElementById("audio-volume");

  playPauseBtn.addEventListener("click", () => {
    if (isMusicPlaying) {
      pauseMusic();
    } else {
      playMusic();
    }
  });

  volumeSlider.addEventListener("input", (e) => {
    const vol = parseFloat(e.target.value);
    audioEl.volume = vol;
  });
}

function playMusic() {
  isMusicPlaying = true;
  document.getElementById("audio-toggle").textContent = "⏸";

  if (isUsingSynth) {
    startWebAudioChimes();
  } else {
    audioEl.play().catch(err => {
      console.warn("MP3 playback blocked, activating high-fidelity synthesized chimes fallback", err);
      startWebAudioChimes();
    });
  }
}

function pauseMusic() {
  isMusicPlaying = false;
  document.getElementById("audio-toggle").textContent = "▶";
  audioEl.pause();
  stopWebAudioChimes();
}

// Play a specific local track file dynamically
function playTrack(fileName, loop = true) {
  stopWebAudioChimes();
  isMusicPlaying = true;
  document.getElementById("audio-toggle").textContent = "⏸";
  
  audioEl.src = fileName;
  audioEl.loop = loop;
  audioEl.play().catch(err => {
    console.warn("MP3 play blocked, activating synthesized fallback chimes.", err);
    startWebAudioChimes();
  });
}

// Beautiful Lofi Music Box synthesizer using Web Audio API
function startWebAudioChimes() {
  if (isUsingSynth) return;
  isUsingSynth = true;

  // Show a tiny status toast that we are playing synthesized sound
  const chimeToast = document.getElementById("chime-status-toast");
  chimeToast.classList.add("active");
  setTimeout(() => chimeToast.classList.remove("active"), 4000);

  // Initialize Web Audio context
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }

  // Happy Birthday Chimes Note frequencies
  // C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392.00, A4 = 440.00, Bb4 = 466.16, C5 = 523.25
  const notes = [
    { freq: 261.63, dur: 0.5 }, { freq: 261.63, dur: 0.5 }, { freq: 293.66, dur: 1.0 }, { freq: 261.63, dur: 1.0 }, { freq: 349.23, dur: 1.0 }, { freq: 329.63, dur: 2.0 }, // C C D C F E
    { freq: 261.63, dur: 0.5 }, { freq: 261.63, dur: 0.5 }, { freq: 293.66, dur: 1.0 }, { freq: 261.63, dur: 1.0 }, { freq: 392.00, dur: 1.0 }, { freq: 349.23, dur: 2.0 }, // C C D C G F
    { freq: 261.63, dur: 0.5 }, { freq: 261.63, dur: 0.5 }, { freq: 523.25, dur: 1.0 }, { freq: 440.00, dur: 1.0 }, { freq: 349.23, dur: 1.0 }, { freq: 329.63, dur: 1.0 }, { freq: 293.66, dur: 2.0 }, // C C C5 A F E D
    { freq: 466.16, dur: 0.5 }, { freq: 466.16, dur: 0.5 }, { freq: 440.00, dur: 1.0 }, { freq: 349.23, dur: 1.0 }, { freq: 392.00, dur: 1.0 }, { freq: 349.23, dur: 2.0 }  // Bb Bb A F G F
  ];

  let currentNoteIndex = 0;
  
  function playNextSynthNote() {
    if (!isUsingSynth || !isMusicPlaying) return;
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    const note = notes[currentNoteIndex];
    playChime(note.freq, note.dur * 0.9); // Slight gap between notes

    const timeToNextNote = note.dur * 500; // time in ms
    currentNoteIndex = (currentNoteIndex + 1) % notes.length;
    
    synthInterval = setTimeout(playNextSynthNote, timeToNextNote);
  }

  playNextSynthNote();
}

function playChime(frequency, duration) {
  if (!audioContext) return;
  
  const osc = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  // Combine custom wave values to synthesize a beautiful, pure "music box chime"
  osc.type = "sine";
  osc.frequency.setValueAtTime(frequency, audioContext.currentTime);

  // Add subtle soft bell overtone (harmonics)
  const overtone = audioContext.createOscillator();
  const overtoneGain = audioContext.createGain();
  overtone.type = "triangle";
  overtone.frequency.setValueAtTime(frequency * 2, audioContext.currentTime); // Double the octave
  
  // Gain nodes routing
  const volumeSliderVal = parseFloat(document.getElementById("audio-volume").value);
  gainNode.gain.setValueAtTime(0.0001, audioContext.currentTime);
  // Sweet soft strike envelope
  gainNode.gain.linearRampToValueAtTime(0.12 * volumeSliderVal, audioContext.currentTime + 0.05);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);

  overtoneGain.gain.setValueAtTime(0.0001, audioContext.currentTime);
  overtoneGain.gain.linearRampToValueAtTime(0.03 * volumeSliderVal, audioContext.currentTime + 0.03);
  overtoneGain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration * 0.4); // Over tone fades quicker

  // Connections
  osc.connect(gainNode);
  overtone.connect(overtoneGain);
  
  gainNode.connect(audioContext.destination);
  overtoneGain.connect(audioContext.destination);
  
  osc.start(audioContext.currentTime);
  overtone.start(audioContext.currentTime);
  
  osc.stop(audioContext.currentTime + duration);
  overtone.stop(audioContext.currentTime + duration);
}

function stopWebAudioChimes() {
  isUsingSynth = false;
  if (synthInterval) {
    clearTimeout(synthInterval);
    synthInterval = null;
  }
}

// 7. Transition Action Handlers

// Open Gift Button Clicked (starts music & switches screen to Gift box placement)
function handleOpenGift() {
  // Start music
  playTrack("Nuvvu Nenu Prema Love BGM Ringtone _ Gautham Meets Aishu BGM _ Gautham And Aishu BGM Ringtone [xk5ApL-Vpn0].mp3", true);
  // Display floating audio controls widget
  document.getElementById("floating-audio-widget").classList.add("visible");
  
  // Transition to main gift view
  showScreen("screen-gift");

  // Start continuous balloons, hearts, and confetti rain in the background!
  startAmbientSurpriseRain();
}

function startAmbientSurpriseRain() {
  if (balloonSpawnInterval) clearInterval(balloonSpawnInterval);
  
  // Spawn balloon/hearts
  balloonSpawnInterval = setInterval(() => {
    if (currentState === "gift" || currentState === "gallery" || currentState === "letter" || currentState === "celebration") {
      spawnBalloonOrHeart();
    }
  }, 1000);

  // Spawn initial set
  for (let i = 0; i < 8; i++) {
    spawnBalloonOrHeart(Math.random() * window.innerHeight * 0.8);
  }
}

function spawnBalloonOrHeart(initialY = null) {
  const x = Math.random() * window.innerWidth;
  const y = initialY !== null ? initialY : window.innerHeight + 100;
  const isHeart = Math.random() < 0.4; // 40% hearts, 60% balloons

  const colors = ["#ffb7b2", "#ffdac1", "#ffc6ff", "#e8dbfc", "#ffdfba", "#b5e2fa"];
  const selectedColor = colors[Math.floor(Math.random() * colors.length)];

  if (isHeart) {
    particles.push(new Particle({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 1.5,
      vy: -Math.random() * 1.5 - 1.0,
      size: Math.random() * 12 + 10,
      color: "rgba(255, 77, 109, 0.7)",
      shape: "heart",
      fade: 0.002
    }));
  } else {
    particles.push(new Particle({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 1,
      vy: -Math.random() * 1.2 - 0.8,
      size: Math.random() * 20 + 20, // Balloon radius
      balloonColor: selectedColor,
      shape: "balloon",
      fade: 0.001
    }));
  }
}

// 3D Gift Box Clicked
function handleBoxClick() {
  const box = document.getElementById("gift-box-cube");
  const lid = document.getElementById("gift-box-lid");
  
  if (box.classList.contains("opened")) return; // Only trigger once

  // 1. Play Shake Animation
  box.classList.add("shake");

  setTimeout(() => {
    box.classList.remove("shake");
    // 2. Open box (add class for CSS lid fly off)
    box.classList.add("opened");
    lid.classList.add("opened");

    // 3. Explode magic sparkles
    triggerMagicSparkleExplosion();

    // 4. Transition to Photo Gallery
    setTimeout(() => {
      transitionToPhotoGallery();
    }, 1800);
  }, 900);
}

function triggerMagicSparkleExplosion() {
  const rect = document.getElementById("gift-scene-id").getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  // Add 120 sparkle/star particles exploding outwards
  for (let i = 0; i < 120; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 7 + 3;
    particles.push(new Particle({
      x: centerX,
      y: centerY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2, // Slight bias upwards
      size: Math.random() * 10 + 4,
      color: `hsl(${Math.random() * 60 + 35}, 100%, 75%)`, // Gold / orange hues
      shape: Math.random() < 0.5 ? "sparkle" : "circle",
      fade: Math.random() * 0.02 + 0.015,
      gravity: 0.12
    }));
  }
}

// 8. Photo Gallery Slideshow Logic
function transitionToPhotoGallery() {
  showScreen("screen-gallery");
  startGallerySlideshow();
}

function startGallerySlideshow() {
  const slides = document.querySelectorAll(".gallery-slide");
  slides.forEach(s => s.classList.remove("active"));
  
  currentSlideIndex = 0;
  slides[currentSlideIndex].classList.add("active");

  if (slideInterval) clearInterval(slideInterval);
  slideInterval = setInterval(() => {
    showNextSlide();
  }, 3500);
}

function changeSlide(direction) {
  const slides = document.querySelectorAll(".gallery-slide");
  slides[currentSlideIndex].classList.remove("active");

  if (direction === "next") {
    currentSlideIndex = (currentSlideIndex + 1) % slides.length;
  } else {
    currentSlideIndex = (currentSlideIndex - 1 + slides.length) % slides.length;
  }
  slides[currentSlideIndex].classList.add("active");

  // Keep resetting interval so manual clicks don't feel cut off
  if (slideInterval) {
    clearInterval(slideInterval);
    slideInterval = setInterval(() => {
      showNextSlide();
    }, 3500);
  }
}

function showNextSlide() {
  changeSlide("next");
}

function showPrevSlide() {
  changeSlide("prev");
}

// 9. Letter Custom Typewriter Logic
function handleReadLetter() {
  if (slideInterval) clearInterval(slideInterval);
  showScreen("screen-letter");
  
  // Play Chal Mohan Ranga Bgm
  playTrack("Chal Mohan Ranga Bgm Thaman S Love Bgm Ringtone South Bgm Ringtone Tollywood Bgm World - Tollywood Bgm World (128k).mp3", true);
  
  startTypewriterLetter();
}

function startTypewriterLetter() {
  const textContainer = document.getElementById("letter-text-content");
  textContainer.textContent = "";

  const textToType = config.letterText;
  let charIndex = 0;

  if (typewriterTimeout) clearTimeout(typewriterTimeout);

  function typeChar() {
    if (charIndex < textToType.length) {
      textContainer.textContent += textToType.charAt(charIndex);
      charIndex++;

      // Custom delay mapping (periods, commas, returns have longer pauses)
      let delay = 35; // standard typing speed
      const lastChar = textToType.charAt(charIndex - 1);
      if (lastChar === "." || lastChar === "!") delay = 450;
      else if (lastChar === ",") delay = 180;
      else if (lastChar === "\n") delay = 350;

      // Spawn a small light pastel heart/sparkle drifting from the letter
      if (Math.random() < 0.08 && lastChar !== ' ') {
        spawnLetterSparkle();
      }

      typewriterTimeout = setTimeout(typeChar, delay);
    } else {
      // Typewriter finished typing. Reveal the "Celebrate!" button
      document.getElementById("btn-celebrate").style.opacity = "1";
      document.getElementById("btn-celebrate").style.pointerEvents = "all";
      document.querySelector(".cursor-blink").style.animation = "blink 1.2s infinite";
      // Pause track when typewriter completes
      pauseMusic();
    }
  }

  // Pre-hide celebrate button
  document.getElementById("btn-celebrate").style.opacity = "0";
  document.getElementById("btn-celebrate").style.pointerEvents = "none";
  
  typeChar();
}

function spawnLetterSparkle() {
  const card = document.querySelector(".letter-card");
  if (!card) return;
  const rect = card.getBoundingClientRect();
  const x = rect.left + Math.random() * rect.width;
  const y = rect.top + Math.random() * rect.height;

  particles.push(new Particle({
    x: x,
    y: y,
    vx: (Math.random() - 0.5) * 1.0,
    vy: -Math.random() * 0.8 - 0.4,
    size: Math.random() * 6 + 3,
    color: "rgba(255, 182, 193, 0.6)",
    shape: "heart",
    fade: 0.015
  }));
}

// 10. Fireworks Show Logic
function handleStartCelebration() {
  showScreen("screen-celebration");
  
  // Play JOE movie ringtone (whisper of hearts)
  playTrack("JOE movie ringtone (whisper of hearts) - αвιи ѕαjαи (128k).mp3", true);
  
  // Start full-screen canvas fireworks!
  startFireworksShow();

  // Redirect automatically to the final screen after 6 seconds of gorgeous fireworks
  setTimeout(() => {
    stopFireworksShow();
    transitionToFinalScreen();
  }, 6500);
}

function startFireworksShow() {
  if (fireworkSpawnInterval) clearInterval(fireworkSpawnInterval);

  // Spawn firework launch rockets
  fireworkSpawnInterval = setInterval(() => {
    launchFireworkRocket();
  }, 800);

  // Launch initial rockets
  launchFireworkRocket();
  setTimeout(launchFireworkRocket, 300);
}

function launchFireworkRocket() {
  const startX = Math.random() * canvas.width * 0.6 + canvas.width * 0.2;
  const startY = canvas.height + 20;
  const targetY = Math.random() * canvas.height * 0.4 + canvas.height * 0.15;
  const velocity = -Math.sqrt(2 * 0.15 * (startY - targetY)); // physics velocity based on height

  particles.push(new Particle({
    x: startX,
    y: startY,
    vx: (Math.random() - 0.5) * 2,
    vy: velocity,
    size: 4.5,
    color: `hsl(${Math.random() * 360}, 100%, 65%)`,
    shape: "circle",
    gravity: 0.15,
    fade: 0.0, // Rocket does not fade
    spin: 0
  }));

  // Track the rocket position, and explode it when vy hits >= 0
  const rocketIndex = particles.length - 1;
  const launchCheckTimer = setInterval(() => {
    const rocket = particles.find(p => p === particles[rocketIndex]);
    if (!rocket) {
      clearInterval(launchCheckTimer);
      return;
    }

    // Spawn rocket exhaust trail sparkles for realism!
    if (Math.random() < 0.75) {
      particles.push(new Particle({
        x: rocket.x,
        y: rocket.y,
        vx: rocket.vx + (Math.random() - 0.5) * 1.0,
        vy: rocket.vy * 0.1 + Math.random() * 2.0, // drift downwards
        size: Math.random() * 3 + 1,
        color: rocket.color,
        shape: "circle",
        fade: 0.04,
        gravity: 0.04
      }));
    }

    // Check if rocket reached its peak height
    if (rocket.vy >= -1) {
      explodeFirework(rocket.x, rocket.y, rocket.color);
      // Remove rocket from particles
      const idx = particles.indexOf(rocket);
      if (idx > -1) particles.splice(idx, 1);
      clearInterval(launchCheckTimer);
    }
  }, 50);
}

function explodeFirework(x, y, color) {
  // Extract base hue from HSL string or generate a new random base hue
  const baseHue = Math.random() * 360;
  const numSparks = 110; // Denser explosion

  for (let i = 0; i < numSparks; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 6.0 + 2.0;

    // Create a gorgeous radial rainbow wheel burst
    const sparkHue = (baseHue + (angle * 180 / Math.PI)) % 360;

    particles.push(new Particle({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: Math.random() * 4.5 + 2.0,
      color: `hsl(${sparkHue}, 100%, 60%)`, // Vibrant neon saturation and lighting
      shape: "sparkle",
      fade: Math.random() * 0.012 + 0.008, // Slower fade for longer trails
      gravity: 0.06
    }));
  }
}

function stopFireworksShow() {
  if (fireworkSpawnInterval) {
    clearInterval(fireworkSpawnInterval);
    fireworkSpawnInterval = null;
  }
}

function transitionToFinalScreen() {
  showScreen("screen-final");
}

// 11. Extra "Wow" and Replay Handlers
function handleOneLastSurprise() {
  const overlay = document.getElementById("last-surprise-overlay");
  overlay.classList.add("active");

  // Spawn an abundance of floating hearts rising up in the overlay
  triggerOverlayHeartShower();
}

function triggerOverlayHeartShower() {
  const numHearts = 60;
  for (let i = 0; i < numHearts; i++) {
    setTimeout(() => {
      if (!document.getElementById("last-surprise-overlay").classList.contains("active")) return;
      
      const container = document.getElementById("last-surprise-overlay");
      const heart = document.createElement("div");
      heart.className = "floating-element";
      
      const emojis = ["❤️", "💖", "💝", "🌸", "✨", "🌟"];
      heart.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      
      heart.style.left = Math.random() * 95 + "vw";
      heart.style.animationDuration = (Math.random() * 4 + 4) + "s";
      
      container.appendChild(heart);

      // Remove element after animation completes
      setTimeout(() => heart.remove(), 8000);
    }, i * 150);
  }
}

function handleReplay() {
  // Clear any existing timeouts/intervals
  stopWebAudioChimes();
  stopFireworksShow();
  if (balloonSpawnInterval) clearInterval(balloonSpawnInterval);
  if (slideInterval) clearInterval(slideInterval);
  if (typewriterTimeout) clearTimeout(typewriterTimeout);

  particles = [];
  isMusicPlaying = false;
  audioEl.pause();
  audioEl.currentTime = 0;
  document.getElementById("audio-toggle").textContent = "▶";
  document.getElementById("floating-audio-widget").classList.remove("visible");

  // Reset 3D Gift Box state classes
  document.getElementById("gift-box-cube").classList.remove("opened", "shake");
  document.getElementById("gift-box-lid").classList.remove("opened");

  // Redirect to Welcome Screen
  transitionToWelcomeScreen();
}

// 12. 50+ Memory Lane Card Generator and Handlers
function handleOpenMemoryLane() {
  document.getElementById("last-surprise-overlay").classList.remove("active");
  document.getElementById("memory-lane-overlay").classList.add("active");
  // Scroll to top of grid
  document.getElementById("polaroid-grid").scrollTop = 0;
  
  // Play Darling Movie BGM
  playTrack("Darling movie song bgm - LYRICS BGM (128k).mp3", true);
}

function handleCloseMemoryLane() {
  document.getElementById("memory-lane-overlay").classList.remove("active");
  document.getElementById("last-surprise-overlay").classList.add("active");
}

function generateMemoryLaneCards() {
  const grid = document.getElementById("polaroid-grid");
  if (!grid) return;
  grid.innerHTML = ""; // Clear existing content
  
  const totalPics = 55; // Generates 55 cards (50+ pictures from the selvi folder)
  
  // Cute Polaroid memory notes to rotate through
  const messages = [
    "Your beautiful laugh", "Chasing sunsets", "Café study dates", "Warm hot chocolates",
    "Gazing at the night sky", "Under the pink umbrella", "Bright sunshine smiles", 
    "That lovely selfie", "A warm morning coffee", "A walk in the park",
    "Sweet late-night chats", "Tasting yummy cupcakes", "A cozy winter afternoon", 
    "Cheering together", "Endless inside jokes", "Strolling down the beach", 
    "Singing along to music", "Your amazing kind heart"
  ];

  for (let i = 1; i <= totalPics; i++) {
    const card = document.createElement("div");
    card.className = "polaroid-card";
    
    // Set random rotation angles between -6deg and +6deg
    const randRot = (Math.random() * 12 - 6).toFixed(1) + "deg";
    card.style.setProperty("--rand-rot", randRot);
    
    // Staggered load animation delays
    card.style.animationDelay = (i * 0.04) + "s";

    const img = document.createElement("img");
    img.alt = `Memory #${i}`;
    img.loading = "lazy"; // Optimize memory load for 50+ images

    // Load directly from the added selvi/ folder!
    img.src = `selvi/${i}.jpeg`;
    
    // Fallback: If image fails to load, cycle through our 3 generated high-quality assets
    img.onerror = () => {
      const fallbackId = ((i - 1) % 3) + 1;
      img.src = `assets/memory_${fallbackId}.jpg`;
    };

    const caption = document.createElement("p");
    caption.textContent = messages[(i - 1) % messages.length] + ` #${i}`;

    card.appendChild(img);
    card.appendChild(caption);
    grid.appendChild(card);
  }
}
