const $ = s => document.querySelector(s);
let playerId = null;
let audioCtx = null, soundEnabled = true, introTimer = null, introSeconds = 12, youtubePlayer = null, youtubeReady = false, opened = false, userInteracted = false;

// YouTube background music. The player is kept off-screen (not shown in the form).
window.onYouTubeIframeAPIReady = function () {
  let musicBox = document.getElementById('youtubePlayer');
  if (!musicBox) {
    musicBox = document.createElement('div');
    musicBox.id = 'youtubePlayer';
    document.body.appendChild(musicBox);
  }

  // YouTube needs a usable viewport; keep it off-screen rather than 1x1.
  Object.assign(musicBox.style, {
    position: 'fixed', left: '-10000px', top: '0',
    width: '200px', height: '200px', opacity: '0.01',
    pointerEvents: 'none'
  });

  youtubePlayer = new YT.Player('youtubePlayer', {
    width: '200', height: '200', videoId: 'MlMY4s4eOVY',
    playerVars: { autoplay: 1, controls: 0, playsinline: 1, rel: 0, mute: 0 },
    events: {
      onReady: () => {
        youtubeReady = true;
        try {
          youtubePlayer.setVolume(45);
          if (soundEnabled) {
            youtubePlayer.playVideo();
            if (userInteracted) youtubePlayer.unMute();
            else youtubePlayer.unMute(); // Try audible autoplay immediately; the browser may still block it.
          }
        } catch (_) {}
      },
      onAutoplayBlocked: () => {
        // Fallback: start muted (allowed by most browsers), then enable sound on the first page interaction.
        try { youtubePlayer.mute(); youtubePlayer.playVideo(); } catch (_) {}
        const button = document.getElementById('soundToggle');
        if (button) button.textContent = '🔊 ÂM THANH SẼ BẬT KHI BẠN TƯƠNG TÁC';
      }
    }
  });
};

