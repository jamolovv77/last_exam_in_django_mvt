/**
 * Contact form: client-side validation, then AJAX submit to /contact/.
 * Without JavaScript the form still posts normally (server validates too).
 */
import { getLang, onLangChange, t } from "./i18n.js";

const PHONE_DIGITS = /^(?:992)?\d{9}$/;

export function initContactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  const status = document.getElementById("formStatus");
  const language = document.getElementById("contactLanguage");
  const submit = form.querySelector("[type=submit]");
  const { name, phone } = form.elements;

  const setLanguage = () => { if (language) language.value = getLang(); };
  onLangChange(setLanguage);
  setLanguage();

  function setError(field, message) {
    const slot = form.querySelector(`[data-error-for="${field.name}"]`);
    if (slot) slot.textContent = message || "";
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
  }

  function validate() {
    const errors = [];
    const nameOk = name.value.trim().length >= 2;
    setError(name, nameOk ? "" : t("form.errName"));
    if (!nameOk) errors.push(name);
    const phoneOk = PHONE_DIGITS.test(phone.value.replace(/\D/g, ""));
    setError(phone, phoneOk ? "" : t("form.errPhone"));
    if (!phoneOk) errors.push(phone);
    return errors;
  }

  function showStatus(kind, message) {
    status.hidden = !message;
    status.textContent = message || "";
    status.className = `form-status ${kind === "ok" ? "is-success" : "is-error"}`;
  }

  // Format phone as "918 70 10 01" while typing.
  phone.addEventListener("input", () => {
    const digits = phone.value.replace(/\D/g, "").replace(/^992/, "").slice(0, 9);
    phone.value = [digits.slice(0, 3), digits.slice(3, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(Boolean).join(" ");
    if (phone.hasAttribute("aria-invalid")) validate();
  });
  name.addEventListener("input", () => { if (name.hasAttribute("aria-invalid")) validate(); });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const invalid = validate();
    if (invalid.length) { invalid[0].focus(); return; }

    submit.classList.add("is-loading");
    submit.disabled = true;
    showStatus("", "");
    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
        credentials: "same-origin",
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.ok) {
        form.reset();
        setLanguage();
        showStatus("ok", t("form.ok"));
      } else {
        const fieldErrors = result.errors || {};
        Object.entries(fieldErrors).forEach(([field, messages]) => {
          const input = form.elements[field];
          if (input && input.name) setError(input, messages.join(" "));
        });
        showStatus("error", fieldErrors.__all__?.join(" ") || (Object.keys(fieldErrors).length ? "" : t("form.fail")));
      }
    } catch {
      showStatus("error", t("form.fail"));
    } finally {
      submit.classList.remove("is-loading");
      submit.disabled = false;
    }
  });
}
