import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* =====================================================
   MANHATTAN PRO SPA — AUTENTICACIÓN SUPABASE
   La clave publishable puede utilizarse en el navegador.
   Nunca coloques aquí una clave secret o service_role.
===================================================== */

const SUPABASE_URL = "https://dzhkmircaybmeomcvvsu.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_hYxmnntI35X_4MyOtCxdLw_WflrDxoh";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = (id) => document.getElementById(id);

const modal = $("auth-modal");
const form = $("auth-form");
const title = $("auth-title");
const description = $("auth-description");
const submit = $("auth-submit");
const message = $("auth-message");
const nameField = $("auth-name-field");
const nameInput = $("auth-name");
const emailInput = $("auth-email");
const passwordField = $("auth-password-field");
const passwordInput = $("auth-password");
const forgotButton = $("auth-forgot");
const loginButton = $("open-login");
const registerButton = $("open-register");
const logoutButton = $("sign-out");
const userLabel = $("auth-user-label");
const tabs = document.querySelector(".auth-tabs");

let mode = "login";

function showMessage(text, type = "error") {
  if (!message) return;
  message.textContent = text;
  message.dataset.type = type;
}

function clearMessage() {
  if (!message) return;
  message.textContent = "";
  delete message.dataset.type;
}

function setMode(nextMode) {
  mode = nextMode;
  clearMessage();

  if (nameField) {
    nameField.hidden = mode !== "register";
    if (nameInput) nameInput.required = mode === "register";
  }

  if (passwordField) {
    passwordField.hidden = mode === "reset";
    if (passwordInput) {
      passwordInput.required = mode !== "reset";
      passwordInput.autocomplete = mode === "update-password" ? "new-password" : "current-password";
    }
  }

  if (forgotButton) forgotButton.hidden = mode !== "login";
  if (tabs) tabs.hidden = mode === "reset" || mode === "update-password";

  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.authMode === mode);
  });

  const copy = {
    login: ["Iniciar sesión", "Ingresa a tu cuenta de Manhattan Pro."],
    register: ["Crear cuenta", "Regístrate para acceder a Manhattan Pro."],
    reset: ["Recuperar contraseña", "Te enviaremos un enlace para restablecer tu contraseña."],
    "update-password": ["Nueva contraseña", "Introduce y guarda tu nueva contraseña."]
  }[mode];

  if (title) title.textContent = copy[0];
  if (description) description.textContent = copy[1];
  if (submit) {
    submit.disabled = false;
    submit.innerHTML = `${({ login: "Iniciar sesión", register: "Crear cuenta", reset: "Enviar enlace", "update-password": "Guardar contraseña" })[mode]} <span>↗</span>`;
  }
}

function openModal(nextMode = "login") {
  if (!modal) return;
  setMode(nextMode);
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("auth-lock-scroll");
  if (nextMode !== "update-password") emailInput?.focus();
  else passwordInput?.focus();
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("auth-lock-scroll");
  form?.reset();
  clearMessage();
}

function setBusy(isBusy, text) {
  if (!submit) return;
  submit.disabled = isBusy;
  if (isBusy) submit.textContent = text;
  else setMode(mode);
}

async function handleRegister() {
  const fullName = nameInput?.value.trim();
  const email = emailInput?.value.trim();
  const password = passwordInput?.value || "";
  if (!fullName || !email || !password) return showMessage("Completa todos los campos.");
  if (password.length < 8) return showMessage("La contraseña debe tener al menos 8 caracteres.");

  setBusy(true, "Creando cuenta...");
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: window.location.origin + window.location.pathname
    }
  });
  setBusy(false);
  if (error) return showMessage(error.message);

  if (data.session) {
    showMessage("¡Cuenta creada! Ya puedes comenzar.", "success");
    window.setTimeout(closeModal, 1300);
  } else {
    showMessage("Registro recibido. Revisa tu correo y confirma la cuenta para iniciar sesión.", "success");
  }
}

async function handleLogin() {
  const email = emailInput?.value.trim();
  const password = passwordInput?.value || "";
  if (!email || !password) return showMessage("Introduce tu correo y contraseña.");

  setBusy(true, "Ingresando...");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  setBusy(false);
  if (error) return showMessage(error.message);
  showMessage("¡Bienvenido a Manhattan Pro!", "success");
  window.setTimeout(closeModal, 900);
}

async function handlePasswordReset() {
  const email = emailInput?.value.trim();
  if (!email) return showMessage("Escribe tu correo electrónico.");

  setBusy(true, "Enviando enlace...");
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname
  });
  setBusy(false);
  if (error) return showMessage(error.message);
  showMessage("Te enviamos un enlace. Revisa tu correo electrónico.", "success");
}

async function handleUpdatePassword() {
  const password = passwordInput?.value || "";
  if (password.length < 8) return showMessage("La contraseña debe tener al menos 8 caracteres.");

  setBusy(true, "Guardando contraseña...");
  const { error } = await supabase.auth.updateUser({ password });
  setBusy(false);
  if (error) return showMessage(error.message);
  showMessage("Contraseña actualizada correctamente.", "success");
  window.setTimeout(closeModal, 1400);
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearMessage();
  try {
    if (mode === "register") await handleRegister();
    else if (mode === "reset") await handlePasswordReset();
    else if (mode === "update-password") await handleUpdatePassword();
    else await handleLogin();
  } catch (error) {
    setBusy(false);
    showMessage(error?.message || "Ocurrió un error inesperado.");
    console.error("Error de autenticación:", error);
  }
});

loginButton?.addEventListener("click", () => openModal("login"));
registerButton?.addEventListener("click", () => openModal("register"));
forgotButton?.addEventListener("click", () => setMode("reset"));

document.querySelectorAll("[data-auth-mode]").forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.authMode));
});

document.querySelectorAll("[data-close-auth]").forEach((element) => {
  element.addEventListener("click", closeModal);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modal?.classList.contains("is-open")) closeModal();
});

logoutButton?.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) alert("No se pudo cerrar la sesión: " + error.message);
});

function updateUserInterface(user) {
  if (loginButton) loginButton.hidden = Boolean(user);
  if (registerButton) registerButton.hidden = Boolean(user);
  if (logoutButton) logoutButton.hidden = !user;
  if (userLabel) {
    userLabel.hidden = !user;
    userLabel.textContent = user ? (user.user_metadata?.full_name || user.email) : "";
  }
}

async function initializeSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) console.error("No se pudo recuperar la sesión:", error.message);
  updateUserInterface(data?.session?.user || null);
}

initializeSession();
supabase.auth.onAuthStateChange((event, session) => {
  updateUserInterface(session?.user || null);
  if (event === "PASSWORD_RECOVERY") openModal("update-password");
});

/* Menú móvil: el CSS de tu sitio utiliza la clase .open. */
const menuToggle = document.querySelector(".menu-toggle");
const nav = $("nav");
menuToggle?.addEventListener("click", () => {
  const isOpen = nav?.classList.toggle("open") || false;
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
});
nav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Abrir menú");
  });
});

const year = $("year");
if (year) year.textContent = new Date().getFullYear();

console.info("Manhattan Pro SPA: sitio y autenticación inicializados.");
