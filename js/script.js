/* =========================================================
   script.js
   هنا كل لوجيك اللعبة (JavaScript).
   الملف ده بيتحمّل في الصفحات الخمسة، وكل جزء فيه بيشتغل
   بس لو الصفحة فيها العناصر بتاعته (بنسأل بالـ id).
   ========================================================= */


/* =========================================================
   1) إعدادات اللعبة (أرقام ثابتة)
   ========================================================= */
const TIME_LIMIT = 30;            // ثواني لكل سؤال
const QUESTIONS_PER_QUIZ = 10;    // عدد أسئلة الجيم الواحدة

// الأسماء اللي بنخزن بيها في localStorage
const STORAGE_CATEGORY = "eqg_category";
const STORAGE_RESULT = "eqg_result";
const STORAGE_BEST = "eqg_best";


/* =========================================================
   2) دوال مساعدة (بنستخدمها في كل الصفحات)
   ========================================================= */

/* بنحفظ أي حاجة في localStorage (بنحولها لنص بـ JSON) */
function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* بنقرأ أي حاجة من localStorage ونرجعها object تاني */
function loadData(key) {
  const saved = localStorage.getItem(key);
  if (saved === null) {
    return null;
  }
  return JSON.parse(saved);
}

/* بنحول الأرقام لأرقام عربية (١٢٣) عشان الشكل يبقى حلو */
const arabicDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function toArabicNumber(number) {
  const text = String(number);
  let result = "";

  for (let i = 0; i < text.length; i++) {
    const digit = Number(text[i]);

    if (isNaN(digit)) {
      result += text[i];   // لو مش رقم (زي ٪) نسيبه زي ما هو
    } else {
      result += arabicDigits[digit];
    }
  }

  return result;
}

/* تنبيه صغير بيظهر تحت الشاشة ويختفي لوحده */
function showToast(message) {
  let toast = document.getElementById("toast");

  // لو الصفحة مفيهاش تنبيه، بنعمله ونضيفه للصفحة
  if (toast === null) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.add("show");

  // بعد ثانيتين ونص نشيله
  setTimeout(function () {
    toast.classList.remove("show");
  }, 2500);
}

/* بنجيب اسم حرف الاختيار (أ / ب / ج / د) من رقمه */
const letters = ["أ", "ب", "ج", "د"];

function getLetter(index) {
  return letters[index];
}


/* =========================================================
   3) الصفحة الرئيسية (index.html)
   ========================================================= */

/* لو اللاعب عنده نتيجة قديمة، بنوريله أحسن نتيجة */
function showBestScore() {
  const bestBox = document.getElementById("bestScore");

  if (bestBox === null) {
    return;   // إحنا مش في الصفحة الرئيسية
  }

  const best = loadData(STORAGE_BEST);

  if (best === null) {
    return;
  }

  bestBox.innerHTML =
    "🏆 أحسن نتيجة ليك: <b>" + toArabicNumber(best.percent) + "٪</b>" +
    " في قسم " + best.categoryEmoji + " " + best.categoryName;

  bestBox.classList.add("show");
}


/* =========================================================
   4) صفحة الأقسام (categories.html)
   ========================================================= */

/* بنبني كروت الأقسام السبعة من مصفوفة categories */
function buildCategoryCards() {
  const grid = document.getElementById("categoriesGrid");

  if (grid === null) {
    return;   // إحنا مش في صفحة الأقسام
  }

  let html = "";

  for (let i = 0; i < categories.length; i++) {
    const category = categories[i];

    // عدد الأسئلة اللي هيلعبها (قسم عك دماغك برضه 10)
    const count = QUESTIONS_PER_QUIZ;

    // كل كارت لينك بيودي على صفحة الاختبار
    html += '<a class="category-card' + (category.random ? " is-random" : "") + '" ';
    html += 'href="quiz.html" data-category="' + category.id + '" ';
    html += 'style="--cat-color:' + category.color + '">';

    html += '<div class="category-emoji">' + category.emoji + "</div>";
    html += "<h3>" + category.name + "</h3>";
    html += "<p>" + category.desc + "</p>";

    html += '<div class="category-foot">';
    html += "<span>📝 " + toArabicNumber(count) + " أسئلة</span>";
    html += '<span class="play">يلا بينا ←</span>';
    html += "</div>";

    html += "</a>";
  }

  grid.innerHTML = html;

  // بنمسك كل كارت ونحطله حدث الضغط
  const cards = grid.querySelectorAll(".category-card");

  for (let i = 0; i < cards.length; i++) {
    cards[i].addEventListener("click", function (event) {
      event.preventDefault();

      // بنحفظ القسم اللي اختاره اللاعب
      saveData(STORAGE_CATEGORY, this.getAttribute("data-category"));

      // وبعدين نروح لصفحة الاختبار
      window.location.href = "quiz.html";
    });
  }
}


