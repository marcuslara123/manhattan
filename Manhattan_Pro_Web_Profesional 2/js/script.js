/* Manhattan Pro SPA — autenticación obligatoria con Supabase */
(() => {
  "use strict";

  const SUPABASE_URL = "https://dzhkmircaybmeomcvvsu.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_hYxmnntI35X_4MyOtCxdLw_WflrDxoh";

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
    const closeControls = $$("[data-close-auth]");

    if (!modal || !form) {
      console.error("Manhattan Pro: falta el formulario de autenticación en esta página.");
      return;
    }

    let mode = "login";
    let client = null;
    let currentUser = null;
    let authReady = false;
    const recoveryRequested = new URLSearchParams(window.location.search).has("reset-password") || window.location.hash.includes("type=recovery");
    let recoverySessionReady = false;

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

      modeButtons.forEach(button => {
        button.classList.toggle("is-active", button.dataset.authMode === mode);
        button.setAttribute("aria-pressed", String(button.dataset.authMode === mode));
      });

      if (nameField) nameField.hidden = !registering;
      if (nameInput) nameInput.required = registering;
      if (passwordField) passwordField.hidden = resetting;
      if (passwordInput) {
        passwordInput.required = !resetting;
        passwordInput.autocomplete = updating ? "new-password" : "current-password";
        passwordInput.placeholder = updating ? "Nueva contraseña" : "Mínimo 8 caracteres";
      }
      if (forgotButton) forgotButton.hidden = registering || resetting || updating;

      if (title) {
        title.textContent = registering ? "Crea tu cuenta"
          : resetting ? "Recuperar contraseña"
          : updating ? "Define una nueva contraseña"
          : "Acceso exclusivo Manhattan Pro";
      }
      if (description) {
        description.textContent = registering
          ? "Regístrate para acceder a todas las áreas y experiencias de Manhattan Pro."
          : resetting
            ? "Te enviaremos un enlace para restablecer tu contraseña."
            : updating
              ? "Introduce una nueva contraseña para recuperar el acceso."
              : "Inicia sesión para continuar. El acceso a la plataforma está reservado para miembros.";
      }
      if (submitButton) {
        submitButton.innerHTML = `${registering ? "Crear cuenta" : resetting ? "Enviar enlace" : updating ? "Actualizar contraseña" : "Iniciar sesión"} <span>↗</span>`;
      }
      showMessage();
    }

    function openModal(nextMode = "login") {
      setMode(nextMode);
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("auth-lock-scroll");
      window.setTimeout(() => (nextMode === "register" ? nameInput : emailInput)?.focus(), 80);
    }

    function closeModal() {
      // La ventana solo se puede cerrar cuando existe una sesión válida.
      if (!currentUser || !authReady) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("auth-lock-scroll", "auth-required");
      form.reset();
      showMessage();
    }

    function updateAuthUI(user) {
      currentUser = user || null;
      const signedIn = Boolean(currentUser);
      document.documentElement.classList.remove("mp-auth-pending");
      document.body.classList.toggle("auth-required", !signedIn);
      document.body.classList.toggle("auth-lock-scroll", !signedIn);

      if (loginButton) loginButton.hidden = signedIn;
      if (registerButton) registerButton.hidden = signedIn;
      if (logoutButton) logoutButton.hidden = !signedIn;
      if (userLabel) {
        userLabel.hidden = !signedIn;
        userLabel.textContent = signedIn
          ? `Hola, ${currentUser.user_metadata?.full_name || currentUser.email || "miembro"}`
          : "";
      }

      if (signedIn) {
        authReady = true;
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("auth-required", "auth-lock-scroll");
      } else {
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        document.body.classList.add("auth-required", "auth-lock-scroll");
      }
    }

    // El acceso obligatorio se aplica antes de resolver la sesión: evita mostrar
    // brevemente el contenido privado a visitantes sin autenticar.
    authReady = false;
    currentUser = null;
    document.body.classList.add("auth-required", "auth-lock-scroll");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    closeControls.forEach(control => { control.hidden = true; });

    loginButton?.addEventListener("click", () => openModal("login"));
    registerButton?.addEventListener("click", () => openModal("register"));
    closeControls.forEach(control => control.addEventListener("click", closeModal));
    modeButtons.forEach(button => button.addEventListener("click", () => setMode(button.dataset.authMode)));
    forgotButton?.addEventListener("click", () => setMode("reset"));

    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !currentUser) {
        event.preventDefault();
        event.stopPropagation();
      } else if (event.key === "Escape" && modal.getAttribute("aria-hidden") === "false") {
        closeModal();
      }
    });

    function getClient() {
      if (client) return client;
      const sdk = window.supabase;
      if (!sdk?.createClient) {
        throw new Error("No se pudo cargar Supabase. Comprueba tu conexión a internet y vuelve a intentarlo.");
      }
      client = sdk.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
      return client;
    }

    logoutButton?.addEventListener("click", async () => {
      try {
        logoutButton.disabled = true;
        const supabase = getClient();
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        showMessage("Has cerrado tu sesión.", "success");
        updateAuthUI(null);
        setMode("login");
      } catch (error) {
        console.error("Manhattan Pro signOut:", error);
        showMessage(error.message || "No se pudo cerrar la sesión.", "error");
      } finally {
        if (logoutButton) logoutButton.disabled = false;
      }
    });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!emailInput || !submitButton) return;

      const email = emailInput.value.trim();
      const password = passwordInput?.value || "";
      const fullName = nameInput?.value.trim() || "";

      submitButton.disabled = true;
      submitButton.textContent = "Procesando...";
      showMessage("Conectando de forma segura...", "info");

      try {
        const supabase = getClient();

        if (mode === "register") {
          if (fullName.length < 2) throw new Error("Escribe tu nombre completo.");
          if (password.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { full_name: fullName },
              emailRedirectTo: `${window.location.origin}${window.location.pathname}`
            }
          });
          if (error) throw error;

          if (data.session && data.user) {
            showMessage("¡Cuenta creada! Bienvenido a Manhattan Pro.", "success");
            updateAuthUI(data.user);
          } else {
            showMessage("Registro recibido. Revisa tu correo y confirma tu dirección para activar el acceso. La plataforma permanecerá bloqueada hasta confirmar e iniciar sesión.", "success");
          }
        } else if (mode === "login") {
          if (!password) throw new Error("Introduce tu contraseña.");
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
          if (!data.session || !data.user) throw new Error("No se pudo establecer una sesión. Inténtalo nuevamente.");
          showMessage("¡Bienvenido a Manhattan Pro!", "success");
          updateAuthUI(data.user);
        } else if (mode === "reset") {
          const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}${window.location.pathname}?reset-password=true`
          });
          if (error) throw error;
          showMessage("Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.", "success");
        } else if (mode === "update-password") {
          if (password.length < 8) throw new Error("La nueva contraseña debe tener al menos 8 caracteres.");

          // No ejecutar updateUser hasta confirmar que el enlace creó una sesión.
          // getSession también espera a que Supabase procese el callback OAuth/PKCE de la URL.
          const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
          if (sessionError) throw sessionError;
          if (!sessionData?.session) {
            throw new Error("No hay una sesión de recuperación activa. Solicita un enlace nuevo y ábrelo en este mismo navegador.");
          }

          const { error } = await supabase.auth.updateUser({ password });
          if (error) throw error;
          recoverySessionReady = false;
          showMessage("Contraseña actualizada correctamente. Tu sesión sigue activa; ya puedes continuar.", "success");
          updateAuthUI(sessionData.session.user);
        }
      } catch (error) {
        console.error("Manhattan Pro Auth:", error);
        showMessage(error?.message || "No se pudo completar la operación. Inténtalo nuevamente.", "error");
      } finally {
        submitButton.disabled = false;
        if (mode === "register") submitButton.innerHTML = 'Crear cuenta <span>↗</span>';
        else if (mode === "reset") submitButton.innerHTML = 'Enviar enlace <span>↗</span>';
        else if (mode === "update-password") submitButton.innerHTML = 'Actualizar contraseña <span>↗</span>';
        else submitButton.innerHTML = 'Iniciar sesión <span>↗</span>';
      }
    });

    // Supabase procesa el enlace de recuperación al inicializar el cliente.
    // Esperamos getSession() antes de mostrar el formulario de nueva contraseña.
    try {
      const supabase = getClient();

      supabase.auth.onAuthStateChange((event, session) => {
        if (event === "PASSWORD_RECOVERY" && session) {
          recoverySessionReady = true;
          updateAuthUI(session.user);
          openModal("update-password");
          showMessage("Enlace validado. Ahora puedes definir tu nueva contraseña.", "success");
          return;
        }
        updateAuthUI(session?.user || null);
      });

      supabase.auth.getSession().then(({ data, error }) => {
        if (error) throw error;
        const session = data?.session || null;
        updateAuthUI(session?.user || null);

        if (recoveryRequested) {
          if (session) {
            recoverySessionReady = true;
            openModal("update-password");
            showMessage("Sesión de recuperación detectada. Introduce tu nueva contraseña.", "success");
          } else {
            setMode("reset");
            openModal("reset");
            showMessage("No se encontró una sesión de recuperación válida. Solicita un enlace nuevo y ábrelo desde el mismo navegador donde utilizas Manhattan Pro.", "error");
          }
        }
      }).catch(error => {
        console.error("Manhattan Pro getSession:", error);
        updateAuthUI(null);
        if (recoveryRequested) {
          setMode("reset");
          openModal("reset");
          showMessage("No se pudo validar el enlace de recuperación. Solicita uno nuevo e inténtalo otra vez.", "error");
        } else {
          showMessage("No se pudo verificar tu sesión. Inicia sesión nuevamente.", "error");
        }
      });
    } catch (error) {
      console.error("Manhattan Pro Supabase:", error);
      updateAuthUI(null);
      showMessage(error.message || "No se pudo inicializar el acceso. Recarga la página.", "error");
    }

    // No abrir el formulario de cambio de contraseña solo porque exista el parámetro
    // reset-password=true: la sesión debe estar confirmada primero.
    if (!recoveryRequested) setMode("login");

  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAuth, { once: true });
  } else {
    initAuth();
  }
})();
