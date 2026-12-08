const STORAGE_KEY = "flashcards-data";

let decks = loadDecks();
let currentDeck = null;
let editingCardId = null;
let queue = [];
let total = 0;
let knewFirstTry = 0;
let missed = [];

const $ = (id) => document.getElementById(id);

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function makeCard(front, back) {
  return { id: newId(), front: front, back: back };
}

function loadDecks() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    return JSON.parse(saved);
  }
  return [
    {
      id: newId(),
      name: "Capitals",
      cards: [
        makeCard("Kazakhstan", "Astana"),
        makeCard("Japan", "Tokyo"),
        makeCard("France", "Paris"),
        makeCard("Canada", "Ottawa"),
        makeCard("Italy", "Rome")
      ]
    },
    {
      id: newId(),
      name: "Java basics",
      cards: [
        makeCard("What does JVM stand for?", "Java Virtual Machine"),
        makeCard("Keyword to create an object", "new"),
        makeCard("Type for true / false values", "boolean"),
        makeCard("Method where a program starts", "main"),
        makeCard("Symbol at the end of a statement", ";")
      ]
    }
  ];
}

function saveDecks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
}

function showScreen(name, title) {
  ["homeScreen", "deckScreen", "studyScreen", "doneScreen"].forEach((screen) => {
    $(screen).classList.toggle("hidden", screen !== name);
  });
  $("backBtn").classList.toggle("hidden", name === "homeScreen");
  $("title").textContent = title;
}

function cardWord(count) {
  return count === 1 ? "1 card" : count + " cards";
}

function renderHome() {
  const list = $("deckList");
  list.innerHTML = "";
  if (decks.length === 0) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No decks yet. Add your first deck below.";
    list.appendChild(empty);
  }
  decks.forEach((deck) => {
    const item = document.createElement("div");
    item.className = "deck";
    const info = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = deck.name;
    const count = document.createElement("p");
    count.className = "muted";
    count.textContent = cardWord(deck.cards.length);
    const arrow = document.createElement("span");
    arrow.className = "arrow";
    arrow.textContent = "›";
    info.appendChild(name);
    info.appendChild(count);
    item.appendChild(info);
    item.appendChild(arrow);
    item.addEventListener("click", () => openDeck(deck.id));
    list.appendChild(item);
  });
  showScreen("homeScreen", "Flashcards");
}

function openDeck(id) {
  currentDeck = decks.find((deck) => deck.id === id);
  resetCardForm();
  $("searchInput").value = "";
  $("renameForm").classList.add("hidden");
  renderDeck();
  showScreen("deckScreen", currentDeck.name);
}

function linearSearch(cards, query) {
  const text = query.trim().toLowerCase();
  const result = [];
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    if (card.front.toLowerCase().includes(text) || card.back.toLowerCase().includes(text)) {
      result.push(card);
    }
  }
  return result;
}

function renderDeck() {
  const cards = linearSearch(currentDeck.cards, $("searchInput").value);
  const list = $("cardList");
  list.innerHTML = "";
  $("studyBtn").disabled = currentDeck.cards.length === 0;
  if ($("searchInput").value.trim() === "") {
    $("cardCount").textContent = cardWord(currentDeck.cards.length);
  } else {
    $("cardCount").textContent = "Found " + cardWord(cards.length);
  }
  cards.forEach((card) => {
    const item = document.createElement("li");
    const text = document.createElement("div");
    text.className = "text";
    const front = document.createElement("b");
    front.textContent = card.front;
    const back = document.createElement("span");
    back.className = "muted";
    back.textContent = card.back;
    text.appendChild(front);
    text.appendChild(back);
    const actions = document.createElement("div");
    actions.className = "actions";
    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startEdit(card));
    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "danger";
    deleteBtn.addEventListener("click", () => deleteCard(card.id));
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    item.appendChild(text);
    item.appendChild(actions);
    list.appendChild(item);
  });
}

function resetCardForm() {
  editingCardId = null;
  $("cardForm").reset();
  $("cardSubmit").textContent = "Add card";
  $("cancelEdit").classList.add("hidden");
}

function startEdit(card) {
  editingCardId = card.id;
  $("frontInput").value = card.front;
  $("backInput").value = card.back;
  $("cardSubmit").textContent = "Save card";
  $("cancelEdit").classList.remove("hidden");
  $("frontInput").focus();
}