/* =========================================================
   5) صفحة الاختبار (quiz.html)
   ========================================================= */

// المتغيرات اللي بتتحفظ طول اللعب
let quizQuestions = [];      // الأسئلة اللي اتاختارت للجيم دي
let currentIndex = 0;        // رقم السؤال اللي واقف عليه
let playerAnswers = [];      // إجابة اللاعب على كل سؤال (null = مجاوبش)
let timeLeft = TIME_LIMIT;   // الثواني الباقية
let timerId = null;          // رقم العداد (بنستخدمه عشان نوقفه)
let locked = false;          // لما الوقت يخلص بنقفل الاختيارات

/* بنجهز الأسئلة حسب القسم اللي اللاعب اختاره */
function startQuiz() {
  const quizArea = document.getElementById("questionCard");

  if (quizArea === null) {
    return;   // إحنا مش في صفحة الاختبار
  }

  const categoryId = loadData(STORAGE_CATEGORY);

  // لو اللاعب دخل الصفحة على طول من غير ما يختار قسم
  if (categoryId === null) {
    window.location.href = "categories.html";
    return;
  }

  const category = getCategoryById(categoryId);

  if (category === null) {
    window.location.href = "categories.html";
    return;
  }

  // بنجهز الأسئلة: إما القسم نفسه، أو أسئلة عشوائية
  if (category.random === true) {
    quizQuestions = getRandomQuestions(QUESTIONS_PER_QUIZ);
  } else {
    quizQuestions = questions[category.id].slice(0, QUESTIONS_PER_QUIZ);
  }

  // بنجهز مصفوفة الإجابات (كلها null في الأول = مجاوبش)
  for (let i = 0; i < quizQuestions.length; i++) {
    playerAnswers.push(null);
  }

  // بنكتب اسم القسم فوق
  const nameBox = document.getElementById("quizCatName");
  const emojiBox = document.getElementById("quizCatEmoji");

  if (nameBox !== null) {
    nameBox.textContent = category.name;
  }

  if (emojiBox !== null) {
    emojiBox.textContent = category.emoji;
  }

  // بنجهز دايرة الوقت
  const timerBar = document.getElementById("timerBar");

  if (timerBar !== null) {
    const radius = Number(timerBar.getAttribute("r"));
    const circleLength = 2 * Math.PI * radius;
    timerBar.style.strokeDasharray = circleLength;
    timerBar.style.strokeDashoffset = 0;
  }

  showQuestion();
  resetTimer();
}

