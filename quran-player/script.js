
const audio = document.getElementById("quranAudio");
const quranText = document.getElementById("quranText");
const playMode = document.getElementById("playMode");
const startInput = document.getElementById("startAyah");
const endInput = document.getElementById("endAyah");
const repeatInput = document.getElementById("repeatCount");
const speedInput = document.getElementById("speed");
const volumeInput = document.getElementById("volume");
const statusText = document.getElementById("status");

let data = null;
let segments = [];
let currentAyah = 1;
let currentRepeat = 0;
let totalRepeat = 1;
let playbackList = [];
let listIndex = 0;
let running = false;
let selectedAyah = null;
let generation = 0;

async function loadQuran() {
  try {
    const response = await fetch("data/fatiha-ayub.json");

    if (!response.ok) {
      throw new Error("JSON file not found");
    }

    data = await response.json();
    segments = data.segments;

    renderAyahs();
    statusText.textContent = "سورۃ الفاتحہ تیار ہے۔";

  } catch (error) {
    statusText.textContent =
      "JSON لوڈ نہیں ہوا۔ فائل کا راستہ چیک کریں۔";
    console.error(error);
  }
}

function renderAyahs() {
  quranText.innerHTML = "";

  segments.forEach(segment => {
    const span = document.createElement("span");

    span.className = "ayah";
    span.dataset.ayah = segment.ayah;
    span.textContent = segment.text_uthmani + " ۝ ";

    span.addEventListener("click", () => {
      playSingleAyah(segment.ayah);
    });

    quranText.appendChild(span);
  });
}

function highlightAyah(number) {
  document.querySelectorAll(".ayah").forEach(element => {
    element.classList.toggle(
      "active",
      Number(element.dataset.ayah) === number
    );
  });
}

function getSegment(number) {
  return segments.find(item => item.ayah === number);
}

function playSingleAyah(number) {
  const segment = getSegment(number);

  if (!segment) return;

  generation++;
  running = false;
  selectedAyah = number;
  currentAyah = number;

  audio.pause();
  audio.currentTime = segment.start;
  audio.playbackRate = Number(speedInput.value);

  highlightAyah(number);
  statusText.textContent =
    `آیت ${number} کی تلاوت جاری ہے۔`;

  audio.play().then(() => {
    running = true;
  }).catch(error => {
    statusText.textContent = "آڈیو چلانے میں مسئلہ ہے۔";
    console.error(error);
  });
}

function buildPlaybackList() {
  const mode = playMode.value;

  const start = Math.max(
    1,
    Math.min(7, Number(startInput.value))
  );

  const end = Math.max(
    start,
    Math.min(7, Number(endInput.value))
  );

  totalRepeat = Math.max(
    1,
    Number(repeatInput.value) || 1
  );

  playbackList = [];

  for (let ayah = start; ayah <= end; ayah++) {
    const repetitions =
      mode === "ayah" ? totalRepeat : 1;

    for (let repeat = 0; repeat < repetitions; repeat++) {
      playbackList.push(ayah);
    }
  }

  if (mode === "range") {
    playbackList = [];

    for (let repeat = 0; repeat < totalRepeat; repeat++) {
      for (let ayah = start; ayah <= end; ayah++) {
        playbackList.push(ayah);
      }
    }
  }

  if (mode === "normal") {
    playbackList = segments.map(item => item.ayah);
  }

  listIndex = 0;
}

async function playCurrent() {
  if (!running || listIndex >= playbackList.length) {
    if (listIndex >= playbackList.length) {
      stopPlayback();
      statusText.textContent = "تکرار مکمل ہوگئی۔";
    }
    return;
  }

  const number = playbackList[listIndex];
  const segment = getSegment(number);

  if (!segment) {
    stopPlayback();
    return;
  }

  currentAyah = number;
  highlightAyah(number);

  audio.currentTime = segment.start;
  audio.playbackRate = Number(speedInput.value);

  statusText.textContent =
    `سورۃ الفاتحہ · آیت ${number} · ${listIndex + 1}/${playbackList.length}`;

  try {
    await audio.play();
  } catch (error) {
    stopPlayback();
    statusText.textContent = "آڈیو چلانے میں مسئلہ ہے۔";
    console.error(error);
  }
}

function startPlayback() {
  if (!segments.length) {
    statusText.textContent = "پہلے قرآن کا ڈیٹا لوڈ ہونے دیں۔";
    return;
  }

  generation++;
  selectedAyah = null;
  audio.pause();

  buildPlaybackList();

  listIndex = 0;
  running = true;

  playCurrent();
}

function stopPlayback() {
  generation++;
  running = false;
  audio.pause();
  audio.currentTime = 0;
  highlightAyah(-1);
}

function pausePlayback() {
  audio.pause();
  running = false;
  statusText.textContent = "تلاوت روک دی گئی ہے۔";
}

function resumePlayback() {
  if (!segments.length) return;

  if (selectedAyah !== null) {
    const segment = getSegment(selectedAyah);

    if (!segment) return;

    running = true;
    audio.play().catch(() => {});
    return;
  }

  running = true;

  if (audio.currentTime > 0 && audio.currentTime < 59) {
    audio.play().catch(() => {});
  } else {
    playCurrent();
  }
}

audio.addEventListener("timeupdate", () => {
  if (!running) return;

  if (selectedAyah !== null) {
    const segment = getSegment(selectedAyah);

    if (segment && audio.currentTime >= segment.end) {
      audio.pause();
      running = false;
      selectedAyah = null;
      highlightAyah(-1);
      statusText.textContent = "آیت مکمل ہوگئی۔";
    }

    return;
  }

  const number = playbackList[listIndex];
  const segment = getSegment(number);

  if (segment && audio.currentTime >= segment.end) {
    audio.pause();
    listIndex++;
    playCurrent();
  }
});

audio.addEventListener("ended", () => {
  if (selectedAyah !== null) {
    selectedAyah = null;
    running = false;
    highlightAyah(-1);
  }
});

document.getElementById("playBtn")
  .addEventListener("click", startPlayback);

document.getElementById("pauseBtn")
  .addEventListener("click", pausePlayback);

document.getElementById("stopBtn")
  .addEventListener("click", stopPlayback);

speedInput.addEventListener("change", () => {
  audio.playbackRate = Number(speedInput.value);
});

volumeInput.addEventListener("input", () => {
  audio.volume = Number(volumeInput.value);
});

playMode.addEventListener("change", () => {
  const showRange = playMode.value !== "normal" &&
                    playMode.value !== "single";

  document.getElementById("rangeSettings").style.display =
    showRange ? "grid" : "none";
});

audio.volume = 1;

loadQuran();
