import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Configuración pública del proyecto Supabase Manhattan Pro.
// Esta es la clave publishable para el navegador. Nunca uses service_role/secret aquí.
const SUPABASE_URL = "https://dzhkmircaybmeomcvvsu.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_hYxmnntI35_X_4MyOtCxdLw_WflrDxoh";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// Menú de navegación y año del footer
const nav = document.querySelector("#nav");
const menuToggle = document.querySelector(".menu-toggle");
menuToggle?.addEventListener("click", () => {
  const expanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!expanded));
  nav?.classList.toggle("active", !expanded);
});
nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  nav.classList.remove("active");
  menuToggle?.setAttribute("aria-expanded", "false");
}));
const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

// Elementos de autenticación: deben coincidir con los ID del HTML.
const modal = document.querySelector("#auth-modal");
const form = document.querySelector("#auth-form");
const title = document.querySelector("#auth-title");
const description = document.querySelector("#auth-description");
const nameField = document.querySelector("#auth-name-field");
const nameInput = document.querySelector("#auth-name");
const emailInput = document.querySelector("#auth-email");
const passwordInput = document.querySelector("#auth-password");
const passwordField = document.querySelector("#auth-password-field");
const submitButton = document.querySelector("#auth-submit");
const forgotButton = document.querySelector("#auth-forgot");
const message = document.querySelector("#auth-message");
const modeButtons = document.querySelectorAll("[data-auth-mode]");
const loginButton = document.querySelector("#open-login");
const registerButton = document.querySelector("#open-register");
const logoutButton = document.querySelector("#sign-out");
const userLabel = document.querySelector("#auth-user-label");

let mode = "login";

function showMessage(text = "", type = "info") {
  if (!message) return;
  message.textContent = text;
  message.dataset.type = type;
}

function setMode(nextMode) {
  mode = nextMode;
  const registering = mode === "register";
  const resetting = mode === "reset";
  const changingPassword = mode === "update-password";

  modeButtons.forEach(button => {
    button.classList.toggle("is-active", button.dataset.authMode === mode);
  });
  if (nameField) nameField.hidden = !registering;
  if (nameInput) nameInput.required = registering;
  if (passwordField) passwordField.hidden = resetting;
  if (passwordInput) {
    passwordInput.required = !resetting;
    passwordInput.autocomplete = changingPassword ? "new-password" : "current-password";
    passwordInput.placeholder = changingPassword ? "Nueva contraseña" : "Tu contraseña";
  }
  if (forgotButton) forgotButton.hidden = registering || resetting || changingPassword;
  if (title) title.textContent = registering ? "Crea tu cuenta" : resetting ? "Recuperar contraseña" : changingPassword ? "Define una nueva contraseña" : "Bienvenido a Manhattan Pro";
  if (description) description.textContent = registering
    ? "Completa tus datos para formar parte de nuestra comunidad."
    : resetting
      ? "Te enviaremos un enlace para restablecer tu contraseña."
      : changingPassword
        ? "Introduce una nueva contraseña para recuperar el acceso."
        : "Ingresa a tu cuenta para continuar.";
  if (submitButton) submitButton.textContent = registering ? "Crear cuenta" : resetting ? "Enviar enlace" : changingPassword ? "Actualizar contraseña" : "Iniciar sesión";

  // En el HTML entregado hay dos botones de cambio de modo dentro de auth-switch.
  document.querySelectorAll('.auth-switch [data-auth-mode="register"]').forEach(button => {
    button.hidden = registering;
  });
  document.querySelectorAll('.auth-switch [data-auth-mode="login"]').forEach(button => {
    button.hidden = !registering;
  });
  showMessage();
}

function openModal(nextMode = "login") {
  if (!modal) return;
  setMode(nextMode);
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("auth-lock-scroll");
  window.setTimeout(() => (nextMode === "register" ? nameInput : emailInput)?.focus(), 50);
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("auth-lock-scroll");
  form?.reset();
  showMessage();
}

function checkElements() {
  const missing = [];
  if (!modal) missing.push("#auth-modal");
  if (!form) missing.push("#auth-form");
  if (!emailInput) missing.push("#auth-email");
  if (!passwordInput) missing.push("#auth-password");
  if (!submitButton) missing.push("#auth-submit");
  if (missing.length) {
    console.error("Manhattan Pro Auth: faltan elementos en el HTML:", missing.join(", "));
    return false;
  }
  return true;
}

