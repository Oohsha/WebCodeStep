const home = document.querySelector(".home");
const game = document.querySelector(".game");
const cards = document.querySelector(".cards");
const numbers = document.querySelectorAll(".nums button");
const code = document.querySelector("#code");
const view = document.querySelector(".view");
const msg = document.querySelector(".msg");
const next = document.querySelector(".next");
const help = document.querySelector(".help");
const sample = document.querySelector(".sample");

const names = { html: "HTML", css: "CSS", js: "JavaScript" };
const saveName = "webCodeStep-course-1";

let levels;
let save = readSave();
let lang = "html";
let stepIndex = 0;
let questionIndex = 0;
let level;
let question;
let run = 0;
let timer;

async function loadLevels() {
  const info = document.querySelector(".info");
  if (location.protocol === "file:") {
    info.textContent = "웹 섭 키고 오자";
    return;
  }

  try {
    const file = await fetch("levels.json");
    if (!file.ok) throw new Error("levels.json을 읽을 수 없어요.");
    levels = await file.json();
    window.addEventListener("hashchange", showPage);
    showPage();
  } catch {
    info.textContent = "문제를 불러오지 못했어요. levels.json 파일을 확인해 주세요.";
  }
}

function readSave() {
  try {
    return JSON.parse(localStorage.getItem(saveName)) || {};
  } catch {
    return {};
  }
}

function cleared(index = stepIndex) {
  const count = save[lang + index];
  return Number.isInteger(count) && count >= 0 && count <= 3 ? count : 0;
}

function saveClear() {
  save[lang + stepIndex] = Math.max(cleared(), questionIndex + 1);
  try {
    localStorage.setItem(saveName, JSON.stringify(save));
  } catch {
    return false;
  }
  return true;
}

function showPage() {
  clearTimeout(timer);
  run++;
  const path = location.hash.slice(1).split("/");
  lang = path[0];
  if (lang !== "css" && lang !== "js") lang = "html";
  stepIndex = Number(path[1]) - 1;
  level = levels[lang][stepIndex];

  for (const tab of document.querySelectorAll(".tabs a")) {
    tab.classList.toggle("on", tab.hash === "#" + lang);
  }

  if (!level) {
    showHome();
    return;
  }

  const last = Math.min(cleared(), level.items.length - 1);
  const wanted = Number(path[2]) - 1;
  questionIndex = last;
  if (Number.isInteger(wanted) && wanted >= 0 && wanted <= last) questionIndex = wanted;
  if (path[2] && wanted !== questionIndex) history.replaceState(null, "", questionLink(questionIndex));
  showGame();
}

function showHome() {
  home.hidden = false;
  game.hidden = true;
  home.querySelector(".title").textContent = names[lang] + " 단계 선택";
  home.querySelector(".info").textContent = "원하는 단계를 골라요. 단계 안에서는 앞 문제를 풀면 다음 문제가 열려요.";
  cards.textContent = "";

  for (let i = 0; i < levels[lang].length; i++) {
    const card = document.createElement("a");
    card.className = "card";
    card.href = "#" + lang + "/" + (i + 1);

    const title = document.createElement("b");
    title.textContent = (i + 1) + "단계. " + levels[lang][i].name;
    const count = document.createElement("span");
    count.textContent = cleared(i) + " / 3 완료";
    if (cleared(i) === 3) count.textContent += " · 복습하기";

    card.append(title, count);
    cards.appendChild(card);
  }
}

function showGame() {
  question = level.items[questionIndex];

  home.hidden = true;
  game.hidden = false;

  showQuestionText();
  showQuestionHelp();
  showNumbers();
  resetCode();
  window.scrollTo(0, 0);
}

function showQuestionText() {
  const stepNumber = stepIndex + 1;
  const stepText = names[lang] + " · " + stepNumber + "단계 " + level.name;

  game.querySelector(".back").href = "#" + lang;
  game.querySelector(".step").textContent = stepText;
  game.querySelector("h1").textContent = question.name;
  game.querySelector(".task").textContent = question.task;
}

function showQuestionHelp() {
  const tip = help.querySelector(".tip");
  const example = help.querySelector(".example");

  if (question.tip) {
    tip.textContent = question.tip;
    example.hidden = true;
    setHelp(true);
  } else {
    tip.textContent = level.help;
    example.textContent = level.example;
    example.hidden = false;
    setHelp(false);
  }
}

function showNumbers() {
  const count = cleared();
  for (let i = 0; i < numbers.length; i++) {
    const button = numbers[i];
    button.disabled = i >= count || i === questionIndex;
    button.classList.toggle("on", i === questionIndex);
  }
  next.disabled = count <= questionIndex;
  next.textContent = questionIndex === 2 ? "단계 목록" : "다음 문제";
  sample.hidden = count <= questionIndex;
}

function questionLink(number) {
  return "#" + lang + "/" + (stepIndex + 1) + "/" + (number + 1);
}

function pickQuestion(number) {
  if (number >= cleared()) return;
  location.hash = questionLink(number);
}

function nextPage() {
  clearTimeout(timer);
  if (cleared() <= questionIndex) return;
  if (questionIndex === 2) {
    location.hash = lang;
  } else {
    location.hash = questionLink(questionIndex + 1);
  }
}

function setHelp(open) {
  help.hidden = !open;
  game.querySelector(".help-btn").setAttribute("aria-expanded", open);
}

function showHelp() {
  setHelp(help.hidden);
}

function resetCode() {
  code.value = question.start;
  if (code.value) {
    showMsg("빈칸을 채우거나 코드를 고친 뒤 실행을 눌러요.");
  } else {
    showMsg("코드를 직접 쓴 뒤 실행을 눌러요.");
  }
  sendCode(code.value, "start");
}

function showGoal() {
  showMsg("목표 예시예요. 코드를 바꾸고 실행하면 내 결과를 다시 볼 수 있어요.");
  sendCode(question.answer, "goal");
}

function showSample() {
  code.value = question.answer;
  showMsg("풀이 예를 불러왔어요. 수정하고 실행해 볼 수 있어요.");
  sendCode(code.value, "goal");
}

function runCode() {
  showMsg("실행 중이에요.");
  sendCode(code.value, "run");
}

function changeCode() {
  clearTimeout(timer);
  run++;
  showMsg("코드를 바꿨어요. 실행해서 확인해 보세요.");
}

function showMsg(text, color = "") {
  msg.textContent = text;
  msg.className = "msg " + color;
}

function sendCode(text, mode) {
  clearTimeout(timer);
  run++;
  const id = run;
  view.onload = function () {
    if (id === run) {
      view.onload = null;
      view.contentWindow.postMessage({ id, text, mode, lang, group: stepIndex, item: question }, "*");
    }
  };
  view.src = "view.html?run=" + id;
}

function showResult(event) {
  const result = event.data;
  if (event.source !== view.contentWindow || !result || result.id !== run) return;
  if (result.error) {
    showMsg(result.error, "bad");
    return;
  }

  const saved = saveClear();
  showNumbers();
  if (!saved) {
    showMsg("정답이에요. 이 브라우저에서는 새로고침하면 진행 기록이 사라질 수 있어요.", "good");
  } else if (questionIndex === 2) {
    showMsg("이 단계의 세 문제를 모두 풀었어요.", "good");
  } else {
    showMsg("정답이에요. 잠시 뒤 다음 문제로 넘어가요.", "good");
  }

  if (questionIndex < 2) timer = setTimeout(nextPage, 1500);
}

window.addEventListener("message", showResult);
loadLevels();