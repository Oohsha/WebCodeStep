const show = document.getElementById("show");
const tags = "h1 h2 p a img div span ul ol li label input button".split(" ");
const attrs = "id src alt href for type placeholder".split(" ");

window.addEventListener("message", readCode, { once: true });

function readCode(event) {
  if (window === parent || event.source !== parent || !event.data) return;

  const data = event.data;
  const code = data.text;
  const problem = data.item;
  const stepIndex = data.group;
  const mode = data.mode;
  const checkAnswer = mode === "run";
  let error = "";

  try {
    if (data.lang === "html") error = playHtml(code, problem, stepIndex, checkAnswer, mode);
    if (data.lang === "css") error = playCss(code, problem, stepIndex, checkAnswer);
    if (data.lang === "js") error = playJs(code, problem, stepIndex, checkAnswer, mode);
  } catch (e) {
    if (e.name === "SyntaxError") {
      error = "문법을 확인해 보세요. 빈칸이나 빠진 괄호가 있나요?";
    } else {
      error = "실행 중에 멈췄어요. " + e.message;
    }
  }

  if (checkAnswer) parent.postMessage({ id: data.id, error: error }, "*");
}

function makeHtml(text) {
  const page = document.createElement("template");
  page.innerHTML = text;

  for (const el of page.content.querySelectorAll("*")) {
    if (!tags.includes(el.localName)) {
      el.remove();
      continue;
    }
    for (const name of el.getAttributeNames()) {
      if (!attrs.includes(name)) el.removeAttribute(name);
    }
    if (el.hasAttribute("href") && !/^#[a-z]+$/.test(el.getAttribute("href"))) {
      el.removeAttribute("href");
    }
    if (el.hasAttribute("src") && !/^images\/(workshop-background|guide-sprites)\.png$/.test(el.getAttribute("src"))) {
      el.removeAttribute("src");
    }
  }
  return page.content;
}