/* بنعرض السؤال الحالي على الشاشة */
function showQuestion() {
  const question = quizQuestions[currentIndex];

  // 1) نص السؤال + رقمه
  document.getElementById("questionText").textContent = question.text;

  document.getElementById("questionCount").textContent =
    "سؤال " + toArabicNumber(currentIndex + 1) + " من " + toArabicNumber(quizQuestions.length);

  // 2) مستوى الصعوبة
  const difficultyBadge = document.getElementById("difficultyBadge");
  difficultyBadge.textContent = question.difficulty;
  difficultyBadge.className = "badge";

  if (question.difficulty === "سهل") {
    difficultyBadge.classList.add("easy");
  } else if (question.difficulty === "متوسط") {
    difficultyBadge.classList.add("medium");
  } else {
    difficultyBadge.classList.add("hard");
  }

  // 3) جملة التشجيع في الأسئلة الصعبة
  const hardHint = document.getElementById("hardHint");

  if (question.difficulty === "صعب") {
    hardHint.textContent = "ربنا يسترها عليك يا فحل 😂";
    hardHint.classList.add("show");
  } else {
    hardHint.classList.remove("show");
  }

  // 4) الاختيارات الأربعة
  const answersBox = document.getElementById("answersBox");
  let html = "";

  for (let i = 0; i < question.options.length; i++) {
    html += '<button class="answer-btn" data-index="' + i + '">';
    html += '<span class="answer-letter">' + getLetter(i) + "</span>";
    html += "<span>" + question.options[i] + "</span>";
    html += "</button>";
  }

  answersBox.innerHTML = html;

  // بنمسك الأزرار ونحطلها حدث الضغط
  const answerButtons = answersBox.querySelectorAll(".answer-btn");

  for (let i = 0; i < answerButtons.length; i++) {
    answerButtons[i].addEventListener("click", function () {
      selectAnswer(Number(this.getAttribute("data-index")));
    });
  }

  // 5) شريط التقدم
  const progressFill = document.getElementById("progressFill");
  const progressPercent = ((currentIndex + 1) / quizQuestions.length) * 100;
  progressFill.style.width = progressPercent + "%";

  // 6) زرار التالي / خلص
  const nextBtn = document.getElementById("nextBtn");

  if (currentIndex === quizQuestions.length - 1) {
    nextBtn.textContent = "خلص يا فحل ✔";
  } else {
    nextBtn.textContent = "التالي ←";
  }

  // 7) بنرجع العداد من الأول للسؤال الجديد
  resetTimer();
}

/* لما اللاعب يختار إجابة (من غير ما نقول صح ولا غلط) */
function selectAnswer(index) {
  if (locked === true) {
    return;   // الوقت خلص خلاص
  }

  playerAnswers[currentIndex] = index;

  // بنشيل التحديد من كل الأزرار
  const buttons = document.querySelectorAll(".answer-btn");

  for (let i = 0; i < buttons.length; i++) {
    buttons[i].classList.remove("selected");
  }

  // ونحط التحديد على اللي اختاره بس
  buttons[index].classList.add("selected");
}

/* بنروح للسؤال اللي بعده (أو نخلص) */
function goToNextQuestion() {
  stopTimer();

  // لو ده آخر سؤال، يبقى الجيم خلصت
  if (currentIndex === quizQuestions.length - 1) {
    finishQuiz();
    return;
  }

  currentIndex = currentIndex + 1;
  locked = false;
  showQuestion();
}

/* =========================================================
   عداد الوقت
   ========================================================= */

/* بنشغل العداد من أول وجديد */
function resetTimer() {
  stopTimer();

  timeLeft = TIME_LIMIT;
  locked = false;

  const timerBox = document.getElementById("timer");
  timerBox.classList.remove("warning");

  updateTimerDisplay();

  timerId = setInterval(function () {
    timeLeft = timeLeft - 1;

    // لو الوقت خلص
    if (timeLeft <= 0) {
      timeLeft = 0;
      updateTimerDisplay();
      stopTimer();

      locked = true;
      showToast("الوقت خلص يا عم ⏰");

      // بنستنى نص ثانية عشان اللاعب يشوف التنبيه وبعدها نكمل
      setTimeout(function () {
        goToNextQuestion();
      }, 900);

      return;
    }

    updateTimerDisplay();
  }, 1000);
}

/* بنوقف العداد */
function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

/* بنحدث رقم الثواني والدايرة بتاعتها */
function updateTimerDisplay() {
  const timerBox = document.getElementById("timer");
  const timerNumber = document.getElementById("timerNumber");
  const timerBar = document.getElementById("timerBar");

  timerNumber.textContent = toArabicNumber(timeLeft);

  const radius = Number(timerBar.getAttribute("r"));
  const circleLength = 2 * Math.PI * radius;
  const passed = (TIME_LIMIT - timeLeft) / TIME_LIMIT;

  timerBar.style.strokeDashoffset = circleLength * passed;

  // آخر 10 ثواني بنحول اللون للوردي
  if (timeLeft <= 10) {
    timerBox.classList.add("warning");
  } else {
    timerBox.classList.remove("warning");
  }
}

/* =========================================================
   نهاية الجيم وحساب النتيجة
   ========================================================= */
