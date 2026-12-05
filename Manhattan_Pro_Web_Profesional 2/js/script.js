/* Manhattan Pro SPA — autenticación Supabase (script clásico, sin imports ES modules) */
(() => {
  "use strict";

  const SUPABASE_URL = "https://dzhkmircaybmeomcvvsu.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_hYxmnntI35_X_4MyOtCxdLw_WflrDxoh";

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  function initAuth() {
    const modal = $("#auth-modal");
    const form = $("#auth-form");
    const title = $("#auth-title");
    const description = $("#auth-description");
    const nameField = $("#auth-name-field");
    const nameInput = $("#auth-name");
    const emailInput = $("#auth-email");
    const passwordInput = $("#auth-password");
    const passwordField = $("#auth-password-field");
    const submitButton = $("#auth-submit");
    const forgotButton = $("#auth-forgot");
    const message = $("#auth-message");
    const modeButtons = $$("[data-auth-mode]");
    const loginButton = $("#open-login");
    const registerButton = $("#open-register");
    const logoutButton = $("#sign-out");
    const userLabel = $("#auth-user-label");

    let mode = "login";
    let supabaseClient = null;

    function showMessage(text = "", type = "info") {
      if (!message) return;
      message.textContent = text;
      message.dataset.type = type;
    }

    function setMode(nextMode) {
      mode = nextMode;
      const registering = mode === "register";
      const resetting = mode === "reset";
      const updating = mode === "update-password";

      modeButtons.forEach(button => button.classList.toggle("is-active", button.dataset.authMode === mode));
      if (nameField) nameField.hidden = !registering;
      if (nameInput) nameInput.required = registering;
      if (passwordField) passwordField.hidden = resetting;
      if (passwordInput) {
        passwordInput.required = !resetting;
        passwordInput.autocomplete = updating ? "new-password" : "current-password";
        passwordInput.placeholder = updating ? "Nueva contraseña" : "Tu contraseña";
      }
      if (forgotButton) forgotButton.hidden = registering || resetting || updating;
      if (title) title.textContent = registering ? "Crea tu cuenta" : resetting ? "Recuperar contraseña" : updating ? "Define una nueva contraseña" : "Bienvenido a Manhattan Pro";
      if (description) description.textContent = registering
        ? "Completa tus datos para formar parte de nuestra comunidad."
        : resetting
          ? "Te enviaremos un enlace para restablecer tu contraseña."
          : updating
            ? "Introduce una nueva contraseña para recuperar el acceso."
            : "Ingresa a tu cuenta para continuar.";
      if (submitButton) submitButton.textContent = registering ? "Crear cuenta" : resetting ? "Enviar enlace" : updating ? "Actualizar contraseña" : "Iniciar sesión";
      showMessage();
    }

    function openModal(nextMode = "login") {
      if (!modal) {
        console.error("Manhattan Pro: no se encontró #auth-modal");
        return;
      }
      setMode(nextMode);
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("auth-lock-scroll");
      window.setTimeout(() => (nextMode === "register" ? nameInput : emailInput)?.focus(), 80);
    }

    function closeModal() {
      if (!modal) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("auth-lock-scroll");
      form?.reset();
      showMessage();
    }

    function updateAuthUI(user) {
      const signedIn = Boolean(user);
      if (loginButton) loginButton.hidden = signedIn;
      if (registerButton) registerButton.hidden = signedIn;
      if (logoutButton) logoutButton.hidden = !signedIn;
      if (userLabel) {
        userLabel.hidden = !signedIn;
        userLabel.textContent = signedIn ? `Hola, ${user.user_metadata?.full_name || user.email}` : "";
      }
    }

    // Los botones de acceso se enlazan aunque el CDN de Supabase no esté disponible.
    loginButton?.addEventListener("click", () => openModal("login"));
    registerButton?.addEventListener("click", () => openModal("register"));
    $$("[data-close-auth]").forEach(el => el.addEventListener("click", closeModal));
    modeButtons.forEach(button => button.addEventListener("click", () => setMode(button.dataset.authMode)));
    forgotButton?.addEventListener("click", () => setMode("reset"));
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && modal?.getAttribute("aria-hidden") === "false") closeModal();
    });

    // Carga explícita de Supabase. Si falla, la ventana se abre y explica el problema.
    function getClient() {
      if (supabaseClient) return supabaseClient;
      const sdk = window.supabase;
      if (!sdk?.createClient) {
        throw new Error("No se pudo cargar Supabase. Revisa tu conexión a internet o bloqueadores y vuelve a intentarlo.");
      }
      supabaseClient = sdk.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
      return supabaseClient;
    }

    form?.addEventListener("submit", async event => {
      event.preventDefault();
      if (!emailInput || !passwordInput || !submitButton) {
        showMessage("El formulario de acceso está incompleto. Recarga la página.", "error");
        return;
      }

      const email = emailInput.value.trim();
      const password = passwordInput.value;
      const fullName = nameInput?.value.trim() || "";
      const originalMode = mode;
      submitButton.disabled = true;
      submitButton.textContent = "Procesando...";
      showMessage("Conectando de forma segura...", "info");

      try {
        const client = getClient();
        if (mode === "register") {
          if (fullName.length < 2) throw new Error("Escribe tu nombre completo.");
          if (password.length < 6) throw new Error("La contraseña debe tener al menos 6 caracteres.");
          const { data, error } = await client.auth.signUp({
            email, password,
            options: { data: { full_name: fullName }, emailRedirectTo: window.location.origin }
          });
          if (error) throw error;
          if (data.session) {
            showMessage("Tu cuenta fue creada y ya iniciaste sesión.", "success");
            updateAuthUI(data.user);
            window.setTimeout(closeModal, 1200);
          } else {
            showMessage("Cuenta creada. Revisa tu correo y confirma tu dirección para activar el acceso.", "success");
          }
        } else if (mode === "login") {
          const { data, error } = await client.auth.signInWithPassword({ email, password });
          if (error) throw error;
          showMessage("¡Bienvenido! Has iniciado sesión correctamente.", "success");
          updateAuthUI(data.user);
          window.setTimeout(closeModal, 900);
        } else if (mode === "reset") {
          const { error } = await client.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}${window.location.pathname}?reset-password=true`
          });
          if (error) throw error;
          showMessage("Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.", "success");
        } else if (mode === "update-password") {
          if (password.length < 6) throw new Error("La nueva contraseña debe tener al menos 6 caracteres.");
          const { error } = await client.auth.updateUser({ password });
          if (error) throw error;
          showMessage("Contraseña actualizada correctamente.", "success");
          window.setTimeout(() => { history.replaceState({}, "", location.pathname); setMode("login"); }, 1500);
        }
      } catch (error) {
        console.error("Manhattan Pro Auth:", error);
        showMessage(error?.message || "No se pudo completar la operación. Inténtalo nuevamente.", "error");
      } finally {
        submitButton.disabled = false;
        if (mode === "register") submitButton.textContent = "Crear cuenta";
        else if (mode === "reset") submitButton.textContent = "Enviar enlace";
        else if (mode === "update-password") submitButton.textContent = "Actualizar contraseña";
        else submitButton.textContent = "Iniciar sesión";
      }
    });

    // Detectar sesión al cargar.
    try {
      const client = getClient();
      client.auth.getUser().then(({ data, error }) => {
        if (error) console.warn("No se pudo consultar la sesión:", error.message);
        updateAuthUI(data?.user || null);
      }).catch(err => console.warn("Sesión:", err));
      client.auth.onAuthStateChange((_event, session) => updateAuthUI(session?.user || null));
    } catch (error) {
      console.error(error);
      // No bloquea la apertura de los formularios; el error se mostrará al enviar.
    }

    if (new URLSearchParams(window.location.search).has("reset-password")) openModal("update-password");
    if (modal) modal.setAttribute("aria-hidden", "true");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initAuth, { once: true });
  else initAuth();
})();
