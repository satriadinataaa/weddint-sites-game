// Album ambience: drifting petals behind the book and a wedding music player.
(() => {
  const motionOK = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Background: petals, bokeh lights, corner blooms ---------- */
  const sky = document.createElement('div');
  sky.className = 'ambience';
  sky.setAttribute('aria-hidden', 'true');
  const petals = innerWidth < 700 ? 12 : 20;
  for (let i = 0; i < petals; i++) {
    const petal = document.createElement('i');
    petal.className = 'petal' + (i % 3 === 0 ? ' gold' : '');
    petal.style.setProperty('--x', (Math.random() * 100).toFixed(1) + 'vw');
    petal.style.setProperty('--sway', (Math.random() * 90 - 45).toFixed(0) + 'px');
    petal.style.setProperty('--size', (8 + Math.random() * 10).toFixed(1) + 'px');
    petal.style.setProperty('--spin', (Math.random() > .5 ? 1 : -1) * (300 + Math.random() * 400) + 'deg');
    petal.style.animationDuration = (14 + Math.random() * 14).toFixed(1) + 's';
    petal.style.animationDelay = (-Math.random() * 28).toFixed(1) + 's';
    sky.append(petal);
  }
  for (let i = 0; i < 7; i++) {
    const light = document.createElement('b');
    light.className = 'bokeh';
    light.style.left = (Math.random() * 100).toFixed(1) + '%';
    light.style.top = (Math.random() * 100).toFixed(1) + '%';
    light.style.setProperty('--d', (60 + Math.random() * 120).toFixed(0) + 'px');
    light.style.animationDelay = (-Math.random() * 12).toFixed(1) + 's';
    sky.append(light);
  }
  const shell = document.getElementById('albumShell');
  shell.prepend(sky);

  // The opening page gets its own veil of petals and twinkling gold sparks.
  const welcomeSky = sky.cloneNode(true);
  welcomeSky.classList.add('intro-sky');
  welcomeSky.querySelectorAll('.bokeh').forEach(b => b.remove());
  for (let i = 0; i < 16; i++) {
    const spark = document.createElement('b');
    spark.className = 'spark';
    spark.style.left = (Math.random() * 100).toFixed(1) + '%';
    spark.style.top = (Math.random() * 70).toFixed(1) + '%';
    spark.style.setProperty('--s', (6 + Math.random() * 10).toFixed(0) + 'px');
    spark.style.animationDelay = (-Math.random() * 4).toFixed(1) + 's';
    spark.style.animationDuration = (2.6 + Math.random() * 2.4).toFixed(1) + 's';
    welcomeSky.append(spark);
  }
  document.querySelector('#welcome .intro-layout').append(welcomeSky);

  /* ---------- Music player ---------- */
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'musicToggle';
  button.className = 'music-toggle';
  button.innerHTML = '<span class="disc" aria-hidden="true"><span></span></span>' +
    '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>';
  document.body.append(button);

  const chip = document.createElement('span');
  chip.className = 'now-playing';
  chip.setAttribute('aria-hidden', 'true');
  button.append(chip);
  let chipTimer;
  // Credits for the song: shown when it starts, and whenever the player is hovered or focused.
  function credits(song) {
    chip.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = '♪ ' + song.title;
    chip.append(title);
    if (song.credit) {
      const credit = document.createElement('small');
      credit.textContent = song.credit;
      chip.append(credit);
    }
  }
  function announce() {
    chip.classList.add('show');
    clearTimeout(chipTimer);
    chipTimer = setTimeout(() => chip.classList.remove('show'), 6500);
  }

  let audio = null;        // HTMLAudioElement when a song file is available
  let synth = null;        // fallback instrumental
  let playing = false;
  let wanted = false;      // the guest's own choice, restored after tab switches
  // The couple's song: the first file found here is played, looping.
  const SONGS = [
    {src:'/assets/beautiful-in-white.mp3', title:'Beautiful in White × Canon in D',
      credit:'Shane Filan · Violin cover oleh Shirley Lee'},
    {src:'/assets/lagu-pernikahan.mp3', title:'Lagu pernikahan'}
  ];
  let song = {title:'Instrumen pernikahan'};
  credits(song);

  function label() {
    button.classList.toggle('playing', playing);
    button.setAttribute('aria-pressed', String(playing));
    const name = song.title + (song.credit ? ' (' + song.credit + ')' : '');
    button.setAttribute('aria-label', (playing ? 'Jeda lagu: ' : 'Putar lagu: ') + name);
  }
  label();

  async function source() {
    if (audio || synth) return;
    for (const candidate of SONGS) {
      try {
        const head = await fetch(candidate.src, {method: 'HEAD'});
        if (head.ok && (head.headers.get('content-type') || '').startsWith('audio')) {
          audio = new Audio(candidate.src);
          audio.loop = true;
          audio.volume = 0;
          song = candidate;
          credits(song);
          return;
        }
      } catch {}
    }
    synth = createSynth();
  }

  function fade(target, ms) {
    const start = audio.volume, t0 = performance.now();
    return new Promise(done => {
      (function tick(now) {
        const k = Math.min(1, (now - t0) / ms);
        audio.volume = start + (target - start) * k;
        k < 1 ? requestAnimationFrame(tick) : done();
      })(t0);
    });
  }

  async function play() {
    await source();
    try {
      if (audio) { await audio.play(); fade(.55, 1800); }
      else synth.start();
      if (!playing) announce();
      playing = true;
    } catch { playing = false; }
    label();
  }
  async function pause() {
    playing = false;
    label();
    if (audio) { await fade(0, 500); if (!playing) audio.pause(); }
    else synth?.stop();
  }

  button.onclick = () => { wanted = !playing; wanted ? play() : pause(); };
  // Entering the album is the guest's first gesture: start the song with it.
  document.getElementById('enterAlbum').addEventListener('click', () => { wanted = true; play(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) pause().then(() => { wanted = true; });
    else if (!document.hidden && wanted && !playing) play();
  });

  /* An original, gentle harp-and-strings instrumental generated in the browser. */
  function createSynth() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass'; tone.frequency.value = 3200;
    // A soft hall made from decaying noise.
    const hall = ctx.createConvolver();
    const len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    hall.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = .42;
    master.connect(tone); tone.connect(ctx.destination);
    tone.connect(hall); hall.connect(wet); wet.connect(ctx.destination);

    const midi = n => 440 * Math.pow(2, (n - 69) / 12);
    // I – vi – IV – V in D major, two bars each, a warm wedding cadence.
    const chords = [[50,57,62,66],[47,54,59,62],[43,50,55,59],[45,52,57,61]];
    const scale = [62,64,66,69,71,74,76,78,81];
    const beat = 60 / 68;

    function pluck(note, when, vel = .22, len = 2.4) {
      const osc = ctx.createOscillator(), osc2 = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'triangle'; osc2.type = 'sine';
      osc.frequency.value = midi(note); osc2.frequency.value = midi(note) * 2.001;
      const g2 = ctx.createGain(); g2.gain.value = .25;
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(vel, when + .012);
      g.gain.exponentialRampToValueAtTime(.0008, when + len);
      osc.connect(g); osc2.connect(g2); g2.connect(g); g.connect(master);
      osc.start(when); osc2.start(when); osc.stop(when + len + .05); osc2.stop(when + len + .05);
    }
    function pad(notes, when, len) {
      notes.forEach(n => {
        const osc = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        osc.type = 'sawtooth'; osc.frequency.value = midi(n - 12); osc.detune.value = Math.random() * 10 - 5;
        f.type = 'lowpass'; f.frequency.value = 700;
        g.gain.setValueAtTime(0, when);
        g.gain.linearRampToValueAtTime(.022, when + 1.4);
        g.gain.setValueAtTime(.022, when + len - 1.2);
        g.gain.linearRampToValueAtTime(0, when + len + .3);
        osc.connect(f); f.connect(g); g.connect(master);
        osc.start(when); osc.stop(when + len + .4);
      });
    }

    let bar = 0, nextTime = 0, timer = null, melodyIdx = 4;
    function scheduleBar(t) {
      const chord = chords[Math.floor(bar / 2) % chords.length];
      if (bar % 2 === 0) pad(chord, t, beat * 8);
      // Rolling arpeggio, harp style.
      const arp = [chord[0], chord[1], chord[2], chord[3], chord[2] + 12, chord[3], chord[2], chord[1]];
      arp.forEach((n, i) => pluck(n, t + i * beat / 2, .09, 2.2));
      // A slow singing melody that steps through the scale.
      for (let b = 0; b < 4; b += (Math.random() < .35 ? 2 : 1)) {
        melodyIdx = Math.max(0, Math.min(scale.length - 1, melodyIdx + [-2,-1,-1,0,1,1,2][Math.floor(Math.random() * 7)]));
        let note = scale[melodyIdx];
        if (b === 0) note = chord.map(c => c + 12).concat(chord.map(c => c + 24)).reduce((a, c) => Math.abs(c - note) < Math.abs(a - note) ? c : a);
        pluck(note, t + b * beat, .2, 3);
      }
      bar++;
    }
    function loop() {
      while (nextTime < ctx.currentTime + 1.2) { scheduleBar(nextTime); nextTime += beat * 4; }
    }
    return {
      start() {
        ctx.resume();
        if (!timer) { nextTime = ctx.currentTime + .1; loop(); timer = setInterval(loop, 300); }
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(.8, ctx.currentTime + 2);
      },
      stop() {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(0, ctx.currentTime + .5);
        setTimeout(() => { if (!playing) { clearInterval(timer); timer = null; ctx.suspend(); } }, 600);
      }
    };
  }

  /* A shower of petals and gold flakes whenever a celebration dialog opens. */
  function celebrate(dialog) {
    if (!motionOK) return;
    const box = dialog.getBoundingClientRect();
    const layer = document.createElement('div');
    layer.className = 'confetti';
    layer.setAttribute('aria-hidden', 'true');
    dialog.append(layer);
    const colors = ['#f6b7c0','#c9566e','#fff1c9','#e2b468','#ffe6b3'];
    for (let i = 0; i < 46; i++) {
      const bit = document.createElement('i');
      const angle = Math.random() * Math.PI * 2, reach = 90 + Math.random() * 170;
      bit.style.background = colors[i % colors.length];
      bit.style.left = '50%';
      bit.style.top = Math.min(160, box.height * .3) + 'px';
      if (i % 3) bit.style.borderRadius = '80% 0 80% 0';
      layer.append(bit);
      bit.animate([
        {transform:'translate(-50%,-50%) scale(.3) rotate(0)', opacity:1},
        {transform:'translate(calc(-50% + ' + Math.cos(angle) * reach + 'px), calc(-50% + ' + (Math.sin(angle) * reach - 40) + 'px)) scale(1) rotate(' + (Math.random() * 540) + 'deg)', opacity:1, offset:.45},
        {transform:'translate(calc(-50% + ' + Math.cos(angle) * reach * 1.15 + 'px), calc(-50% + ' + (Math.sin(angle) * reach + 160) + 'px)) scale(.8) rotate(' + (Math.random() * 900) + 'deg)', opacity:0}
      ], {duration:1600 + Math.random() * 900, delay:Math.random() * 180, easing:'cubic-bezier(.15,.7,.4,1)', fill:'forwards'});
    }
    setTimeout(() => layer.remove(), 3000);
  }
  document.querySelectorAll('.award-dialog').forEach(dialog => {
    new MutationObserver(() => { if (dialog.open) celebrate(dialog); }).observe(dialog, {attributes:true, attributeFilter:['open']});
  });

  if (!motionOK) document.querySelectorAll('.ambience').forEach(layer => layer.classList.add('still'));
})();