function pic(name) {
  const icon = document.createElement("span");
  icon.className = "pic " + name;
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

function partPic(name) {
  if (name === "전구" || name === "불 켜기") return "bulb";
  if (name === "나사") return "screw";
  if (name === "테이프") return "tape";
  if (name === "건전지") return "battery";
  if (name === "문 열기") return "door";
  if (name === "충분" || name === "작업 중") return "green";
  if (name === "부족" || name === "대기 중") return "amber";
  return "parcel";
}

function drawHtml(stepIndex, problem) {
  const badges = ["sign", "door", "frame", "clip", "robot"];
  const badge = pic(badges[stepIndex]);
  badge.classList.add("badge");
  show.prepend(badge);

  if (stepIndex === 1) {
    const room = show.querySelector("div");
    const icons = { "#desk": "desk", "#box": "locker", "#done": "robot" };
    if (room) room.className = "stamp " + icons[problem.check.split(":")[1]];
  }

  for (const row of show.querySelectorAll("li")) {
    const name = row.textContent.trim();
    if (name) row.className = "stamp " + partPic(name);
  }

  const photo = show.querySelector("img");
  if (photo) {
    const note = document.createElement("div");
    note.className = "hint";
    note.textContent = "사진이 들어올 자리예요.";
    if (photo.getAttribute("src")) {
      const alt = photo.getAttribute("alt");
      note.textContent = alt ? "사진 설명 · " + alt : "사진 설명이 비어 있어요.";
    }
    photo.after(note);
  }
}

function playHtml(text, problem, stepIndex, checkAnswer, mode) {
  show.replaceChildren(makeHtml(text));
  show.className = "room";
  if (stepIndex === 1) show.classList.add("link");
  if (!text.trim() && mode === "start") {
    show.textContent = "HTML을 작성하면 여기에 나타나요.";
  }
  drawHtml(stepIndex, problem);
  if (!checkAnswer) return "";

  const expected = makeHtml(problem.answer);
  const rule = problem.check.split(":");
  const actualEls = findTopTags(show, rule[0]);
  const goalEls = findTopTags(expected, rule[0]);
  if (actualEls.length !== goalEls.length) return "필요한 태그가 모두 들어 있는지 확인해 보세요.";

  for (let i = 0; i < goalEls.length; i++) {
    if (!sameTag(actualEls[i], goalEls[i])) {
      return "태그의 순서, 글자, 속성 값이 목표와 같은지 확인해 보세요.";
    }
  }
  const link = rule[1];
  if (link) {
    const myLink = show.querySelector(link);
    const goalLink = expected.querySelector(link);
    if (!sameTag(myLink, goalLink)) {
      return "링크의 # 뒤 이름과 연결할 칸의 id가 같은지 확인해 보세요.";
    }
  }
  return "";
}

function findTopTags(box, selector) {
  const found = [];
  for (const tag of box.children) {
    if (tag.matches(selector)) found.push(tag);
  }
  return found;
}

function sameTag(myTag, goalTag) {
  if (!myTag || !goalTag) return false;
  if (myTag.localName !== goalTag.localName) return false;

  const isList = myTag.localName === "ul" || myTag.localName === "ol";
  if (!isList && myTag.textContent.trim() !== goalTag.textContent.trim()) return false;

  for (const attr of goalTag.attributes) {
    if (myTag.getAttribute(attr.name) !== attr.value) return false;
  }
  if (myTag.children.length !== goalTag.children.length) return false;
  for (let i = 0; i < goalTag.children.length; i++) {
    if (!sameTag(myTag.children[i], goalTag.children[i])) return false;
  }
  return true;
}

function showScene(name) {
  const scene = document.querySelector(name);
  show.appendChild(scene);
  scene.hidden = false;
  return scene;
}

function playCss(text, problem, stepIndex, checkAnswer) {
  if (stepIndex < 2) {
    if (problem.box === "crate") {
      showScene(".part-box");
    } else {
      showScene(".sign-box");
    }
  } else if (stepIndex === 2) {
    showScene(".colors");
  } else {
    const layout = showScene(".layout");
    if (stepIndex === 3) layout.lastElementChild.remove();
  }

  const style = document.createElement("style");
  document.head.appendChild(style);
  style.textContent = text;
  if (!checkAnswer) return "";
  const checks = problem.check.split(";");
  const actual = cssValues(checks);
  style.textContent = problem.answer;
  const expected = cssValues(checks);
  style.textContent = text;
  if (actual.join("\n") !== expected.join("\n")) {
    return "상자를 목표와 비교해 보세요. 선택자, 속성 이름과 값을 확인해요.";
  }
  return "";
}

function cssValues(checks) {
  const values = [];
  for (const check of checks) {
    const rule = check.split("|");
    const box = show.querySelector(rule[0]);
    const props = rule[1].split(",");
    const style = getComputedStyle(box);
    for (const prop of props) {
      let value = style.getPropertyValue(prop);
      if (prop === "grid-template-columns") value = gridCols(value);
      values.push(value);
    }
  }
  return values;
}

function gridCols(value) {
  const cols = value.replace(/repeat\((\d+),\s*([^()]+)\)/g, function (match, count, width) {
    const column = width.trim() + " ";
    return column.repeat(Number(count)).trim();
  });
  return cols.replace(/\s+/g, " ").trim();
}

function addParts(box, values) {
  const pieces = document.createElement("div");
  pieces.className = "pieces";
  if (typeof values === "number") {
    for (let i = 0; i < values; i++) pieces.appendChild(pic("parcel"));
  } else {
    for (const value of values) {
      const icon = pic(partPic(value));
      icon.title = value;
      pieces.appendChild(icon);
    }
  }
  box.appendChild(pieces);
}

function drawTrays(art) {
  const trays = document.createElement("div");
  trays.className = "trays";
  for (const entry of art) {
    const name = entry[0];
    const values = entry[1];
    const tray = document.createElement("div");
    tray.className = "tray";
    const title = document.createElement("b");
    title.className = "stamp crate";
    title.textContent = name;
    if (typeof values === "number") {
      title.textContent += " " + values + "개";
    } else {
      tray.setAttribute("aria-label", name + " · " + values.join(", "));
    }
    tray.appendChild(title);
    addParts(tray, values);
    trays.appendChild(tray);
  }
  show.appendChild(trays);

  const result = document.createElement("div");
  result.className = "result";
  result.textContent = "실행하면 여기에 결과가 나와요.";
  show.appendChild(result);
  return result;
}

function drawLines(result, lines, labels = []) {
  result.textContent = "코드 출력";
  if (lines.length === 0) result.textContent = "출력이 없어요.";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const row = document.createElement("div");
    row.className = "line";
    const name = line.replace(/^부품: /, "");
    const count = Number(line);
    const heading = labels[i] || "";
    row.textContent = heading + (line || "(빈 줄)");
    if (/^\d+$/.test(line) && count <= 24) {
      if (count > 0) addParts(row, count);
    } else {
      const icon = partPic(name);
      if (icon !== "parcel") row.classList.add("stamp", icon);
    }
    result.appendChild(row);
  }
}