loginButton?.addEventListener("click", () => openModal("login"));
registerButton?.addEventListener("click", () => openModal("register"));
logoutButton?.addEventListener("click", async () => {
  logoutButton.disabled = true;
  const { error } = await supabase.auth.signOut();
  logoutButton.disabled = false;
  if (error) showMessage(error.message, "error");
});
document.querySelectorAll("[data-close-auth]").forEach(element => element.addEventListener("click", closeModal));
modeButtons.forEach(button => button.addEventListener("click", () => setMode(button.dataset.authMode)));
forgotButton?.addEventListener("click", () => setMode("reset"));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && modal?.getAttribute("aria-hidden") === "false") closeModal();
});

form?.addEventListener("submit", async event => {
  event.preventDefault();
  if (!checkElements()) return;

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const fullName = nameInput?.value.trim() ?? "";
  submitButton.disabled = true;
  submitButton.textContent = "Procesando...";
  showMessage("", "info");

  try {
    if (mode === "register") {
      if (fullName.length < 2) throw new Error("Escribe tu nombre completo.");
      if (password.length < 6) throw new Error("La contraseña debe tener al menos 6 caracteres.");
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: window.location.origin
        }
      });
      if (error) throw error;
      if (data.session) {
        showMessage("Tu cuenta fue creada y ya iniciaste sesión.", "success");
        await refreshAuthUI(data.user);
        window.setTimeout(closeModal, 1200);
      } else {
        showMessage("Cuenta creada. Revisa tu correo y confirma tu dirección para activar el acceso.", "success");
      }
    } else if (mode === "login") {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      showMessage("¡Bienvenido! Has iniciado sesión correctamente.", "success");
      await refreshAuthUI(data.user);
      window.setTimeout(closeModal, 800);
    } else if (mode === "reset") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}${window.location.pathname}?reset-password=true`
      });
      if (error) throw error;
      showMessage("Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.", "success");
    } else if (mode === "update-password") {
      if (password.length < 6) throw new Error("La nueva contraseña debe tener al menos 6 caracteres.");
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      showMessage("Contraseña actualizada correctamente.", "success");
      window.setTimeout(() => {
        history.replaceState({}, "", location.pathname);
        setMode("login");
      }, 1500);
    }
  } catch (error) {
    console.error("Error de autenticación Manhattan Pro:", error);
    showMessage(error.message || "No se pudo completar la operación. Inténtalo nuevamente.", "error");
  } finally {
    submitButton.disabled = false;
    // No llamar setMode aquí: borraría el mensaje de éxito o el error recién mostrado.
    if (mode === "register") submitButton.textContent = "Crear cuenta";
    else if (mode === "reset") submitButton.textContent = "Enviar enlace";
    else if (mode === "update-password") submitButton.textContent = "Actualizar contraseña";
    else submitButton.textContent = "Iniciar sesión";
  }
});

async function refreshAuthUI(user = undefined) {
  let currentUser = user;
  if (currentUser === undefined) {
    const { data, error } = await supabase.auth.getUser();
    if (error) console.warn("No se pudo consultar la sesión:", error.message);
    currentUser = data?.user ?? null;
  }
  const signedIn = Boolean(currentUser);
  if (loginButton) loginButton.hidden = signedIn;
  if (registerButton) registerButton.hidden = signedIn;
  if (logoutButton) logoutButton.hidden = !signedIn;
  if (userLabel) {
    userLabel.hidden = !signedIn;
    userLabel.textContent = signedIn
      ? `Hola, ${currentUser.user_metadata?.full_name || currentUser.email}`
      : "";
  }
}

supabase.auth.onAuthStateChange((_event, session) => {
  // El usuario de la sesión ya está disponible; no se vuelve a solicitar getUser aquí.
  refreshAuthUI(session?.user ?? null);
});

if (checkElements()) {
  setMode("login");
  refreshAuthUI();
}

// Activar el formulario para definir una nueva contraseña al volver desde el email.
if (new URLSearchParams(window.location.search).has("reset-password")) {
  openModal("update-password");
}
