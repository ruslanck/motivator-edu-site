/* ==========================================================================
   English Test — 25 вопросов, уровни A1–C2
   Вопросы, ключи и шкала взяты с действующей страницы motivator-edu.ru/english-test.
   ========================================================================== */
(function () {
  "use strict";

  var questions = [
    { q: "Can I park here?", options: ["Sorry, I did that", "It's the same place", "Only for half an hour"], correct: 2 },
    { q: "What colour will you paint the children's bedroom?", options: ["I hope it was right", "We can't decide", "It wasn't very difficult"], correct: 1 },
    { q: "I can't understand this email.", options: ["Would you like some help?", "Don't you know?", "I suppose you can"], correct: 0 },
    { q: "I'd like two tickets for tomorrow night.", options: ["How much did you pay?", "Afternoon and evening", "I'll just check for you"], correct: 2 },
    { q: "Shall we go to the gym now?", options: ["I'm too tired", "It's very good", "Not at all"], correct: 0 },
    { q: "His eyes were ______ bad that he couldn't read the number plate.", options: ["such", "too", "so", "very"], correct: 2 },
    { q: "The company needs to decide ______ and for all what its position is.", options: ["here", "once", "first", "finally"], correct: 1 },
    { q: "Don't put your cup on the ______ of the table.", options: ["outside", "edge", "boundary", "border"], correct: 1 },
    { q: "I'm sorry — I didn't ______ to disturb you.", options: ["hope", "think", "mean", "suppose"], correct: 2 },
    { q: "The singer ended the concert ______ her most popular song.", options: ["by", "with", "in", "as"], correct: 1 },
    { q: "Would you mind ______ these plates a wipe?", options: ["making", "doing", "getting", "giving"], correct: 3 },
    { q: "I was looking forward ______ at the new restaurant.", options: ["to eat", "to have eaten", "to eating", "eating"], correct: 2 },
    { q: "______ tired Melissa is, she always makes time.", options: ["Whatever", "No matter how", "However much", "Although"], correct: 1 },
    { q: "It was only ten days ago ______ she started her new job.", options: ["then", "since", "after", "that"], correct: 3 },
    { q: "They've ______ a pair specially for me.", options: ["booked", "ordered", "commanded", "asked"], correct: 1 },
    { q: "Are you ______ to leave?", options: ["thinking", "round", "planned", "about"], correct: 3 },
    { q: "She came to live here ______ a month ago.", options: ["quite", "beyond", "already", "almost"], correct: 3 },
    { q: "You can ______ your seat belts.", options: ["undress", "unfasten", "unlock", "untie"], correct: 1 },
    { q: "I had no ______ to travel.", options: ["place", "position", "opportunity", "possibility"], correct: 2 },
    { q: "______ damage was done to my car.", options: ["little", "small", "light", "mere"], correct: 0 },
    { q: "I'd rather you ______ to her why we can't go.", options: ["would explain", "explained", "to explain", "will explain"], correct: 1 },
    { q: "The leader considered all ______ of the argument.", options: ["sides", "features", "perspectives", "shades"], correct: 0 },
    { q: "This printer is ______ reliable.", options: ["greatly", "highly", "strongly", "readily"], correct: 1 },
    { q: "I decided to ______ my steps.", options: ["retrace", "regress", "resume", "return"], correct: 0 },
    { q: "Anne's house is in the ______ of the station.", options: ["region", "quarter", "vicinity", "district"], correct: 2 }
  ];

  var levels = {
    A1: {
      name: "Beginner",
      title: "Базовый уровень — A1",
      description: "Человек может использовать знакомые фразы и выражения, понимать и использовать основные предложения для решения конкретных задач повседневного общения.",
      ctaTitle: "Есть база — поможем её усилить",
      ctaText: "Подберём языковой курс под ваш уровень: китайский, корейский или английский — с преподавателем, включая носителей языка. Заодно расскажем, как язык связан с поступлением в выбранную страну."
    },
    A2: {
      name: "Elementary",
      title: "Базовый уровень — A2",
      description: "Способен поддерживать простой диалог на знакомые темы, понимать короткие письма и извлекать основную информацию из простых текстов.",
      ctaTitle: "Есть база — поможем её усилить",
      ctaText: "Подберём языковой курс под ваш уровень: китайский, корейский или английский — с преподавателем, включая носителей языка. Заодно расскажем, как язык связан с поступлением в выбранную страну."
    },
    B1: {
      name: "Intermediate",
      title: "Независимый уровень — B1",
      description: "Понимает основную суть фильмов и разговоров, может поддерживать беседу на повседневные темы, выражать мнение и писать небольшие эссе.",
      ctaTitle: "Хорошая основа для роста",
      ctaText: "Поможем подтянуть академический английский, подготовиться к Duolingo English Test или собеседованию в университете. И подскажем, какие программы уже доступны с вашим уровнем."
    },
    B2: {
      name: "Upper-Intermediate",
      title: "Независимый уровень — B2",
      description: "Способен общаться на более сложные темы, читать статьи и поддерживать разговор с носителями языка.",
      ctaTitle: "Уверенный уровень — пора выбирать программу",
      ctaText: "С таким английским уже можно рассматривать программы на английском языке в Китае, Корее и Венгрии. Поможем подобрать университет и подготовиться к вступительным испытаниям."
    },
    C1: {
      name: "Advanced",
      title: "Свободный уровень — C1",
      description: "Может свободно общаться на любые темы, понимать сложные тексты и выступать публично.",
      ctaTitle: "Уверенный уровень — пора выбирать программу",
      ctaText: "С таким английским уже можно рассматривать программы на английском языке в Китае, Корее и Венгрии. Поможем подобрать университет и подготовиться к вступительным испытаниям."
    },
    C2: {
      name: "Proficiency",
      title: "Свободный уровень — C2",
      description: "Владеет языком на уровне носителя, легко понимает любую информацию и свободно выражает мысли.",
      ctaTitle: "Уверенный уровень — пора выбирать программу",
      ctaText: "С таким английским уже можно рассматривать программы на английском языке в Китае, Корее и Венгрии. Поможем подобрать университет и подготовиться к вступительным испытаниям."
    }
  };

  function getLevel(score) {
    if (score <= 4) return "A1";
    if (score <= 8) return "A2";
    if (score <= 12) return "B1";
    if (score <= 18) return "B2";
    if (score <= 22) return "C1";
    return "C2";
  }

  var letters = ["A", "B", "C", "D", "E", "F"];

  function init() {
    var root = document.getElementById("quiz");
    if (!root) return;

    var startScreen = document.getElementById("quiz-start");
    var playScreen = document.getElementById("quiz-play");
    var resultScreen = document.getElementById("quiz-result");

    var beginBtn = document.getElementById("quiz-begin");
    var questionRegion = document.getElementById("quiz-question-region");
    var questionEl = document.getElementById("quiz-question");
    var optionsEl = document.getElementById("quiz-options");
    var prevBtn = document.getElementById("quiz-prev");
    var nextBtn = document.getElementById("quiz-next");
    var hintEl = document.getElementById("quiz-hint");
    var numEl = document.getElementById("quiz-num");
    var barEl = document.getElementById("quiz-bar");
    var answeredEl = document.getElementById("quiz-answered");

    var resultScore = document.getElementById("quiz-result-score");
    var resultLevel = document.getElementById("quiz-result-level");
    var resultTitle = document.getElementById("quiz-result-title");
    var resultText = document.getElementById("quiz-result-text");
    var ringVal = document.getElementById("quiz-ring-val");
    var ringLevel = document.getElementById("quiz-ring-level");
    var ringScore = document.getElementById("quiz-ring-score");
    var ctaTitle = document.getElementById("quiz-cta-title");
    var ctaText = document.getElementById("quiz-cta-text");
    var ctaBtn = document.getElementById("quiz-cta-btn");
    var againBtn = document.getElementById("quiz-again");
    var reviewList = document.getElementById("quiz-review-list");

    if (!startScreen || !playScreen || !resultScreen) return;

    var answers = new Array(questions.length).fill(null);
    var current = 0;
    var finished = false;

    var answeredCount = function () {
      return answers.filter(function (a) { return a !== null; }).length;
    };

    var scrollBehavior = (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) ? "auto" : "smooth";

    var render = function (moveFocus) {
      var item = questions[current];
      questionEl.innerHTML = '<small>Вопрос ' + (current + 1) + ' из ' + questions.length + '</small>' + item.q;

      var html = '<fieldset class="quiz-fieldset"><legend class="sr-only">Варианты ответа</legend>';
      item.options.forEach(function (option, index) {
        var id = "quiz-q" + current + "-o" + index;
        var checked = answers[current] === index ? " checked" : "";
        html += '<label class="quiz-option" for="' + id + '">' +
          '<input type="radio" id="' + id + '" name="quiz-q' + current + '" value="' + index + '"' + checked + '>' +
          '<span class="quiz-option__key" aria-hidden="true">' + letters[index] + '</span>' +
          '<span>' + option + '</span>' +
          '</label>';
      });
      html += "</fieldset>";
      optionsEl.innerHTML = html;

      numEl.textContent = String(current + 1);
      barEl.style.width = ((current + (answers[current] !== null ? 1 : 0)) / questions.length * 100) + "%";
      if (answeredEl) answeredEl.textContent = "Отвечено " + answeredCount() + " из " + questions.length;

      prevBtn.hidden = current === 0;
      nextBtn.textContent = current === questions.length - 1 ? "Узнать результат" : "Далее";
      hintEl.textContent = "";
      hintEl.classList.remove("is-error");

      if (moveFocus) {
        if (questionRegion) {
          questionRegion.focus({ preventScroll: true });
        }
      }
    };

    optionsEl.addEventListener("change", function (event) {
      var input = event.target;
      if (!input || input.type !== "radio") return;
      answers[current] = Number(input.value);
      hintEl.textContent = "";
      hintEl.classList.remove("is-error");
      barEl.style.width = ((current + 1) / questions.length * 100) + "%";
      if (answeredEl) answeredEl.textContent = "Отвечено " + (current + 1) + " из " + questions.length;
    });

    prevBtn.addEventListener("click", function () {
      if (current > 0) {
        current -= 1;
        render(true);
      }
    });

    nextBtn.addEventListener("click", function () {
      if (answers[current] === null) {
        hintEl.textContent = "Выберите, пожалуйста, один из вариантов ответа.";
        hintEl.classList.add("is-error");
        var firstInput = optionsEl.querySelector('input[type="radio"]');
        if (firstInput) firstInput.focus();
        return;
      }
      if (current < questions.length - 1) {
        current += 1;
        render(true);
      } else {
        finish();
      }
    });

    // Enter на выбранном варианте = «Далее» (удобно для клавиатуры)
    optionsEl.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && event.target && event.target.type === "radio") {
        event.preventDefault();
        nextBtn.click();
      }
    });

    var showResult = function () {
      var score = answers.reduce(function (acc, answer, index) {
        return acc + (answer === questions[index].correct ? 1 : 0);
      }, 0);
      var levelKey = getLevel(score);
      var level = levels[levelKey];

      startScreen.hidden = true;
      playScreen.hidden = true;
      resultScreen.hidden = false;

      resultScore.textContent = score + " из " + questions.length;
      resultLevel.textContent = levelKey + " — " + level.name;
      resultTitle.textContent = level.title;
      resultText.textContent = level.description;

      ringLevel.textContent = levelKey;
      ringScore.textContent = score + " / " + questions.length;
      if (ringVal) {
        var radius = ringVal.r.baseVal.value;
        var circumference = 2 * Math.PI * radius;
        ringVal.style.strokeDasharray = circumference + " " + circumference;
        ringVal.style.strokeDashoffset = String(circumference);
        window.setTimeout(function () {
          ringVal.style.strokeDashoffset = String(circumference * (1 - score / questions.length));
        }, 120);
      }

      ctaTitle.textContent = level.ctaTitle;
      ctaText.textContent = level.ctaText;

      // Разбор ответов
      var reviewHtml = "";
      questions.forEach(function (item, index) {
        var user = answers[index];
        var correct = user === item.correct;
        reviewHtml += '<li class="quiz-review__item' + (correct ? "" : " is-wrong") + '">' +
          '<div class="quiz-review__q"><span class="quiz-review__mark" aria-hidden="true">' + (correct ? "✓" : "✗") + '</span><span>' + (index + 1) + '. ' + item.q + '</span></div>' +
          '<p class="quiz-review__a">Ваш ответ: <strong>' + (user === null ? "нет ответа" : item.options[user]) + '</strong>' +
          (correct ? ' — верно' : '<br>Правильный ответ: <strong>' + item.options[item.correct] + '</strong>') +
          '</p></li>';
      });
      reviewList.innerHTML = reviewHtml;

      if (ctaBtn) {
        ctaBtn.onclick = function () {
          if (window.MotivatorUI && window.MotivatorUI.openConsult) {
            window.MotivatorUI.openConsult({
              comment: "Результат English Test: уровень " + levelKey + " (" + score + " из " + questions.length + " правильных ответов). Хочу подобрать программу обучения."
            });
          }
        };
      }

      // Плавно показываем результат
      window.setTimeout(function () {
        resultScreen.scrollIntoView({ behavior: scrollBehavior, block: "start" });
      }, 60);
    };

    var finish = function () {
      if (finished) return;
      finished = true;
      showResult();
      barEl.style.width = "100%";
    };

    var start = function () {
      finished = false;
      answers = new Array(questions.length).fill(null);
      current = 0;
      startScreen.hidden = true;
      resultScreen.hidden = true;
      playScreen.hidden = false;
      render(false);
      if (questionRegion) questionRegion.focus({ preventScroll: true });
      playScreen.scrollIntoView({ behavior: scrollBehavior, block: "start" });
    };

    beginBtn.addEventListener("click", start);

    if (againBtn) {
      againBtn.addEventListener("click", function () {
        resultScreen.hidden = true;
        startScreen.hidden = false;
        start();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