function playIf(text, result, checkAnswer) {
  const runIf = new Function("console", "count", text);
  const answerForTwo = [];
  const answerForThree = [];
  runIf(makeConsole(answerForTwo), 2);
  runIf(makeConsole(answerForThree), 3);

  const labels = [];
  for (let i = 0; i < answerForTwo.length; i++) labels.push("2개일 때 · ");
  for (let i = 0; i < answerForThree.length; i++) labels.push("3개일 때 · ");
  drawLines(result, answerForTwo.concat(answerForThree), labels);

  const two = answerForTwo.join("\n");
  const three = answerForThree.join("\n");
  if (checkAnswer && (two !== "부족" || three !== "충분")) {
    return "2개일 때는 ‘부족’, 3개일 때는 ‘충분’이 나오는지 확인해 보세요.";
  }
  return "";
}

function playFunction(text, result, checkAnswer) {
  const script = new Function("console", text + "\nreturn part;");
  const part = script(makeConsole([]));
  const first = part("전구");
  const second = part("테이프");
  drawLines(result, [String(first), String(second)]);

  if (checkAnswer && (first !== "부품: 전구" || second !== "부품: 테이프")) {
    return "어떤 이름을 넣어도 앞에 ‘부품: ’을 붙여서 return해 보세요.";
  }
  return "";
}

function makeConsole(lines) {
  const console = {};
  console.log = function (...values) {
    lines.push(values.join(" "));
  };
  return console;
}

function playJs(text, problem, stepIndex, checkAnswer, mode) {
  if (stepIndex === 4) return playButton(text, problem, checkAnswer, mode);

  const result = drawTrays(problem.art);
  if (mode === "start") return "";
  if (problem.check === "if") return playIf(text, result, checkAnswer);
  if (problem.check === "fn") return playFunction(text, result, checkAnswer);

  const lines = [];
  const script = new Function("console", text);
  script(makeConsole(lines));
  drawLines(result, lines);
  if (checkAnswer && lines.join("\n") !== problem.check) {
    return "오른쪽에 나온 값과 문제에서 원하는 값을 비교해 보세요.";
  }
  return "";
}

function playButton(text, problem, checkAnswer, mode) {
  showScene(".machine");
  const isStartButton = problem.check === "click";
  const button = document.getElementById("go");
  const label = document.getElementById("text");

  if (isStartButton) {
    button.textContent = "시작";
    label.textContent = "대기 중";
    label.className = "stamp amber";
    label.hidden = false;
  }
  if (mode === "start") return "";
  const runButtonCode = new Function(text);
  runButtonCode();
  if (isStartButton) {
    button.addEventListener("click", function () {
      if (label.textContent === "작업 중") {
        label.className = "stamp green";
      } else {
        label.className = "stamp amber";
      }
    });
  }
  if (!checkAnswer) {
    if (mode === "goal") button.click();
    return "";
  }

  let startsRight = label.hidden;
  if (isStartButton) startsRight = label.textContent === "대기 중";
  if (!startsRight) {
    return "시작할 때의 상태는 그대로 두고, 버튼을 눌렀을 때만 바꿔요.";
  }

  button.click();
  let opensRight = !label.hidden;
  if (isStartButton) opensRight = label.textContent === "작업 중";
  if (!opensRight) {
    return "버튼을 눌렀을 때 오른쪽 상태가 바뀌는지 확인해 보세요.";
  }
  if (problem.check === "toggle") {
    button.click();
    if (!label.hidden) return "버튼을 한 번 더 누르면 메뉴가 닫혀야 해요.";
    button.click();
    if (label.hidden) return "닫은 메뉴를 다시 열 수 있어야 해요.";
  }
  return "";
}
