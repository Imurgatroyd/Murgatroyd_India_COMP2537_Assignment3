const DIFFICULTIES = {
  easy: { pairs: 3, time: 60 },
  medium: { pairs: 6, time: 90 },
  hard: { pairs: 10, time: 120 },
};

let state = {
  difficulty:   "medium",
  firstCard:    null,
  secondCard:   null,
  lockBoard:    false,
  clicks:       0,
  matchedPairs: 0,
  totalPairs:   0,
  timerID:      null,
  timeLeft:     0,
  gameActive:   false,
  powerupUsed:  false,
}

//Getting all of the pokemon needed for the round
async function fetchPokemon(n) {
  const listRes = await fetch("https://pokeapi.co/api/v2/pokemon?limit=1025");
  const listData = await listRes.json();
  const allPokemon = listData.results;

  const shuffled = allPokemon.sort(() => Math.random() - 0.5);
  const chosen = shuffled.slice(0, n);

  const details = await Promise.all(
    chosen.map(p => fetch(p.url).then(r => r.json()))
  );

  return details.map(d => ({
    name: d.name,
    img: d.sprites.other["officical-artwork"].front_default,
  }));
}

//Building the grid for the cards 
function buildGrid(pokemonArray) {
  const $grid = $("#game_grid").empty();

  const pairs = [...pokemonArray, ...pokemonArray].sort(() => Math.random() - 0.5);

  pairs.forEach(({ name, img }) => {

    const $card = $(`
      <div class="card" data-name="${name}">
        <div class="card_inner">
          <img class="front_face" src="${img}" alt="${name}">
          <div class="back_face"></div>
        </div>
      </div>
    `);

    $grid.append($card);
  });

  $(".card").on("click", onCardClick);
}

//Functionality of what happens when player clicks card (match or no match)
function onCardClick() {
  const $card = $(this);

  if (state.lockBoard) return;
  if ($card.hasClass("matched")) return;
  if (state.firstCard && $card.is(state.firstCard)) return;

  $card.addClass("flip");

  if (!state.firstCard) {
    state.firstCard = $card;
    return;
  }

  state.secondCard = $card;
  state.clicks++;
  state.lockBoard = true;
  updateStatus();

  const isMatch = state.firstCard.data("name") === state.secondCard.data("name");

  if (isMatch) {
    state.firstCard.addClass("matched").off("click");
    state.secondCard.addClass("matched").off("click");
    state.matchedPairs++;
    resetPair();
    updateStatus();
    checkWin();
  } else {
    const $first  = state.firstCard;
    const $second = state.secondCard;
    setTimeout(() => {
      $first.removeClass("flip");
      $second.removeClass("flip");
      resetPair();
    }, 1000);
  }
}

//Actions after not matching
function resetPair() {
  state.firstCard  = null;
  state.secondCard = null;
  state.lockBoard  = false;
}


//Starring timer for the game
function startTimer() {
  stopTimer();

  state.timerID = setInterval(() => {
    state.timeLeft--;
    updateStatus();
    if (state.timeLeft <= 0) {
      stopTimer();
      gameLose();
    }
  }, 1000);
}

//Stopping timer for game
function stopTimer() {
  if (state.TimerID) {
    clearInterval(state.timerID);
    state.timerID = null;
  }
}

//Updating all state fields
function updateStatus() {
  const left = state.totalPairs - state.matchedPairs;
  $("#stat_clicks").text(state.clicks);
  $("#stat_matched").text(state.matchedPairs);
  $("#stat_left").text(left);
  $("#stat_total").text(state.totalPairs);
  $("#stat_time").text(state.timeLeft + "s");
}

//Checks if user has won
function checkWin() {
  if (state.matchedPairs === state.totalPairs) {
    stopTimer();
    gameWin();
  }
}

//Actipons for when game is won
function gameWin() {
  state.gameActive = false;
  state.lockBoard  = true;
  showOverlay("You Win!");
}

//Actions for if game is lost
function gameLose() {
  state.gameActive = false;
  state.lockBoard  = true;
  $(".card:not(.matched)").removeClass("flip");
  showOverlay("Game Over!");
}

//Overlay toggles
function showOverlay(msg) {
  $("#overlay_msg").text(msg);
  $("#overlay").removeClass("hidden");
}

function hideOverlay() {
  $("#overlay").addClass("hidden");
}

//Staarting a fresh game
async function startGame() {
  const diff = DIFFICULTIES[state.difficulty];

  stopTimer();
  state.firstCard    = null;
  state.secondCard   = null;
  state.lockBoard    = true;
  state.clicks       = 0;
  state.matchedPairs = 0;
  state.totalPairs   = diff.pairs;
  state.timeLeft     = diff.time;
  state.gameActive   = false;
  state.powerupUsed  = false;

  $("#powerup_btn").prop("disabled", false);
  updateStatus();

  $("#game_grid").html("<p style='padding:20px;color:var(--subtext)'>Loading Pokémon…</p>");

  try {
    const pokemon = await fetchPokemon(diff.pairs);
    buildGrid(pokemon);
    state.lockBoard  = false;
    state.gameActive = true;
    startTimer();
  } catch (err) {
    $("#game_grid").html("<p style='padding:20px;color:red'>Failed to load Pokémon. Check your connection.</p>");
    console.error(err);
  }
}

//resetting game
function resetGame() {
  startGame();
}

//Reavealng all pairs after player loses
function revealAll() {
  if (!state.gameActive || state.powerupUsed) return;

  state.powerupUsed = true;
  state.lockBoard   = true;
  $("#powerup_btn").prop("disabled", true);

  const $unmatched = $(".card:not(.matched)");
  $unmatched.addClass("flip");

  setTimeout(() => {
    $unmatched.each(function () {
      const $c = $(this);
      if (!state.firstCard || !$c.is(state.firstCard)) {
        $c.removeClass("flip");
      }
    });

    state.lockBoard = false;
  }, 2000);
}

//Toggling theme
function toggleTheme() {
  const isDark = $("body").hasClass("dark");
  $("body").toggleClass("dark", !isDark).toggleClass("light", isDark);
  $("#theme_btn").text(isDark ? "Dark" : "Light");
}

//Setting up all buttons
$(document).ready(function () {

  $(".diff-btn").on("click", function () {
    $(".diff-btn").removeClass("active");
    $(this).addClass("active");
    state.difficulty = $(this).data("diff");
  });

  $("#start_btn").on("click", startGame);
  $("#reset_btn").on("click", resetGame);
  $("#powerup_btn").on("click", revealAll);
  $("#theme_btn").on("click", toggleTheme);

  $("#overlay_close").on("click", function () {
    hideOverlay();
    startGame();
  });

});