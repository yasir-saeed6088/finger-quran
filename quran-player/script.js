 
// ==========================================
// QURAN REVISION PLAYER
// سورۃ الفاتحہ — قاری محمد ایوب برموی
// ==========================================

const audio = document.getElementById("quranAudio");
const quranText = document.getElementById("quranText");

const playMode = document.getElementById("playMode");
const startInput = document.getElementById("startAyah");
const endInput = document.getElementById("endAyah");
const repeatInput = document.getElementById("repeatCount");

const speedInput = document.getElementById("speed");
const volumeInput = document.getElementById("volume");
const statusText = document.getElementById("status");

let segments = [];
let playbackList = [];
let listIndex = 0;

let running = false;
let selectedAyah = null;
let advancing = false;

// ==========================================
// 1. قرآن کا ڈیٹا لوڈ کرنا
// ==========================================

async function loadQuran() {
  try {
    const response = await fetch("data/fatiha-ayub.json");

    if (!response.ok) {
      throw new Error("JSON file not found");
    }

    const data = await response.json();

    if (!Array.isArray(data.segments)) {
      throw new Error("Invalid Quran data");
    }

    segments = data.segments;

    renderAyahs();

    statusText.textContent =
      "سورۃ الفاتحہ تلاوت کے لیے تیار ہے۔";

  } catch (error) {
    statusText.textContent =
      "قرآن کا ڈیٹا لوڈ نہیں ہوا۔";

    console.error(error);
  }
}

// ==========================================
// 2. آیات دکھانا
// ==========================================

function renderAyahs() {
  quranText.innerHTML = "";

  segments.forEach(segment => {
    const span = document.createElement("span");

    span.className = "ayah";
    span.dataset.ayah = segment.ayah;

    span.textContent =
      segment.text_uthmani + " ۝ ";

    span.addEventListener("click", () => {
      playSingleAyah(segment.ayah);
    });

    quranText.appendChild(span);
  });
}

// ==========================================
// 3. آیت کو نمایاں کرنا
// ==========================================

function highlightAyah(number) {
  document.querySelectorAll(".ayah").forEach(element => {
    element.classList.toggle(
      "active",
      Number(element.dataset.ayah) === number
    );
  });
}

// ==========================================
// 4. آیت کا ڈیٹا حاصل کرنا
// ==========================================

function getSegment(number) {
  return segments.find(
    item => Number(item.ayah) === Number(number)
  );
}

// ==========================================
// 5. ایک آیت چلانا
// ==========================================

function playSingleAyah(number) {
  const segment = getSegment(number);

  if (!segment) return;

  audio.pause();

  running = false;
  advancing = false;

  selectedAyah = Number(number);

  audio.currentTime = segment.start;
  audio.playbackRate = Number(speedInput.value);

  highlightAyah(number);

  statusText.textContent =
    `آیت ${number} کی تلاوت جاری ہے۔`;

  audio.play().then(() => {
    running = true;
  }).catch(error => {
    statusText.textContent =
      "آڈیو چلانے میں مسئلہ ہے۔";

    console.error(error);
  });
}

// ==========================================
// 6. پلے بیک لسٹ تیار کرنا
// ==========================================

function buildPlaybackList() {
  const mode = playMode.value;

  const start = Math.max(
    1,
    Math.min(7, Number(startInput.value) || 1)
  );

  const end = Math.max(
    start,
    Math.min(7, Number(endInput.value) || start)
  );

  const repeat = Math.max(
    1,
    Math.min(100, Number(repeatInput.value) || 1)
  );

  playbackList = [];

  // عام تلاوت
  if (mode === "normal") {
    playbackList = segments.map(item => item.ayah);
  }

  // ایک آیت
  else if (mode === "single") {
    playbackList = [start];
  }

  // منتخب حصے کی تکرار
  else if (mode === "range") {
    for (let r = 0; r < repeat; r++) {
      for (let ayah = start; ayah <= end; ayah++) {
        playbackList.push(ayah);
      }
    }
  }

  // آیت بہ آیت تکرار
  else if (mode === "ayah") {
    for (let ayah = start; ayah <= end; ayah++) {
      for (let r = 0; r < repeat; r++) {
        playbackList.push(ayah);
      }
    }
  }

  listIndex = 0;
}

// ==========================================
// 7. موجودہ آیت چلانا
// ==========================================

