import {
  getCurrentUser,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail
} from "./auth-service.js";

const form = document.getElementById("authForm");
const title = document.getElementById("formTitle");
const modeText = document.getElementById("modeText");
const modeToggle = document.getElementById("modeToggle");
const nameRow = document.getElementById("nameRow");
const termsRow = document.getElementById("termsRow");
const submitBtn = document.getElementById("submitBtn");
const formMessage = document.getElementById("formMessage");
const togglePasswordBtn = document.getElementById("togglePassword");
const passwordInput = document.getElementById("password");
const googleButton = document.getElementById("googleLogin");
const termsCheckbox = document.getElementById("terms");
const termsScroll = document.getElementById("termsScroll");
const termsReadStatus = document.getElementById("termsReadStatus");
const focusTermsButton = document.getElementById("focusTerms");
const authLottieContainer = document.getElementById("authLottie");
const termsModal = document.getElementById("termsModal");
const closeTermsButton = document.getElementById("closeTerms");

let isSignupMode = true;
let hasReadTerms = false;

function getDashboardUrl() {
  return new URL("/dashboard", window.location.origin).toString();
}

function getOAuthRedirectUrl() {
  // OAuth callback returns to auth page, then authenticated users are redirected to dashboard.
  return new URL("/login?mode=login", window.location.origin).toString();
}

function updateModeUI() {
  title.textContent = isSignupMode ? "Create an account" : "Log in to FileUp";
  modeText.textContent = isSignupMode ? "Already have an account?" : "New to FileUp?";
  modeToggle.textContent = isSignupMode ? "Log in" : "Create account";
  submitBtn.textContent = isSignupMode ? "Create Account" : "Log In";

  nameRow.classList.toggle("hidden", !isSignupMode);
  termsRow.classList.toggle("hidden", !isSignupMode);
  termsCheckbox.disabled = isSignupMode && !hasReadTerms;
  if (!isSignupMode) {
    termsModal.classList.add("hidden");
  }
  passwordInput.setAttribute("autocomplete", isSignupMode ? "new-password" : "current-password");
}

function setMessage(message, isSuccess = false) {
  formMessage.textContent = message;
  formMessage.classList.toggle("success", isSuccess);
}

function setBusy(isBusy) {
  submitBtn.disabled = isBusy;
  googleButton.disabled = isBusy;
}

modeToggle.addEventListener("click", () => {
  isSignupMode = !isSignupMode;
  setMessage("");
  updateModeUI();
});

focusTermsButton.addEventListener("click", () => {
  termsModal.classList.remove("hidden");
  termsScroll.focus();
});

closeTermsButton.addEventListener("click", () => {
  termsModal.classList.add("hidden");
});

termsModal.addEventListener("click", (event) => {
  if (event.target === termsModal) {
    termsModal.classList.add("hidden");
  }
});

togglePasswordBtn.addEventListener("click", () => {
  const isPassword = passwordInput.type === "password";
  passwordInput.type = isPassword ? "text" : "password";
  togglePasswordBtn.textContent = isPassword ? "Hide" : "Show";
});

googleButton.addEventListener("click", async () => {
  try {
    setBusy(true);
    setMessage("");
    const { error } = await signInWithGoogle(getOAuthRedirectUrl());
    if (error) {
      setMessage(error.message || "Google login failed.");
    }
  } catch (error) {
    setMessage(error.message || "Google login failed.");
  } finally {
    setBusy(false);
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("");

  const formData = new FormData(form);
  const firstName = String(formData.get("firstName") || "").trim();
  const lastName = String(formData.get("lastName") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const termsAccepted = document.getElementById("terms").checked;

  if (!email || !password) {
    setMessage("Email and password are required.");
    return;
  }

  if (isSignupMode && !termsAccepted) {
    setMessage("Please accept Terms & Conditions to continue.");
    return;
  }

  if (isSignupMode && !hasReadTerms) {
    setMessage("Please read Terms & Conditions fully before creating an account.");
    return;
  }

  try {
    setBusy(true);

    if (isSignupMode) {
      const { error } = await signUpWithEmail({ firstName, lastName, email, password });

      if (error) {
        setMessage(error.message || "Signup failed.");
        return;
      }

      setMessage("Account created. Check your email for verification.", true);
      form.reset();
      return;
    }

    const { error } = await signInWithEmail({ email, password });

    if (error) {
      setMessage(error.message || "Login failed.");
      return;
    }

    window.location.href = "/dashboard";
  } catch (error) {
    setMessage(error.message || "Authentication failed.");
  } finally {
    setBusy(false);
  }
});

async function initAuthPage() {
  const mode = new URLSearchParams(window.location.search).get("mode");
  if (mode === "login") {
    isSignupMode = false;
  } else if (mode === "signup") {
    isSignupMode = true;
  }

  updateModeUI();

  try {
    const user = await getCurrentUser();
    if (user) {
      window.location.href = "/dashboard";
    }
  } catch (error) {
    setMessage(error.message || "Failed to initialize auth.");
  }
}

function unlockTermsOnRead() {
  if (!termsScroll || hasReadTerms) {
    return;
  }

  const reachedBottom =
    termsScroll.scrollTop + termsScroll.clientHeight >= termsScroll.scrollHeight - 8;

  if (reachedBottom) {
    hasReadTerms = true;
    termsCheckbox.disabled = false;
    termsReadStatus.textContent = "Terms reviewed. You can now tick the checkbox and continue.";
    termsReadStatus.classList.add("done");
    termsModal.classList.add("hidden");
  }
}

termsScroll.addEventListener("scroll", unlockTermsOnRead);

function createLottieAnimation(path) {
  return window.lottie.loadAnimation({
    container: authLottieContainer,
    renderer: "svg",
    loop: true,
    autoplay: true,
    path,
    rendererSettings: {
      preserveAspectRatio: "xMidYMid meet"
    }
  });
}

function initAuthLottie() {
  if (!authLottieContainer || !window.lottie) {
    return;
  }

  const animation = createLottieAnimation("/assets/empty_space.json");

  animation.addEventListener("data_failed", () => {
    animation.destroy();
    createLottieAnimation("/assets/landing.json");
  });
}

initAuthPage();
initAuthLottie();
