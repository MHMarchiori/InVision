let lastSelection = null;
let selectionStart = null;
const selectionDelay = 1000;

const smoothWindow = 10;
let gazeHistory = [];

const categories = {
  "Comunicação básica": [
    "Olá, tudo bem?",
    "Sim",
    "Não",
    "Obrigado",
    "Por favor",
    "Até logo",
    "Desculpe"
  ],
  "Necessidades do dia a dia": [
    "Preciso de ajuda",
    "Estou com fome",
    "Estou com sede",
    "Quero ir ao banheiro",
    "Estou cansado",
    "Quero descansar",
    "Está muito frio",
    "Está muito quente"
  ],
  "Situações de saúde": [
    "Estou com dor",
    "Estou com falta de ar",
    "Estou com tontura",
    "Preciso de remédio",
    "Quero falar com o médico",
    "Quero falar com a enfermeira"
  ],
  "Interação social": [
    "Como você está?",
    "Pode repetir, por favor?",
    "Estou feliz",
    "Estou triste",
    "Vamos conversar",
    "Quero sair",
    "Quero música"
  ]
};

let currentList = Object.keys(categories);
let currentMenu = null;
let appStarted = false;

document.getElementById("startButton").addEventListener("click", startApp);

async function startApp() {
  if (appStarted) return;
  appStarted = true;

  renderPhrases(currentList);

  document.getElementById("startButton").style.display = "none";
  document.getElementById("startText").style.display = "none";
  document.getElementById("phrases").style.display = "flex";

  if (typeof webgazer === "undefined") {
    alert("WebGazer não carregou.");
    console.error("WebGazer não está disponível.");
    appStarted = false;
    return;
  }

  try {
    console.log("Iniciando WebGazer...");

    webgazer.setGazeListener(handleGaze);

    if (typeof webgazer.setTracker === "function") {
      webgazer.setTracker("TFFacemesh");
    }

    await webgazer.begin();

    setTimeout(() => {
      try {
        if (typeof webgazer.showVideo === "function") {
          webgazer.showVideo(false);
        }

        if (typeof webgazer.showPredictionPoints === "function") {
          webgazer.showPredictionPoints(false);
        }

        if (typeof webgazer.showFaceOverlay === "function") {
          webgazer.showFaceOverlay(false);
        }

        if (typeof webgazer.showFaceFeedbackBox === "function") {
          webgazer.showFaceFeedbackBox(false);
        }

        console.log("WebGazer iniciado com sucesso");
      } catch (postInitError) {
        console.error("Erro após inicialização do WebGazer:", postInitError);
      }
    }, 1000);
  } catch (error) {
    console.error("Erro ao iniciar WebGazer:", error);
    alert("Não foi possível iniciar o rastreamento ocular. Verifique a câmera e os arquivos do MediaPipe.");
    appStarted = false;
  }
}

function handleGaze(data) {
  if (!data || typeof data.x !== "number" || typeof data.y !== "number") {
    return;
  }

  gazeHistory.push(data.x);
  if (gazeHistory.length > smoothWindow) {
    gazeHistory.shift();
  }

  const avgX = gazeHistory.reduce((a, b) => a + b, 0) / gazeHistory.length;
  const screenMiddle = window.innerWidth / 2;
  const y = data.y;

  const leftDiv = document.getElementById("left");
  const rightDiv = document.getElementById("right");
  const backBtn = document.getElementById("backButton");

  if (!leftDiv || !rightDiv) {
    return;
  }

  let currentSelection = null;

  if (y < window.innerHeight - 150) {
    currentSelection = avgX < screenMiddle ? "left" : "right";

    leftDiv.classList.toggle("highlight", currentSelection === "left");
    rightDiv.classList.toggle("highlight", currentSelection === "right");

    if (backBtn) {
      backBtn.classList.remove("highlight");
    }
  } else if (backBtn) {
    currentSelection = "back";
    backBtn.classList.add("highlight");
    leftDiv.classList.remove("highlight");
    rightDiv.classList.remove("highlight");
  }

  if (currentSelection !== lastSelection) {
    lastSelection = currentSelection;
    selectionStart = Date.now();
    return;
  }

  if (
    currentSelection &&
    selectionStart &&
    Date.now() - selectionStart > selectionDelay
  ) {
    if (currentSelection === "back") {
      goBackToMainMenu();
    } else {
      handleSelection(currentSelection);
    }

    selectionStart = Date.now() + 2000;
  }
}

function renderPhrases(phrases) {
  const mid = Math.ceil(phrases.length / 2);
  const container = document.getElementById("phrases");

  container.innerHTML = `
    <div id="left" class="side">
      ${phrases.slice(0, mid).map((p) => `<p>${p}</p>`).join("")}
    </div>
    <div class="divider"></div>
    <div id="right" class="side">
      ${phrases.slice(mid).map((p) => `<p>${p}</p>`).join("")}
    </div>
  `;

  document.getElementById("backButtonContainer").style.display =
    currentMenu ? "block" : "none";

  lastSelection = null;
  selectionStart = null;
}

function handleSelection(side) {
  const items = Array.from(document.querySelectorAll(`#${side} p`)).map(
    (p) => p.textContent
  );

  if (items.length === 0) return;

  if (items.length === 1) {
    const choice = items[0];

    if (!currentMenu && categories[choice]) {
      currentMenu = choice;
      currentList = categories[currentMenu];
      renderPhrases(currentList);
    } else {
      speak(choice);
    }
    return;
  }

  renderPhrases(items);
}

function speak(text) {
  if (!("speechSynthesis" in window)) {
    alert("Seu navegador não suporta síntese de voz.");
    return;
  }

  window.speechSynthesis.cancel();

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "pt-BR";
  utter.rate = 1;
  utter.pitch = 1;
  utter.volume = 1;

  utter.onend = () => {
    if (currentMenu && categories[currentMenu]) {
      currentList = categories[currentMenu];
      renderPhrases(currentList);
    }
  };

  window.speechSynthesis.speak(utter);
}

function goBackToMainMenu() {
  currentMenu = null;
  currentList = Object.keys(categories);
  renderPhrases(currentList);
}

window.addEventListener("beforeunload", () => {
  try {
    if (typeof webgazer !== "undefined" && typeof webgazer.end === "function") {
      webgazer.end();
    }
  } catch (error) {
    console.warn("Erro ao encerrar WebGazer:", error);
  }
});