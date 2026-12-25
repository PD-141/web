(function (App) {
  const { $, storage } = App;
  const cfg = App.config.music;
  const keys = App.config.storage;
  const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
  const SKIP_SECONDS = 10;
  const BARS = 7;
  const WAVE_WIDTH = 38;
  const WAVE_HEIGHT = 18;
  const extensionPattern = new RegExp(`\\.(${cfg.extensions.join("|")})$`, "i");

  const audio = new Audio();
  audio.preload = "auto";
  audio.setAttribute("playsinline", "");

  const waveOn = cfg.wave === "on";
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  // File âm thanh trống, dùng để "mở khóa" trình phát ngay trong lần chạm đầu tiên
  const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

  const el = {};
  const state = {
    tracks: [],
    index: -1,
    speedIndex: 1,
    defaultFile: null,
    awaitingGesture: false,
    seeking: false,
    errors: 0,
    tracksUnavailable: false,
    mode: "idle",
    ready: Promise.resolve(),
    pointerType: "mouse",
    closeTimer: 0,
    levels: new Array(BARS).fill(0)
  };

  let audioContext = null;
  let analyser = null;
  let frequencies = null;
  let waveCtx = null;

  const normalize = (text) =>
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/[_-]+/g, " ")
      .toLowerCase();

  const titleOf = (file) =>
    file
      .replace(/\.[^.]+$/, "")
      .replace(/_+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const shuffle = (items) => {
    const list = items.slice();
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };

  const formatTime = (seconds) => {
    if (!Number.isFinite(seconds)) return "0:00";
    const total = Math.floor(seconds);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
  };

  function sortFiles(files) {
    return files.slice().sort((a, b) => a.localeCompare(b, "vi"));
  }

  // randomStart = "on": chọn ngẫu nhiên 1 bài trong defaultOrder đứng đầu hàng chờ,
  // các bài còn lại giữ nguyên thứ tự. randomStart = "off": dùng đúng thứ tự defaultOrder.
  function pickRandomStart(head) {
    const enabled = String(cfg.randomStart).toLowerCase() === "on";
    if (!enabled || head.length < 2) return head;

    const pick = head[Math.floor(Math.random() * head.length)];
    return [pick, ...head.filter((file) => file !== pick)];
  }

  function buildQueue(files) {
    let head = cfg.defaultOrder
      .map((keyword) => files.find((file) => normalize(file).includes(normalize(keyword))))
      .filter(Boolean);

    head = pickRandomStart(head);

    if (state.defaultFile && files.includes(state.defaultFile)) {
      head = [state.defaultFile, ...head.filter((file) => file !== state.defaultFile)];
    }

    return [...head, ...shuffle(files.filter((file) => !head.includes(file)))];
  }

  async function fetchFromApi() {
    const response = await fetch(cfg.api, { cache: "no-store" });
    if (!response.ok) throw new Error("api");
    const data = await response.json();
    if (!Array.isArray(data.files)) throw new Error("invalid music api response");
    return data.files;
  }

  async function fetchFromListing() {
    const response = await fetch(`${cfg.folder}/`, { cache: "no-store" });
    if (!response.ok) throw new Error("listing");
    const html = await response.text();
    const doc = new DOMParser().parseFromString(html, "text/html");

    return Array.from(doc.querySelectorAll("a[href]"))
      .map((anchor) => anchor.getAttribute("href").split("?")[0].split("/").pop())
      .filter(Boolean)
      .map((name) => decodeURIComponent(name))
      .filter((name) => extensionPattern.test(name));
  }

  async function fetchFiles() {
    try {
      const files = await fetchFromApi();
      state.tracksUnavailable = false;
      return files;
    } catch (error) {
      try {
        const files = await fetchFromListing();
        state.tracksUnavailable = false;
        return files;
      } catch (listingError) {
        state.tracksUnavailable = true;
        return [];
      }
    }
  }

  function setIcon(button, name) {
    button.innerHTML = App.icons[name];
  }

  function updateVolumeIcon() {
    const silent = audio.muted || audio.volume === 0;
    setIcon(el.btnVolume, silent ? "mute" : "volume");
  }

  function updateMeta() {
    const file = state.tracks[state.index];

    if (!file) {
      el.title.textContent = "Chưa có bài hát";
      el.status.textContent = "Thêm file vào thư mục ms";
      return;
    }

    const mode = audio.paused ? "Tạm dừng" : "Đang phát";
    el.title.textContent = titleOf(file);
    el.status.textContent = `${mode} · ${state.index + 1}/${state.tracks.length}`;
  }

  function updatePlayState() {
    const playing = !audio.paused;
    setIcon(el.btnPlay, playing ? "pause" : "play");
    updateMeta();
  }

  function updateProgress() {
    const duration = audio.duration;
    el.current.textContent = formatTime(audio.currentTime);
    el.duration.textContent = formatTime(duration);
    if (state.seeking || !Number.isFinite(duration) || duration === 0) return;
    el.seek.value = String(Math.round((audio.currentTime / duration) * 1000));
  }

  function renderList() {
    el.tracks.textContent = "";

    if (state.tracks.length === 0) {
      const empty = document.createElement("li");
      empty.className = "player__empty";
      empty.textContent = state.tracksUnavailable
        ? "Không tải được nhạc. Hãy chạy website bằng node server.js."
        : "Chưa có bài hát nào trong thư mục ms.";
      el.tracks.appendChild(empty);
      return;
    }

    state.tracks.forEach((file, index) => {
      const row = document.createElement("li");
      row.className = "player__track-row";
      row.classList.toggle("is-current", index === state.index);

      const track = document.createElement("button");
      track.type = "button";
      track.className = "player__track";
      track.dataset.index = String(index);
      track.textContent = titleOf(file);
      track.title = titleOf(file);

      const mark = document.createElement("button");
      const active = file === state.defaultFile;
      mark.type = "button";
      mark.className = "player__default";
      mark.classList.toggle("is-active", active);
      mark.dataset.file = file;
      mark.textContent = active ? "Mặc định ✓" : "Mặc định";

      row.append(track, mark);
      el.tracks.appendChild(row);
    });
  }

  async function play() {
    if (state.index < 0 && state.mode !== "intro") return;
    try {
      await audio.play();
      state.awaitingGesture = false;
    } catch (error) {
      if (error && error.name === "NotAllowedError") {
        state.awaitingGesture = true;
        showHint(true);
      }
    }
  }

  function loadTrack(index, autoplay) {
    if (state.tracks.length === 0) return;

    state.index = (index + state.tracks.length) % state.tracks.length;
    audio.src = `${cfg.folder}/${encodeURIComponent(state.tracks[state.index])}`;
    updateMeta();
    renderList();
    updateProgress();
    if (autoplay) play();
  }

  function nextTrack() {
    loadTrack(state.index + 1, true);
  }

  function previousTrack() {
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    loadTrack(state.index - 1, true);
  }

  function togglePlay() {
    if (state.index < 0) return;
    if (audio.paused) {
      play();
    } else {
      audio.pause();
    }
  }

  function skip(seconds) {
    const duration = Number.isFinite(audio.duration) ? audio.duration : Infinity;
    audio.currentTime = Math.min(Math.max(audio.currentTime + seconds, 0), duration);
  }

  function cycleSpeed() {
    state.speedIndex = (state.speedIndex + 1) % SPEEDS.length;
    const rate = SPEEDS[state.speedIndex];
    audio.defaultPlaybackRate = rate;
    audio.playbackRate = rate;
    el.btnSpeed.textContent = `${rate}x`;
  }

  function applyVolume(value) {
    audio.volume = value / 100;
    if (value > 0) audio.muted = false;
    storage.set(keys.volume, String(value));
    updateVolumeIcon();
  }

  function toggleMute() {
    audio.muted = !audio.muted;
    updateVolumeIcon();
  }

  function setDefault(file) {
    state.defaultFile = file;
    storage.set(keys.defaultTrack, file);
    renderList();
  }

  function handleError() {
    if (state.mode !== "playlist") return;
    state.errors += 1;
    if (state.errors < state.tracks.length) {
      setTimeout(nextTrack, 400);
    } else {
      el.status.textContent = "Không phát được bài hát";
    }
  }

  async function refreshTracks() {
    const files = await fetchFiles();
    if (state.tracksUnavailable) {
      renderList();
      return;
    }

    const known = new Set(state.tracks);
    const unchanged = files.length === known.size && files.every((file) => known.has(file));
    if (unchanged || (files.length === 0 && state.tracks.length > 0)) return;

    const current = state.tracks[state.index];
    const kept = state.tracks.filter((file) => files.includes(file));
    const added = sortFiles(files.filter((file) => !known.has(file)));
    state.tracks = [...kept, ...added];

    const position = state.tracks.indexOf(current);
    if (position !== -1) {
      state.index = position;
      updateMeta();
    } else if (state.tracks.length > 0) {
      loadTrack(0, state.mode === "playlist" && !audio.paused);
    } else {
      state.index = -1;
      updateMeta();
    }
    renderList();
  }

  function ensureAnalyser() {
    if (analyser || !/^https?:$/.test(window.location.protocol)) return;
    // Sóng nhạc tắt, hoặc đang dùng điện thoại: để âm thanh phát thẳng, không qua Web Audio
    if (!waveOn || isTouch) return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      audioContext = new AudioContextClass();
      const source = audioContext.createMediaElementSource(audio);
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.75;
      source.connect(analyser);
      analyser.connect(audioContext.destination);
      frequencies = new Uint8Array(analyser.frequencyBinCount);
    } catch (error) {
      analyser = null;
    }

    if (audioContext && audioContext.state === "suspended") audioContext.resume();
  }

  function showHint(visible) {
    if (!isTouch) return;
    let hint = document.querySelector(".player-hint");
    if (!hint) {
      if (!visible) return;
      hint = document.createElement("div");
      hint.className = "player-hint";
      hint.textContent = "Chạm vào màn hình để bật nhạc";
      document.body.appendChild(hint);
    }
    hint.hidden = !visible;
  }

  // Điện thoại chỉ cho phát tiếng khi lệnh play() nằm trong thao tác chạm "thật":
  // touchend / pointerup / click (touchstart và pointerdown khi chạm không được tính)
  function unlockOnGesture() {
    const events = ["pointerup", "touchend", "click", "keydown"];
    let primed = false;

    function unlock(event) {
      ensureAnalyser();
      // Nút phát có xử lý riêng, tránh phát rồi lại dừng ngay
      if (el.btnPlay.contains(event.target)) return;

      if (state.awaitingGesture) {
        play();
      } else if (!primed && !audio.src) {
        primed = true;
        audio.src = SILENCE;
        audio.play().catch(() => {
          primed = false;
        });
      }
    }

    events.forEach((type) => window.addEventListener(type, unlock, { capture: true, passive: true }));
    audio.addEventListener("playing", () => {
      state.awaitingGesture = false;
      showHint(false);
    });
  }

  function readLevels(now) {
    const targets = new Array(BARS).fill(0);

    if (!audio.paused && analyser) {
      analyser.getByteFrequencyData(frequencies);
      const group = 3;
      for (let i = 0; i < BARS; i += 1) {
        let sum = 0;
        for (let j = 0; j < group; j += 1) sum += frequencies[i * group + j];
        targets[i] = Math.min(1, (sum / group / 255) * 1.35);
      }
    } else if (!audio.paused) {
      for (let i = 0; i < BARS; i += 1) {
        targets[i] = 0.25 + 0.55 * Math.abs(Math.sin(now / 230 + i * 1.3));
      }
    }

    state.levels = state.levels.map((level, i) => level + (targets[i] - level) * 0.35);
  }

  function drawWave(now) {
    readLevels(now);

    waveCtx.clearRect(0, 0, WAVE_WIDTH, WAVE_HEIGHT);
    waveCtx.lineWidth = 3.6;
    waveCtx.lineCap = "round";
    waveCtx.strokeStyle = "rgba(255,255,255,0.95)";
    waveCtx.shadowColor = "rgba(0,0,0,0.6)";
    waveCtx.shadowBlur = 4;

    const step = (WAVE_WIDTH - 6) / (BARS - 1);
    const middle = WAVE_HEIGHT / 2;

    state.levels.forEach((level, i) => {
      const half = (3 + level * (WAVE_HEIGHT - 6)) / 2;
      const x = 3 + i * step;
      waveCtx.beginPath();
      waveCtx.moveTo(x, middle - half);
      waveCtx.lineTo(x, middle + half);
      waveCtx.stroke();
    });

    requestAnimationFrame(drawWave);
  }

  function setupWave() {
    if (!waveOn) {
      el.wave.hidden = true;
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.wave.width = WAVE_WIDTH * dpr;
    el.wave.height = WAVE_HEIGHT * dpr;
    waveCtx = el.wave.getContext("2d");
    waveCtx.scale(dpr, dpr);
    requestAnimationFrame(drawWave);
  }

  function openPlayer() {
    clearTimeout(state.closeTimer);
    el.root.classList.add("is-open");
  }

  function closeList() {
    el.list.hidden = true;
    el.btnList.classList.remove("is-active");
  }

  function closePlayer() {
    el.root.classList.remove("is-open");
    closeList();
  }

  function toggleList() {
    if (!el.list.hidden) {
      closeList();
      return;
    }
    refreshTracks();
    renderList();
    el.list.hidden = false;
    el.btnList.classList.add("is-active");
  }

  function bindInterface() {
    el.root.addEventListener("pointerdown", (event) => {
      state.pointerType = event.pointerType;
    });

    el.root.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") openPlayer();
    });

    el.root.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "mouse" || !el.list.hidden) return;
      state.closeTimer = setTimeout(closePlayer, 450);
    });

    document.addEventListener("pointerdown", (event) => {
      if (!el.root.contains(event.target)) closePlayer();
    });

    el.bubble.addEventListener("click", () => {
      if (!el.root.classList.contains("is-open")) {
        openPlayer();
      } else if (state.pointerType !== "mouse") {
        closePlayer();
      }
    });

    el.btnPlay.addEventListener("click", togglePlay);
    el.btnPrev.addEventListener("click", previousTrack);
    el.btnNext.addEventListener("click", nextTrack);
    el.btnRewind.addEventListener("click", () => skip(-SKIP_SECONDS));
    el.btnForward.addEventListener("click", () => skip(SKIP_SECONDS));
    el.btnSpeed.addEventListener("click", cycleSpeed);
    el.btnList.addEventListener("click", toggleList);
    el.btnVolume.addEventListener("click", toggleMute);
    el.volume.addEventListener("input", () => applyVolume(Number(el.volume.value)));

    el.seek.addEventListener("input", () => {
      state.seeking = true;
      if (Number.isFinite(audio.duration)) {
        el.current.textContent = formatTime((el.seek.value / 1000) * audio.duration);
      }
    });

    el.seek.addEventListener("change", () => {
      if (Number.isFinite(audio.duration)) audio.currentTime = (el.seek.value / 1000) * audio.duration;
      state.seeking = false;
    });

    el.tracks.addEventListener("click", (event) => {
      const track = event.target.closest(".player__track");
      const mark = event.target.closest(".player__default");
      if (track) loadTrack(Number(track.dataset.index), true);
      if (mark) setDefault(mark.dataset.file);
    });
  }

  function bindAudio() {
    audio.addEventListener("play", updatePlayState);
    audio.addEventListener("pause", updatePlayState);
    audio.addEventListener("playing", () => {
      state.errors = 0;
    });
    audio.addEventListener("ended", () => {
      if (state.mode === "playlist") nextTrack();
    });
    audio.addEventListener("timeupdate", updateProgress);
    audio.addEventListener("loadedmetadata", updateProgress);
    audio.addEventListener("error", handleError);
  }

  function collectElements() {
    el.root = $("#player");
    el.list = $("#playerList");
    el.tracks = $("#playerTracks");
    el.bubble = $("#playerBubble");
    el.wave = $("#playerWave");
    el.title = $("#playerTitle");
    el.status = $("#playerStatus");
    el.current = $("#playerCurrent");
    el.duration = $("#playerDuration");
    el.seek = $("#playerSeek");
    el.volume = $("#playerVolume");
    el.btnSpeed = $("#btnSpeed");
    el.btnPrev = $("#btnPrev");
    el.btnRewind = $("#btnRewind");
    el.btnPlay = $("#btnPlay");
    el.btnForward = $("#btnForward");
    el.btnNext = $("#btnNext");
    el.btnList = $("#btnList");
    el.btnVolume = $("#btnVolume");
  }

  function fadeTo(target, duration) {
    const from = audio.volume;
    const begin = performance.now();

    return new Promise((resolve) => {
      const timer = setInterval(() => {
        const progress = Math.min((performance.now() - begin) / duration, 1);
        audio.volume = from + (target - from) * progress;
        if (progress >= 1) {
          clearInterval(timer);
          resolve();
        }
      }, 40);
    });
  }

  function playIntro(source) {
    state.mode = "intro";
    audio.loop = true;
    audio.src = source;
    play();
  }

  async function startPlaylist() {
    await state.ready;

    const target = Number(el.volume.value) / 100;
    const crossfade = !audio.paused;

    if (crossfade) await fadeTo(0, 600);

    state.mode = "playlist";
    state.errors = 0;
    audio.loop = false;
    const defaultIndex = state.defaultFile ? state.tracks.indexOf(state.defaultFile) : -1;
    loadTrack(defaultIndex >= 0 ? defaultIndex : 0, true);

    if (crossfade) {
      fadeTo(target, 900);
    } else {
      audio.volume = target;
    }
  }

  async function init() {
    collectElements();

    setIcon(el.btnPrev, "prev");
    setIcon(el.btnRewind, "rewind");
    setIcon(el.btnPlay, "play");
    setIcon(el.btnForward, "forward");
    setIcon(el.btnNext, "next");
    setIcon(el.btnList, "list");

    const volume = Number(storage.get(keys.volume, "80"));
    el.volume.value = String(volume);
    applyVolume(volume);

    state.defaultFile = storage.get(keys.defaultTrack);

    bindInterface();
    bindAudio();
    // Trong app Android: tạm dừng nhạc khi ẩn app, mở lại thì phát tiếp
    if (navigator.userAgent.includes("PDSyunApp")) {
      let resume = false;
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          resume = !audio.paused;
          audio.pause();
        } else if (resume) {
          audio.play().catch(() => {});
        }
      });
    }
    setupWave();
    unlockOnGesture();
    updateMeta();

    state.ready = fetchFiles().then((files) => {
      state.tracks = buildQueue(files);
      renderList();
    });
    await state.ready;

    setInterval(() => {
      if (!document.hidden) refreshTracks();
    }, cfg.refreshInterval);
  }

  App.player = { init, playIntro, startPlaylist };
})(window.App = window.App || {});