function finishQuiz() {
  stopTimer();

  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;

  // بنلف على كل الأسئلة ونقارن إجابة اللاعب بالإجابة الصح
  for (let i = 0; i < quizQuestions.length; i++) {
    const question = quizQuestions[i];
    const answer = playerAnswers[i];

    if (answer === null) {
      skippedCount = skippedCount + 1;
    } else if (answer === question.correct) {
      correctCount = correctCount + 1;
    } else {
      wrongCount = wrongCount + 1;
    }
  }

  const total = quizQuestions.length;
  const percent = Math.round((correctCount / total) * 100);

  const category = getCategoryById(loadData(STORAGE_CATEGORY));

  // بنجهز مراجعة كل سؤال (عشان صفحة النتيجة)
  const review = [];

  for (let i = 0; i < quizQuestions.length; i++) {
    const question = quizQuestions[i];

    review.push({
      text: question.text,
      options: question.options,
      correct: question.correct,
      playerAnswer: playerAnswers[i]
    });
  }

  const result = {
    categoryName: category.name,
    categoryEmoji: category.emoji,
    total: total,
    correct: correctCount,
    wrong: wrongCount,
    skipped: skippedCount,
    percent: percent,
    review: review
  };

  // بنحفظ النتيجة عشان صفحة النتيجة تقراها
  saveData(STORAGE_RESULT, result);

  // بنحفظ أحسن نتيجة لو دي أحسن من اللي قبلها
  const best = loadData(STORAGE_BEST);

  if (best === null || percent > best.percent) {
    saveData(STORAGE_BEST, {
      percent: percent,
      categoryName: category.name,
      categoryEmoji: category.emoji
    });
  }

  // بنروح لصفحة النتيجة
  window.location.href = "result.html";
}


/* =========================================================
   6) صفحة النتيجة (result.html)
   ========================================================= */

/* رسالة الأداء حسب نسبة اللاعب */
function getPerformanceMessage(percent) {
  if (percent === 100) {
    return "مفيش كلام يتقال.. أسطوري! 🤯";
  } else if (percent >= 90) {
    return "لعيب كبير! 🏆";
  } else if (percent >= 75) {
    return "فخور بيك يا أسطورة ❤️";
  } else if (percent >= 60) {
    return "مبسوط منك يا نجم ❤️";
  } else if (percent >= 40) {
    return "لسه عندك تقدمه يا نجم ❤️";
  } else {
    return "أنت ضعيف فشخ 🌚";
  }
}

/* بنعرض النتيجة كلها */
function showResult() {
  const resultPage = document.getElementById("resultPage");

  if (resultPage === null) {
    return;   // إحنا مش في صفحة النتيجة
  }

  const result = loadData(STORAGE_RESULT);

  // لو دخل الصفحة من غير ما يلعب
  if (result === null) {
    document.getElementById("emptyState").style.display = "block";
    resultPage.style.display = "none";
    return;
  }

  document.getElementById("emptyState").style.display = "none";
  resultPage.style.display = "block";

  // 1) اسم القسم
  document.getElementById("resultCategory").textContent =
    result.categoryEmoji + " قسم " + result.categoryName;

  // 2) النسبة + دايرة النتيجة
  document.getElementById("scorePercent").textContent = toArabicNumber(result.percent) + "٪";

  const ringBar = document.getElementById("scoreRingBar");
  const radius = Number(ringBar.getAttribute("r"));
  const circleLength = 2 * Math.PI * radius;

  ringBar.style.strokeDasharray = circleLength;
  ringBar.style.strokeDashoffset = circleLength;

  // بنحرك الدايرة بعد لحظة صغيرة عشان تتحرك قدام اللاعب
  setTimeout(function () {
    ringBar.style.strokeDashoffset = circleLength * (1 - result.percent / 100);
  }, 250);

  // 3) رسالة الأداء
  document.getElementById("performanceMessage").textContent = getPerformanceMessage(result.percent);

  // 4) النتيجة بالنقط
  document.getElementById("scoreLine").textContent =
    "نتيجتك: " + toArabicNumber(result.correct) + " من " + toArabicNumber(result.total) + " نقطة";

  // 5) الأرقام
  document.getElementById("statCorrect").textContent = toArabicNumber(result.correct);
  document.getElementById("statWrong").textContent = toArabicNumber(result.wrong);
  document.getElementById("statSkipped").textContent = toArabicNumber(result.skipped);
  document.getElementById("statTotal").textContent = toArabicNumber(result.total);

  // 6) عنوان المراجعة (بنستخدم رسايل اللعبة الرسمية هنا)
  let reviewTitle = "الإجابات الصح: " + toArabicNumber(result.correct) + " — فحل 🔥";

  if (result.wrong > 0) {
    reviewTitle += " | غلطت في " + toArabicNumber(result.wrong) + ".. بطل عبط شوية 😂";
  }

  if (result.skipped > 0) {
    reviewTitle += " | و" + toArabicNumber(result.skipped) + " أسئلة الوقت خلص عليها ⏰";
  }

  document.getElementById("reviewTitle").textContent = reviewTitle;

  // 7) كروت المراجعة
  buildReview(result.review);
}

