(() => {
  const runway = document.getElementById('pet-runway');
  const pet = document.getElementById('ceobe-pet');
  const idleVideo = document.getElementById('ceobe-animation');
  const walkVideo = document.getElementById('ceobe-walk');
  const toggle = document.getElementById('motion-toggle');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

  let paused = motionPreference.matches;
  let inView = false;
  let frame = null;
  let lastTime = null;
  let position;
  let rightEdge = 0;
  let strideSpeed = 1;
  let direction = 1;
  let speed = 0;
  let rest = 220;
  let turnPending = false;
  let hop = 0;
  let pose = null;

  function setPose(next) {
    if (pose === next) return;
    pose = next;
    const walking = next === 'walk';
    pet.classList.toggle('is-walking', walking);
    pet.dataset.motion = walking ? 'still' : next;

    if (next === 'idle' || next === 'hop') idleVideo.play().catch(() => {});
    else idleVideo.pause();

    if (!walking || !walkVideo || walkVideo.error) {
      walkVideo?.pause();
      return;
    }

    walkVideo.play().then(() => {
      if (pose === 'walk' && !walkVideo.paused) pet.dataset.motion = 'walk';
    }).catch(() => {});
  }

  function moveTo(x) {
    position = Math.min(rightEdge, Math.max(0, x));
    pet.style.setProperty('--pet-x', `${position.toFixed(2)}px`);
  }

  function measureRunway() {
    const width = pet.offsetWidth;
    rightEdge = Math.max(0, runway.clientWidth - width);
    // Measure the on-screen speed of the planted foot in the source walk cycle.
    strideSpeed = Math.max(1, width * 0.77);
    moveTo(position ?? rightEdge * 0.22);
    if (rightEdge === 0 && pose === 'walk') {
      speed = 0;
      setPose('idle');
    }
  }

  function plantAtEdge() {
    moveTo(direction > 0 ? rightEdge : 0);
    speed = 0;
    rest = 570;
    turnPending = true;
    setPose('plant');
  }

  function walk(elapsed) {
    const remaining = direction > 0 ? rightEdge - position : position;
    if (remaining <= 0.4) {
      plantAtEdge();
      return;
    }

    const seconds = elapsed / 1000;
    const cruising = Math.min(strideSpeed * 1.12, Math.max(42, rightEdge * 0.105));
    const braking = 190;
    const target = Math.min(cruising, Math.sqrt(2 * braking * remaining));
    const nextSpeed = Math.min(target, speed + braking * seconds);
    moveTo(position + (speed + nextSpeed) * 0.5 * seconds * direction);
    speed = nextSpeed;
    setPose('walk');

    if (walkVideo && !walkVideo.error) {
      const rate = Math.max(0.35, speed / strideSpeed);
      if (Math.abs(rate - walkVideo.playbackRate) >= 0.04) walkVideo.playbackRate = rate;
    }
  }

  function tick(now) {
    const elapsed = lastTime === null ? 0 : Math.min(50, now - lastTime);
    lastTime = now;

    if (hop > 0) {
      hop -= elapsed;
      if (hop <= 0) {
        pet.classList.remove('is-hopping');
        setPose(rest > 0 && turnPending ? 'plant' : 'idle');
      }
    } else if (rest > 0) {
      rest -= elapsed;
      if (turnPending && rest <= 245) {
        direction *= -1;
        pet.dataset.direction = direction > 0 ? 'right' : 'left';
        turnPending = false;
      }
    } else if (rightEdge > 0) {
      walk(elapsed);
    }

    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    if (!paused && inView && !document.hidden) {
      if (frame !== null) return;
      frame = requestAnimationFrame(tick);
      if (rest > 0 || rightEdge === 0) setPose(turnPending ? 'plant' : 'idle');
      return;
    }

    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastTime = null;
    hop = 0;
    speed = 0;
    pet.classList.remove('is-hopping');
    setPose('still');
  }

  function updatePauseState() {
    toggle.textContent = paused ? '唤醒小刻' : '暂停小刻';
    syncMotion();
  }

  pet.dataset.direction = 'right';
  measureRunway();
  toggle.disabled = false;
  updatePauseState();

  toggle.addEventListener('click', () => {
    paused = !paused;
    updatePauseState();
  });

  pet.addEventListener('click', () => {
    if (frame === null || hop > 0) return;
    speed = 0;
    setPose('hop');
    pet.classList.add('is-hopping');
    hop = 560;
  });

  walkVideo?.addEventListener('error', () => {
    if (pose === 'walk') pet.dataset.motion = 'still';
  });

  motionPreference.addEventListener('change', (event) => {
    paused = event.matches;
    updatePauseState();
  });

  document.addEventListener('visibilitychange', syncMotion);
  const resizeObserver = new ResizeObserver(measureRunway);
  resizeObserver.observe(runway);
  resizeObserver.observe(pet);

  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncMotion();
  }).observe(runway);
})();
