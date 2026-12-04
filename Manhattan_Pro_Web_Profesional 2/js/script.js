import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* Pega aquí los datos públicos de TU proyecto Supabase. Nunca uses secret/service_role. */
const SUPABASE_URL = "PEGA_AQUI_TU_PROJECT_URL";
const SUPABASE_PUBLISHABLE_KEY = "PEGA_AQUI_TU_PUBLISHABLE_KEY";

const configured = SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("PEGA_AQUI") &&
  SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_") &&
  !SUPABASE_PUBLISHABLE_KEY.includes("PEGA_AQUI");
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null;

// Menú móvil
const nav = document.querySelector("#nav");
const toggle = document.querySelector(".menu-toggle");
toggle?.addEventListener("click", () => {
  const isOpen = nav?.classList.toggle("open") ?? false;
  toggle.setAttribute("aria-expanded", String(isOpen));
  toggle.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
  toggle.textContent = isOpen ? "×" : "☰";
});
nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  nav.classList.remove("open");
  toggle?.setAttribute("aria-expanded", "false");
  if (toggle) { toggle.textContent = "☰"; toggle.setAttribute("aria-label", "Abrir menú"); }
}));
const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

// Interfaz de autenticación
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

function feedback(text, type = "info") {
  message.textContent = text;
  message.dataset.type = type;
}
function setMode(nextMode) {
  mode = nextMode;
  const registering = mode === "register";
  const resetting = mode === "reset";
  modeButtons.forEach(button => button.classList.toggle("is-active", button.dataset.authMode === mode));
  nameField.hidden = !registering;
  passwordField.hidden = resetting;
  passwordInput.required = !resetting;
  forgotButton.hidden = registering || resetting;
  title.textContent = registering ? "Crea tu cuenta" : resetting ? "Recuperar contraseña" : "Bienvenido a Manhattan Pro";
  description.textContent = registering
    ? "Completa tus datos para formar parte de nuestra comunidad."
    : resetting ? "Te enviaremos un enlace para restablecerla." : "Accede a tu cuenta para continuar.";
  submitButton.innerHTML = registering ? 'Crear cuenta <span>↗</span>' : resetting ? 'Enviar enlace <span>↗</span>' : 'Iniciar sesión <span>↗</span>';
  feedback("");
}
function openModal(nextMode = "login") {
  setMode(nextMode);
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("auth-lock-scroll");
  setTimeout(() => (nextMode === "register" ? nameInput : emailInput).focus(), 30);
}
function closeModal() {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("auth-lock-scroll");
  feedback("");
}
function checkConfiguration() {
  if (supabase) return true;
  feedback("Falta configurar Supabase: pega tu Project URL y Publishable key al inicio de js/script.js.", "error");
  return false;
}
loginButton?.addEventListener("click", () => openModal("login"));
registerButton?.addEventListener("click", () => openModal("register"));
document.querySelectorAll("[data-close-auth]").forEach(el => el.addEventListener("click", closeModal));
modeButtons.forEach(button => button.addEventListener("click", () => setMode(button.dataset.authMode)));
forgotButton?.addEventListener("click", () => setMode("reset"));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && modal.classList.contains("is-open")) closeModal();
});

form?.addEventListener("submit", async event => {
  event.preventDefault();
  if (!checkConfiguration()) return;
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const fullName = nameInput.value.trim();
  submitButton.disabled = true;
  submitButton.textContent = "Procesando...";
  feedback("");
  try {
    if (mode === "register") {
      if (fullName.length < 2) throw new Error("Escribe tu nombre completo.");
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: fullName }, emailRedirectTo: window.location.origin }
      });
      if (error) throw error;
      if (data.session) {
        feedback("Tu cuenta fue creada y ya iniciaste sesión.", "success");
        await updateAuthUI(data.user);
        setTimeout(closeModal, 1200);
      } else {
        feedback("Cuenta creada. Revisa tu correo y confirma tu dirección para activar el acceso.", "success");
      }
    } else if (mode === "login") {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      feedback("¡Bienvenido! Has iniciado sesión correctamente.", "success");
      await updateAuthUI(data.user);
      setTimeout(closeModal, 800);
    } else if (mode === "reset") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}${window.location.pathname}?reset-password=true`
      });
      if (error) throw error;
      feedback("Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.", "success");
    } else if (mode === "update-password") {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      feedback("Contraseña actualizada correctamente. Ya puedes iniciar sesión.", "success");
      mode = "login";
      setTimeout(() => {
        history.replaceState({}, "", location.pathname);
        setMode("login");
      }, 1800);
    }
  } catch (error) {
    feedback(error.message || "No se pudo completar la operación. Inténtalo nuevamente.", "error");
  } finally {
    submitButton.disabled = false;
    setMode(mode);
  }
});

async function updateAuthUI(user = undefined) {
  if (!supabase) return;
  let currentUser = user;
  if (currentUser === undefined) {
    const { data: { user: fetchedUser } } = await supabase.auth.getUser();
    currentUser = fetchedUser;
  }
  const signedIn = Boolean(currentUser);
  loginButton.hidden = signedIn;
  registerButton.hidden = signedIn;
  logoutButton.hidden = !signedIn;
  userLabel.hidden = !signedIn;
  userLabel.textContent = signedIn
    ? `Hola, ${currentUser.user_metadata?.full_name || currentUser.email}`
    : "";
}
logoutButton?.addEventListener("click", async () => {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    openModal("login");
    feedback(error.message, "error");
  } else {
    await updateAuthUI(null);
  }
});

if (supabase) {
  supabase.auth.onAuthStateChange((_event, session) => {
    updateAuthUI(session?.user ?? null);
  });
  updateAuthUI();
} else {
  console.info("Configura las credenciales de Supabase en js/script.js para activar la autenticación.");
}

// Si Supabase devuelve al usuario desde el enlace de recuperación, habilitamos el cambio.
if (new URLSearchParams(location.search).has("reset-password") && supabase) {
  openModal("login");
  mode = "update-password";
  passwordField.hidden = false;
  passwordInput.required = true;
  passwordInput.autocomplete = "new-password";
  title.textContent = "Define una nueva contraseña";
  description.textContent = "Introduce tu nueva contraseña para recuperar el acceso.";
  submitButton.innerHTML = 'Actualizar contraseña <span>↗</span>';
  forgotButton.hidden = true;
}