function unlockMusicOnFirstInteraction() {
  if (userInteracted) return;
  userInteracted = true;
  if (!soundEnabled || !youtubeReady || !youtubePlayer) return;
  try { youtubePlayer.unMute(); youtubePlayer.setVolume(45); youtubePlayer.playVideo(); } catch (_) {}
}
['pointerdown', 'keydown', 'touchstart'].forEach(type => {
  document.addEventListener(type, unlockMusicOnFirstInteraction, { once: true, passive: true });
});
function getAudioContext() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  if (!audioCtx) audioCtx = new C();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function tone(freq, start, duration, type = 'sine', volume = .04) {
  if (!audioCtx || !soundEnabled) return;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(.0001, start);
  g.gain.exponentialRampToValueAtTime(volume, start + .018);
  g.gain.exponentialRampToValueAtTime(.0001, start + duration);
  o.connect(g); g.connect(audioCtx.destination); o.start(start); o.stop(start + duration + .03);
}
function playMusic() {
  if (!soundEnabled || !youtubeReady || !youtubePlayer) return;
  try { youtubePlayer.unMute(); youtubePlayer.setVolume(45); youtubePlayer.playVideo(); } catch (_) {}
}
function stopMusic() {
  if (!youtubeReady || !youtubePlayer) return;
  try { youtubePlayer.pauseVideo(); } catch (_) {}
}
function fireworkSound() {
  if (!soundEnabled) return;
  const c = getAudioContext(); if (!c) return;
  const now = c.currentTime;
  // A soft airy launch followed by bright, short sparkles (not a loud real explosion).
  const length = Math.floor(c.sampleRate * .32), buffer = c.createBuffer(1, length, c.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
  const source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
  source.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = 1050; filter.Q.value = .65;
  gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.16, now + .025); gain.gain.exponentialRampToValueAtTime(.0001, now + .3);
  source.connect(filter); filter.connect(gain); gain.connect(c.destination); source.start(now);
  [783.99, 987.77, 1174.66, 1567.98, 1318.51].forEach((n, i) => tone(n, now + .12 + i * .09, .55, 'sine', .045));
}
function envelopeSound() {
  if (!soundEnabled) return;
  const c = getAudioContext(); if (!c) return;
  const t = c.currentTime, b = c.createBuffer(1, Math.floor(c.sampleRate * .24), c.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = .7;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .025); g.gain.exponentialRampToValueAtTime(.0001, t + .23);
  s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + .25);
  tone(987.77, t + .16, .45, 'sine', .045);
}
function rewardSound() {
  if (!soundEnabled) return;
  const c = getAudioContext(); if (!c) return;
  const t = c.currentTime + .02;
  [783.99, 987.77, 1174.66].forEach((n, i) => tone(n, t + i * .11, .55, 'sine', .055));
}
function setSound(on) {
  soundEnabled = on;
  const b = $('#soundToggle');
  b.textContent = on ? '🔊 TẮT ÂM THANH' : '🔇 BẬT ÂM THANH';
  b.setAttribute('aria-pressed', String(on));
  if (on) { getAudioContext(); if (youtubeReady) playMusic(); }
  else { stopMusic(); }
}
$('#soundToggle').addEventListener('click', () => setSound(!soundEnabled));
async function api(url, options = {}) {
  const r = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Có lỗi xảy ra.');
  return data;
}
async function loadConfig() {
  try {
    const c = await api('/api/config');
    $('#shop').textContent = c.shopName + ' chúc bạn năm mới an khang!';
    $('#count').textContent = `Đã có ${c.count}/${c.max} lượt đăng ký`;
  } catch (_) { $('#count').textContent = 'Máy chủ chưa sẵn sàng'; }
}
function showIntro() {
  stopMusic();
  fireworkSound();
  $('#register').classList.add('hidden');
  $('#intro').classList.remove('hidden');
  introSeconds = 12;
  $('#introCountdown').textContent = `Video chúc Tết · Tự chuyển sau ${introSeconds} giây`;
  introTimer = setInterval(() => {
    introSeconds--;
    if (introSeconds > 0) $('#introCountdown').textContent = `Video chúc Tết · Tự chuyển sau ${introSeconds} giây`;
    else showEnvelopes();
  }, 1000);
}
function showEnvelopes() {
  if ($('#intro').classList.contains('hidden')) return;
  clearInterval(introTimer); introTimer = null;
  $('#intro').classList.add('hidden');
  $('#envelope').classList.remove('hidden');
}
$('#skipIntro').addEventListener('click', showEnvelopes);
function renderEnvelopes() {
  const grid = $('#envelopeGrid');
  grid.innerHTML = '';
  for (let i = 1; i <= 20; i++) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'envelope-choice';
    button.innerHTML = `<span class="envelope-icon">🧧</span><span class="envelope-number">${String(i).padStart(2, '0')}</span>`;
    button.setAttribute('aria-label', `Chọn bao lì xì số ${i}`);
    button.addEventListener('click', openSelectedEnvelope);
    grid.appendChild(button);
  }
}
async function openSelectedEnvelope(event) {
  if (opened) return;
  opened = true;
  const buttons = [...document.querySelectorAll('.envelope-choice')];
  buttons.forEach(button => { button.disabled = true; button.classList.add('dimmed'); });
  const chosen = event.currentTarget;
  chosen.classList.remove('dimmed'); chosen.classList.add('chosen');
  if (soundEnabled) { getAudioContext(); envelopeSound(); }
  try {
    const d = await api('/api/open', { method: 'POST', body: JSON.stringify({ id: playerId }) });
    $('#envelope').classList.add('hidden'); $('#result').classList.remove('hidden');
    $('#prize').textContent = d.prize.name; $('#detail').textContent = d.prize.detail;
    rewardSound();
  } catch (e) {
    alert(e.message); opened = false;
    buttons.forEach(button => { button.disabled = false; button.classList.remove('dimmed', 'chosen'); });
  }
}
$('#join').addEventListener('click', async () => {
  // Background music is started as soon as the page/player loads; this click is not required to start it.
  const username = $('#username').value.trim();
  if (!username) { alert('Nhập Discord username trước nha!'); return; }
  const b = $('#join'); b.disabled = true; b.textContent = 'ĐANG ĐĂNG KÝ...';
  try {
    const d = await api('/api/register', { method: 'POST', body: JSON.stringify({ discordName: username }) });
    playerId = d.id; showIntro();
  } catch (e) { alert(e.message); b.disabled = false; b.textContent = 'ĐĂNG KÝ NHẬN LÌ XÌ'; }
});
$('#finish').addEventListener('click', () => location.reload());
renderEnvelopes();
$('#soundToggle').textContent = '🔊 TẮT ÂM THANH';
$('#soundToggle').setAttribute('aria-pressed', 'true');
loadConfig();
