const authSection = document.getElementById("auth-section");
const catalogSection = document.getElementById("catalog-section");
const accountBar = document.getElementById("account-bar");
const authForm = document.getElementById("auth-form");
const authTitle = document.getElementById("auth-title");
const authSubmit = document.getElementById("auth-submit");
const authSwitchPrompt = document.getElementById("auth-switch-prompt");
const authSwitchButton = document.getElementById("auth-switch-button");
const authMessage = document.getElementById("auth-message");
const catalogMessage = document.getElementById("catalog-message");
const movieForm = document.getElementById("movie-form");
const movieFormTitle = document.getElementById("movie-form-title");
const movieSubmit = document.getElementById("movie-submit");
const cancelEditButton = document.getElementById("cancel-edit");
const movieList = document.getElementById("movie-list");
const emptyState = document.getElementById("empty-state");
const movieCount = document.getElementById("movie-count");

const config = window.firebaseConfig;
const configIsReady = config &&
  config.apiKey && !config.apiKey.startsWith("REEMPLAZAR") &&
  config.projectId && !config.projectId.startsWith("REEMPLAZAR") &&
  config.authDomain && !config.authDomain.startsWith("REEMPLAZAR") &&
  config.appId && !config.appId.startsWith("REEMPLAZAR");

if (!configIsReady) {
  showMessage(authMessage, "Completá los datos de tu proyecto en firebase-config.js para comenzar.");
  authSubmit.disabled = true;
  authSwitchButton.disabled = true;
  document.getElementById("auth-email").disabled = true;
  document.getElementById("auth-password").disabled = true;
} else {
  firebase.initializeApp(config);
  const auth = firebase.auth();
  const db = firebase.firestore();

  let isRegisterMode = false;
  let currentUser = null;
  let editingMovieId = null;
  let stopWatchingMovies = null;

  authSwitchButton.addEventListener("click", function () {
    isRegisterMode = !isRegisterMode;
    authTitle.textContent = isRegisterMode ? "Crear cuenta" : "Iniciar sesión";
    authSubmit.textContent = isRegisterMode ? "Crear cuenta" : "Ingresar";
    authSwitchPrompt.textContent = isRegisterMode ? "¿Ya tenés cuenta?" : "¿No tenés cuenta?";
    authSwitchButton.textContent = isRegisterMode ? "Iniciar sesión" : "Crear una";
    document.getElementById("auth-password").autocomplete = isRegisterMode ? "new-password" : "current-password";
    clearMessage(authMessage);
  });

  authForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    clearMessage(authMessage);
    setBusy(authSubmit, true);

    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;

    try {
      if (isRegisterMode) {
        await auth.createUserWithEmailAndPassword(email, password);
      } else {
        await auth.signInWithEmailAndPassword(email, password);
      }
    } catch (error) {
      showMessage(authMessage, authErrorMessage(error));
    } finally {
      setBusy(authSubmit, false);
    }
  });

  document.getElementById("logout-button").addEventListener("click", async function () {
    try {
      await auth.signOut();
    } catch (error) {
      showMessage(catalogMessage, authErrorMessage(error));
    }
  });

  movieForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (!currentUser) {
      showMessage(catalogMessage, "Iniciá sesión para guardar películas.");
      return;
    }

    clearMessage(catalogMessage);
    setBusy(movieSubmit, true);

    const movie = {
      title: document.getElementById("movie-title").value.trim(),
      director: document.getElementById("movie-director").value.trim(),
      genre: document.getElementById("movie-genre").value.trim(),
      year: Number(document.getElementById("movie-year").value),
      status: document.getElementById("movie-status").value,
      ownerUid: currentUser.uid
    };

    try {
      if (editingMovieId) {
        await userMovies().doc(editingMovieId).update(movie);
        showMessage(catalogMessage, "Película actualizada.", true);
      } else {
        movie.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        await userMovies().add(movie);
        showMessage(catalogMessage, "Película agregada.", true);
      }
      resetMovieForm();
    } catch (error) {
      showMessage(catalogMessage, firestoreErrorMessage(error));
    } finally {
      setBusy(movieSubmit, false);
    }
  });

  cancelEditButton.addEventListener("click", resetMovieForm);

  auth.onAuthStateChanged(function (user) {
    currentUser = user;
    clearMessage(authMessage);
    clearMessage(catalogMessage);

    if (stopWatchingMovies) {
      stopWatchingMovies();
      stopWatchingMovies = null;
    }

    authSection.hidden = Boolean(user);
    catalogSection.hidden = !user;
    accountBar.hidden = !user;
    document.getElementById("account-email").textContent = user ? user.email : "";
    resetMovieForm();
    movieList.replaceChildren();
    emptyState.hidden = true;
    updateCount(0);

    if (user) {
      watchMovies();
    }
  });

  function userMovies() {
    return db.collection("users").doc(currentUser.uid).collection("movies");
  }

  function watchMovies() {
    stopWatchingMovies = userMovies()
      .orderBy("createdAt", "desc")
      .onSnapshot(function (snapshot) {
        movieList.replaceChildren();
        snapshot.forEach(function (document) {
          movieList.appendChild(createMovieCard(document.id, document.data()));
        });
        emptyState.hidden = !snapshot.empty;
        updateCount(snapshot.size);
      }, function (error) {
        showMessage(catalogMessage, firestoreErrorMessage(error));
      });
  }

  function createMovieCard(id, movie) {
    const card = document.createElement("article");
    card.className = "movie-card";

    const status = document.createElement("span");
    status.className = movie.status === "Vista" ? "movie-status" : "movie-status unwatched";
    status.textContent = movie.status;

    const title = document.createElement("h3");
    title.textContent = movie.title;

    const director = document.createElement("p");
    director.textContent = "Dirigida por " + movie.director;

    const details = document.createElement("p");
    details.textContent = movie.genre + " · " + movie.year;

    const actions = document.createElement("div");
    actions.className = "movie-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "button button-secondary";
    editButton.textContent = "Editar";
    editButton.addEventListener("click", function () {
      beginEdit(id, movie);
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "button button-danger";
    deleteButton.textContent = "Eliminar";
    deleteButton.addEventListener("click", function () {
      deleteMovie(id, movie.title, deleteButton);
    });

    actions.append(editButton, deleteButton);
    card.append(status, title, director, details, actions);
    return card;
  }

  function beginEdit(id, movie) {
    editingMovieId = id;
    document.getElementById("movie-title").value = movie.title;
    document.getElementById("movie-director").value = movie.director;
    document.getElementById("movie-genre").value = movie.genre;
    document.getElementById("movie-year").value = movie.year;
    document.getElementById("movie-status").value = movie.status;
    movieFormTitle.textContent = "Editar película";
    movieSubmit.textContent = "Guardar cambios";
    cancelEditButton.hidden = false;
    clearMessage(catalogMessage);
    document.getElementById("movie-title").focus();
    movieForm.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function deleteMovie(id, title, button) {
    if (!window.confirm('¿Eliminar "' + title + '" de tu catálogo?')) {
      return;
    }

    button.disabled = true;
    clearMessage(catalogMessage);
    try {
      await userMovies().doc(id).delete();
      showMessage(catalogMessage, "Película eliminada.", true);
      if (editingMovieId === id) {
        resetMovieForm();
      }
    } catch (error) {
      button.disabled = false;
      showMessage(catalogMessage, firestoreErrorMessage(error));
    }
  }

  function resetMovieForm() {
    movieForm.reset();
    editingMovieId = null;
    movieFormTitle.textContent = "Agregar película";
    movieSubmit.textContent = "Guardar película";
    cancelEditButton.hidden = true;
  }

  function updateCount(count) {
    movieCount.textContent = count + (count === 1 ? " película" : " películas");
  }
}

function showMessage(element, message, isSuccess) {
  element.textContent = message;
  element.classList.toggle("success", Boolean(isSuccess));
}

function clearMessage(element) {
  element.textContent = "";
  element.classList.remove("success");
}

function setBusy(button, isBusy) {
  button.disabled = isBusy;
}

function authErrorMessage(error) {
  const messages = {
    "auth/email-already-in-use": "Ese correo ya tiene una cuenta.",
    "auth/invalid-email": "Ingresá un correo válido.",
    "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
    "auth/user-not-found": "No encontramos una cuenta con ese correo.",
    "auth/wrong-password": "La contraseña no es correcta.",
    "auth/invalid-credential": "El correo o la contraseña no son correctos.",
    "auth/too-many-requests": "Hubo demasiados intentos. Esperá un momento y probá de nuevo."
  };
  return messages[error.code] || "No se pudo completar la autenticación. " + error.message;
}

function firestoreErrorMessage(error) {
  if (error.code === "permission-denied") {
    return "Firebase rechazó la operación. Revisá que hayas desplegado firestore.rules y que tu sesión siga activa.";
  }
  return "No se pudo completar la operación en Firestore. " + error.message;
}