function deleteCard(id) {
  if (!confirm("Delete this card?")) return;
  currentDeck.cards = currentDeck.cards.filter((card) => card.id !== id);
  saveDecks();
  renderDeck();
}

function shuffle(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = cards[i];
    cards[i] = cards[j];
    cards[j] = temp;
  }
  return cards;
}

function startStudy() {
  queue = shuffle(currentDeck.cards.slice());
  total = queue.length;
  knewFirstTry = 0;
  missed = [];
  showScreen("studyScreen", currentDeck.name);
  showCard();
}

function showCard() {
  const card = queue[0];
  const learned = total - queue.length;
  $("flashcard").classList.remove("flipped");
  $("cardFront").textContent = card.front;
  setTimeout(() => {
    $("cardBack").textContent = card.back;
  }, 300);
  $("answerButtons").classList.add("hidden");
  $("hint").classList.remove("hidden");
  $("progressText").textContent = learned + " of " + total + " learned";
  $("progressBar").style.width = (learned / total) * 100 + "%";
}

function flipCard() {
  const card = $("flashcard");
  card.classList.toggle("flipped");
  if (card.classList.contains("flipped")) {
    $("cardBack").textContent = queue[0].back;
    $("answerButtons").classList.remove("hidden");
    $("hint").classList.add("hidden");
  }
}

function answer(knew) {
  const card = queue.shift();
  if (knew) {
    if (!missed.includes(card.id)) {
      knewFirstTry++;
    }
  } else {
    if (!missed.includes(card.id)) {
      missed.push(card.id);
    }
    queue.push(card);
  }
  if (queue.length === 0) {
    finishStudy();
  } else {
    showCard();
  }
}

function finishStudy() {
  $("progressBar").style.width = "100%";
  $("resultText").textContent = "You knew " + knewFirstTry + " of " + total + " cards on the first try.";
  showScreen("doneScreen", currentDeck.name);
}

$("deckForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("deckName").value.trim();
  if (name === "") return;
  decks.push({ id: newId(), name: name, cards: [] });
  saveDecks();
  $("deckForm").reset();
  renderHome();
});

$("cardForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const front = $("frontInput").value.trim();
  const back = $("backInput").value.trim();
  if (front === "" || back === "") return;
  if (editingCardId) {
    const card = currentDeck.cards.find((item) => item.id === editingCardId);
    card.front = front;
    card.back = back;
  } else {
    currentDeck.cards.push(makeCard(front, back));
  }
  saveDecks();
  resetCardForm();
  renderDeck();
});

$("cancelEdit").addEventListener("click", resetCardForm);
$("searchInput").addEventListener("input", renderDeck);
$("studyBtn").addEventListener("click", startStudy);

$("renameBtn").addEventListener("click", () => {
  $("renameInput").value = currentDeck.name;
  $("renameForm").classList.toggle("hidden");
});

$("renameForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("renameInput").value.trim();
  if (name === "") return;
  currentDeck.name = name;
  saveDecks();
  $("renameForm").classList.add("hidden");
  showScreen("deckScreen", currentDeck.name);
});

$("deleteDeckBtn").addEventListener("click", () => {
  if (!confirm("Delete the deck “" + currentDeck.name + "” and all its cards?")) return;
  decks = decks.filter((deck) => deck.id !== currentDeck.id);
  saveDecks();
  renderHome();
});

$("flashcard").addEventListener("click", flipCard);
$("flashcard").addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    flipCard();
  }
});

$("knewBtn").addEventListener("click", () => answer(true));
$("againBtn").addEventListener("click", () => answer(false));
$("restartBtn").addEventListener("click", startStudy);
$("doneBackBtn").addEventListener("click", () => openDeck(currentDeck.id));

$("backBtn").addEventListener("click", () => {
  if ($("deckScreen").classList.contains("hidden")) {
    openDeck(currentDeck.id);
  } else {
    renderHome();
  }
});

function updateOnlineStatus() {
  $("offlineNote").classList.toggle("hidden", navigator.onLine);
}

window.addEventListener("online", updateOnlineStatus);
window.addEventListener("offline", updateOnlineStatus);
updateOnlineStatus();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}

renderHome();