async function playCurrent() {
  if (!running || advancing) return;

  if (listIndex >= playbackList.length) {
    finishPlayback();
    return;
  }

  const number = playbackList[listIndex];
  const segment = getSegment(number);

  if (!segment) {
    finishPlayback();
    return;
  }

  advancing = true;

  selectedAyah = null;

  highlightAyah(number);

  audio.currentTime = segment.start;
  audio.playbackRate = Number(speedInput.value);

  statusText.textContent =
    `سورۃ الفاتحہ · آیت ${number} · ${listIndex + 1}/${playbackList.length}`;

  try {
    await audio.play();
  } catch (error) {
    running = false;

    statusText.textContent =
      "آڈیو چلانے میں مسئلہ ہے۔";

    console.error(error);

  } finally {
    advancing = false;
  }
}

// ==========================================
// 8. تلاوت شروع کرنا
// ==========================================

function startPlayback() {
  if (!segments.length) {
    statusText.textContent =
      "قرآن کا ڈیٹا ابھی لوڈ نہیں ہوا۔";

    return;
  }

  audio.pause();

  running = true;
  selectedAyah = null;
  advancing = false;

  buildPlaybackList();

  listIndex = 0;

  playCurrent();
}

// ==========================================
// 9. تلاوت مکمل کرنا
// ==========================================

function finishPlayback() {
  running = false;
  advancing = false;
  selectedAyah = null;

  audio.pause();

  highlightAyah(-1);

  statusText.textContent =
    "ماشاء اللہ! تلاوت مکمل ہوگئی۔";
}

// ==========================================
// 10. تلاوت روکنا
// ==========================================

function stopPlayback() {
  running = false;
  advancing = false;
  selectedAyah = null;

  audio.pause();
  audio.currentTime = 0;

  listIndex = 0;

  highlightAyah(-1);

  statusText.textContent =
    "تلاوت بند کردی گئی ہے۔";
}

// ==========================================
// 11. عارضی طور پر روکنا
// ==========================================

function pausePlayback() {
  audio.pause();

  running = false;

  statusText.textContent =
    "تلاوت روک دی گئی ہے۔";
}

// ==========================================
// 12. دوبارہ چلانا
// ==========================================

function resumePlayback() {
  if (!segments.length) return;

  if (running) return;

  running = true;

  audio.play().then(() => {
    statusText.textContent =
      "تلاوت دوبارہ جاری ہے۔";

  }).catch(error => {
    running = false;

    statusText.textContent =
      "آڈیو دوبارہ چلانے میں مسئلہ ہے۔";

    console.error(error);
  });
}

// ==========================================
// 13. آیت ختم ہونے پر اگلی آیت
// ==========================================

audio.addEventListener("timeupdate", () => {
  if (!running) return;

  // ایک آیت چلانے کا نظام
  if (selectedAyah !== null) {
    const segment = getSegment(selectedAyah);

    if (segment && audio.currentTime >= segment.end) {
      audio.pause();

      running = false;
      selectedAyah = null;

      highlightAyah(-1);

      statusText.textContent =
        "آیت مکمل ہوگئی۔";
    }

    return;
  }

  const number = playbackList[listIndex];
  const segment = getSegment(number);

  if (segment && audio.currentTime >= segment.end) {
    audio.pause();

    listIndex++;

    advancing = false;

    playCurrent();
  }
});

// ==========================================
// 14. بٹن کنٹرول
// ==========================================

document.getElementById("playBtn")
  .addEventListener("click", startPlayback);

document.getElementById("pauseBtn")
  .addEventListener("click", () => {
    if (running) {
      pausePlayback();
    } else {
      resumePlayback();
    }
  });

document.getElementById("stopBtn")
  .addEventListener("click", stopPlayback);

// ==========================================
// 15. رفتار کنٹرول
// ==========================================

speedInput.addEventListener("change", () => {
  audio.playbackRate = Number(speedInput.value);
});

// ==========================================
// 16. آواز کنٹرول
// ==========================================

volumeInput.addEventListener("input", () => {
  audio.volume = Number(volumeInput.value);
});

// ==========================================
// 17. موڈ کے مطابق سیٹنگز
// ==========================================

playMode.addEventListener("change", () => {
  const showRange =
    playMode.value === "range" ||
    playMode.value === "ayah";

  document.getElementById("rangeSettings").style.display =
    showRange ? "grid" : "none";
});

// ==========================================
// 18. ابتدائی سیٹنگز
// ==========================================

audio.volume = Number(volumeInput.value);
audio.playbackRate = Number(speedInput.value);

document.getElementById("rangeSettings").style.display = "grid";

// قرآن لوڈ کریں
loadQuran();
