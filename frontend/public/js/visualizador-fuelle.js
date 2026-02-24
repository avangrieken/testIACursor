/**
 * Visualizador de Fuelle: al reproducir el audio, el fuelle se anima
 * según los graves (AnalyserNode). Bucle único que no se detiene durante la reproducción.
 */
(function () {
  var audio = document.getElementById('audio-fuelle');
  var fuelle = document.getElementById('fuelle');
  var labelEl = document.getElementById('audio-fuelle-label');
  if (!audio || !fuelle) return;

  var defaultLabel = (typeof window.AUDIO_FUELLE_LABEL !== 'undefined') ? window.AUDIO_FUELLE_LABEL : '';
  var fallbackUrl = (typeof window.AUDIO_FUELLE_FALLBACK_URL !== 'undefined')
    ? window.AUDIO_FUELLE_FALLBACK_URL
    : 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';

  function nameFromSrc(src) {
    if (!src) return defaultLabel || 'Audio';
    try {
      var path = (src.indexOf('://') >= 0 ? new URL(src).pathname : src).split('/').pop() || '';
      if (path) return path.replace(/\.(mp3|wav|ogg|m4a)$/i, '');
      return defaultLabel || 'Audio';
    } catch (_) { return defaultLabel || 'Audio'; }
  }

  function updateLabel() {
    if (!labelEl) return;
    var s = audio.src || '';
    if (s.indexOf('soundhelix') >= 0) {
      labelEl.textContent = 'SoundHelix (audio de respaldo)';
    } else {
      labelEl.textContent = defaultLabel || nameFromSrc(s) || 'Audio';
    }
  }

  if (labelEl) updateLabel();

  audio.addEventListener('error', function onError() {
    if (audio.src && audio.src.indexOf('soundhelix') === -1 && fallbackUrl) {
      audio.src = fallbackUrl;
      audio.removeEventListener('error', onError);
      updateLabel();
    }
  });

  var ctx = new (window.AudioContext || window.webkitAudioContext)();
  var src = ctx.createMediaElementSource(audio);
  var analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.35;
  analyser.minDecibels = -75;
  analyser.maxDecibels = -15;
  src.connect(analyser);
  analyser.connect(ctx.destination);

  var dataArray = new Uint8Array(analyser.frequencyBinCount);
  var BASS_BINS = 24;
  var MIN_SCALE = 0.45;
  var MAX_SCALE = 1.95;
  var lastScale = 1;
  var loopActive = true;

  function tick() {
    if (!loopActive) return;
    var playing = !audio.paused && !audio.ended;
    if (playing) {
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      if (ctx.state === 'running') {
        analyser.getByteFrequencyData(dataArray);
        var sum = 0;
        for (var i = 0; i < BASS_BINS; i++) sum += dataArray[i];
        var avg = sum / BASS_BINS;
        var normalized = Math.min(1, avg / 45);
        var scaleX = MIN_SCALE + normalized * (MAX_SCALE - MIN_SCALE);
        lastScale = 0.4 * scaleX + 0.6 * lastScale;
        fuelle.style.transform = 'scaleX(' + lastScale.toFixed(3) + ')';
      }
    } else {
      lastScale = 0.7 * lastScale + 0.3 * 1;
      fuelle.style.transform = 'scaleX(' + lastScale.toFixed(3) + ')';
    }
    requestAnimationFrame(tick);
  }

  ctx.addEventListener('statechange', function () {
    if (ctx.state === 'suspended' && !audio.paused) {
      ctx.resume();
    }
  });

  audio.addEventListener('play', function () {
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
  });

  audio.addEventListener('pause', function () {
    fuelle.style.transform = 'scaleX(1)';
    lastScale = 1;
  });
  audio.addEventListener('ended', function () {
    fuelle.style.transform = 'scaleX(1)';
    lastScale = 1;
  });

  var container = document.getElementById('visualizador-fuelle-mount');
  if (container) {
    container.addEventListener('click', function once() {
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      container.removeEventListener('click', once);
    }, { once: true });
  }

  requestAnimationFrame(tick);
})();