/* بنبني كارت لكل سؤال فيه إجابة اللاعب والإجابة الصح */
function buildReview(review) {
  const list = document.getElementById("reviewList");
  let html = "";

  for (let i = 0; i < review.length; i++) {
    const item = review[i];

    // بنحدد حالة السؤال: صح / غلط / مجاوبش
    let statusClass = "is-correct";
    let statusText = "صح ✅";

    if (item.playerAnswer === null) {
      statusClass = "is-skipped";
      statusText = "معدية ⏰";
    } else if (item.playerAnswer !== item.correct) {
      statusClass = "is-wrong";
      statusText = "غلط ❌";
    }

    // إجابة اللاعب (لو موجودة)
    let playerText = "مجاوبتش";

    if (item.playerAnswer !== null) {
      playerText =
        getLetter(item.playerAnswer) + ") " + item.options[item.playerAnswer];
    }

    html += '<div class="review-card ' + statusClass + '">';

    html += '<div class="review-head">';
    html += '<div class="review-q">' + toArabicNumber(i + 1) + ". " + item.text + "</div>";
    html += '<span class="review-tag">' + statusText + "</span>";
    html += "</div>";

    html += '<div class="review-line">إجابتك: <b>' + playerText + "</b></div>";
    html += '<div class="review-line correct">الإجابة الصح: <b>' +
      getLetter(item.correct) + ") " + item.options[item.correct] + "</b></div>";

    html += "</div>";
  }

  list.innerHTML = html;
}

/* زرار «العب تاني» */
function playAgain() {
  showToast("راجع تنتقم ولا إيه؟ 😈");

  // بنستنى شوية عشان التنبيه يبان وبعدها نروح للاختبار
  setTimeout(function () {
    window.location.href = "quiz.html";
  }, 1000);
}


/* =========================================================
   7) التشغيل: بنشغل الجزء اللي يخص الصفحة اللي اتفتحت
   (كل دالة بتشوف العناصر بتاعتها الأول، فمفيش مشاكل)
   ========================================================= */
document.addEventListener("DOMContentLoaded", function () {

  /* --- الصفحة الرئيسية --- */
  showBestScore();

  /* --- صفحة الأقسام --- */
  buildCategoryCards();

  /* --- صفحة الاختبار --- */
  const startBtn = document.getElementById("startBtn");

  if (startBtn !== null) {
    // أول ما اللاعب يدوس «يلا بينا» بنقفل شاشة البداية ونشغل اللعبة
    startBtn.addEventListener("click", function () {
      document.getElementById("startOverlay").style.display = "none";
      startQuiz();
    });
  }

  /* --- صفحة الاختبار: زرار التالي --- */
  const nextBtn = document.getElementById("nextBtn");

  if (nextBtn !== null) {
    nextBtn.addEventListener("click", function () {
      goToNextQuestion();
    });
  }

  /* --- صفحة النتيجة --- */
  showResult();

  const againBtn = document.getElementById("playAgainBtn");
  const againBtn2 = document.getElementById("playAgainBtn2");

  if (againBtn !== null) {
    againBtn.addEventListener("click", function () {
      playAgain();
    });
  }

  if (againBtn2 !== null) {
    againBtn2.addEventListener("click", function () {
      playAgain();
    });
  }
});
