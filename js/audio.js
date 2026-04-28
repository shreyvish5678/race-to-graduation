(function () {
  const RTG = (window.RTG = window.RTG || {});

  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  let ambientOsc = null;
  let ambientGain = null;

  document.addEventListener(
    "click",
    () => {
      if (audioCtx.state !== "running") {
        audioCtx.resume();
      }
    },
    { once: true }
  );

  function now() {
    return audioCtx.currentTime;
  }

  function envelope(gain, start, attack, decay, peak, endValue) {
    gain.gain.cancelScheduledValues(start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, endValue), start + attack + decay);
  }

  function createOscillator(type, frequency, startTime, duration, peak, destination) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, startTime);
    envelope(gain, startTime, 0.01, duration, peak, 0.0001);
    osc.connect(gain);
    gain.connect(destination || audioCtx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
    return { osc, gain };
  }

  function createNoise(duration, peak, filterType, filterStart, filterEnd) {
    const bufferSize = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = audioCtx.createBufferSource();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();
    const start = now();

    source.buffer = buffer;
    filter.type = filterType || "lowpass";
    filter.frequency.setValueAtTime(filterStart || 1000, start);
    if (filterEnd) {
      filter.frequency.exponentialRampToValueAtTime(filterEnd, start + duration);
    }

    envelope(gain, start, 0.005, duration, peak, 0.0001);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    source.start(start);
    source.stop(start + duration + 0.05);
  }

  function playHop() {
    createOscillator("triangle", 400, now(), 0.08, 0.06);
  }

  function playLand() {
    createNoise(0.08, 0.05, "lowpass", 500, 180);
    createOscillator("sine", 200, now(), 0.15, 0.1);
  }

  function playDiceRoll() {
    const start = now();
    createNoise(0.6, 0.045, "bandpass", 1200, 300);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(160, start);
    osc.frequency.linearRampToValueAtTime(260, start + 0.24);
    osc.frequency.linearRampToValueAtTime(120, start + 0.6);
    envelope(gain, start, 0.01, 0.6, 0.035, 0.0001);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + 0.65);
  }

  function playSuccess() {
    const freqs = [261.63, 329.63, 392];
    freqs.forEach((freq, index) => {
      createOscillator("sine", freq, now() + index * 0.12, 0.12, 0.08);
    });
  }

  function playFail() {
    const start = now();
    const waveshaper = audioCtx.createWaveShaper();
    const gain = audioCtx.createGain();
    const curve = new Float32Array(256);
    for (let i = 0; i < curve.length; i += 1) {
      const x = (i * 2) / 255 - 1;
      curve[i] = Math.tanh(3 * x);
    }
    waveshaper.curve = curve;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.08, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
    [196, 146.83].forEach((freq, index) => {
      const osc = audioCtx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, start + index * 0.15);
      osc.connect(waveshaper);
      osc.start(start + index * 0.15);
      osc.stop(start + index * 0.15 + 0.2);
    });
    waveshaper.connect(gain);
    gain.connect(audioCtx.destination);
  }

  function playCardDraw() {
    createNoise(0.2, 0.04, "bandpass", 800, 200);
  }

  function playCardPlay() {
    const start = now();
    createOscillator("sine", 150, start, 0.3, 0.09);
    createNoise(0.12, 0.03, "lowpass", 700, 250);
  }

  function playFinalsRoll() {
    for (let i = 0; i < 7; i += 1) {
      setTimeout(() => createNoise(0.04, 0.028, "bandpass", 1200 - i * 100, 300), i * 55);
    }
  }

  function playGraduation() {
    const freqs = [261.63, 329.63, 392, 523.25];
    const start = now();
    freqs.forEach((freq, index) => {
      createOscillator("sine", freq, start + index * 0.2, 0.2, 0.08);
    });
    [261.63, 329.63, 392].forEach((freq) => {
      createOscillator("triangle", freq, start + 0.15, 0.8, 0.03);
    });
  }

  function playAmbient() {
    if (ambientOsc) return;
    ambientOsc = audioCtx.createOscillator();
    ambientGain = audioCtx.createGain();
    ambientOsc.type = "sine";
    ambientOsc.frequency.setValueAtTime(40, now());
    ambientGain.gain.setValueAtTime(0.05, now());
    ambientOsc.connect(ambientGain);
    ambientGain.connect(audioCtx.destination);
    ambientOsc.start();
  }

  function stopAmbient() {
    if (!ambientOsc) return;
    ambientGain.gain.exponentialRampToValueAtTime(0.0001, now() + 0.2);
    ambientOsc.stop(now() + 0.25);
    ambientOsc = null;
    ambientGain = null;
  }

  RTG.audio = {
    audioCtx,
    playHop,
    playLand,
    playDiceRoll,
    playSuccess,
    playFail,
    playCardDraw,
    playCardPlay,
    playFinalsRoll,
    playGraduation,
    playAmbient,
    stopAmbient,
  };
})();
