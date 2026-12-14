/**
 * Auth pages: language switch, client-side validation, show/hide password.
 * The server repeats every check, so this only gives faster feedback.
 */
import { initI18n, t } from "./modules/i18n.js";

window.__saidgoldReady = true;
initI18n();

const form = document.querySelector("[data-auth-form]");
const errorBox = document.getElementById("authError");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const rules = {
  registration: (f) => {
    if (!f.username.value.trim()) return [f.username, t("auth.errName")];
    if (!EMAIL_RE.test(f.email.value.trim())) return [f.email, t("auth.errEmail")];
    if (f.password.value.length < 8) return [f.password, t("auth.errPassword")];
    if (/^\d+$/.test(f.password.value)) return [f.password, t("auth.errPasswordDigits")];
    return null;
  },
  login: (f) => {
    if (!f.login.value.trim()) return [f.login, t("auth.errLogin")];
    if (!f.password.value) return [f.password, t("auth.errPasswordEmpty")];
    return null;
  },
  confirm: (f) => (/^\d{5}$/.test(f.code.value.trim()) ? null : [f.code, t("auth.errCode")]),
};

function showError(field, message) {
  form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
  if (!message) { errorBox.hidden = true; return; }
  errorBox.textContent = message;
  errorBox.hidden = false;
  field.setAttribute("aria-invalid", "true");
  field.focus();
}

if (form && errorBox) {
  const check = rules[form.dataset.authForm];
  form.addEventListener("submit", (event) => {
    const problem = check?.(form.elements);
    if (problem) { event.preventDefault(); showError(...problem); }
    else form.querySelector("[type=submit]")?.classList.add("is-loading");
  });
  form.addEventListener("input", (event) => {
    if (event.target.hasAttribute("aria-invalid") && !check?.(form.elements)) showError(null, "");
  });
}

// Code field: digits only.
document.querySelector(".code-input")?.addEventListener("input", (event) => {
  event.target.value = event.target.value.replace(/\D/g, "").slice(0, 5);
});

// Show / hide password.
document.querySelectorAll(".pw-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const input = button.parentElement.querySelector("input");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.setAttribute("aria-pressed", String(show));
  });
});
