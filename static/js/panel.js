/** Owner's page helpers. Every form also works without JavaScript. */
const $ = (selector) => document.querySelector(selector);

// Password: show / hide.
$("#showPassword")?.addEventListener("change", (event) => {
  $("#password").type = event.target.checked ? "text" : "password";
});

// Photo: preview, and shrink it on the phone so that it is sent quickly.
const MAX_SIDE = 1400;
async function shrink(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
  return blob && blob.size < file.size ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
}

let photoReady = Promise.resolve();
const photo = $(".photo input[type=file]");
photo?.addEventListener("change", () => {
  const file = photo.files[0];
  if (!file) return;
  const preview = $("#preview");
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  $("#photoText").textContent = "Акси дигар интихоб кардан";
  photoReady = shrink(file).then((small) => {
    if (photo.files[0] !== file) return; // another photo was chosen meanwhile
    const transfer = new DataTransfer();
    transfer.items.add(small);
    photo.files = transfer.files;
  }).catch(() => { /* the server shrinks the original */ });
});

// Save once: wait for the photo, then block the button.
$("[data-panel-form]")?.addEventListener("submit", async (event) => {
  const form = event.target;
  const button = form.querySelector(".save button");
  event.preventDefault();
  if (button.disabled) return;
  button.disabled = true;
  button.dataset.label = button.textContent;
  button.textContent = button.dataset.busy;
  await photoReady;
  form.submit();
});
// "Back" in the browser may show the page with the blocked button.
window.addEventListener("pageshow", () => {
  document.querySelectorAll(".save button[disabled]").forEach((button) => {
    button.disabled = false;
    button.textContent = button.dataset.label || button.textContent;
  });
});

document.querySelectorAll("[data-confirm]").forEach((form) => {
  form.addEventListener("submit", (event) => { if (!window.confirm(form.dataset.confirm)) event.preventDefault(); });
});

// Price help: what the gold itself costs today.
const tip = $("#goldCost");
if (tip) {
  const rates = JSON.parse($("#rates").textContent);
  const form = $("[data-panel-form]");
  const update = () => {
    const grams = Number(form.elements.weight_grams.value.replace(/\s/g, "").replace(",", "."));
    const purity = form.elements.purity.value;
    const rate = rates[purity];
    tip.hidden = !(grams > 0 && rate);
    if (!tip.hidden) {
      const sum = new Intl.NumberFormat("ru-RU").format(Math.round(grams * rate));
      tip.textContent = `Барои маълумот: ${String(grams).replace(".", ",")} грамм тиллои ${purity} имрӯз тақрибан ${sum} сомонӣ аст, бе кори усто.`;
    }
  };
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  update();
}

// Gold price: show only the part that matters.
const auto = $("#id_auto_rates");
if (auto) {
  const update = () => document.querySelectorAll("[data-when]").forEach((box) => {
    box.hidden = (box.dataset.when === "auto") !== auto.checked;
  });
  auto.addEventListener("change", update);
  update();
}

// Jump to the first mistake.
$(".errorlist")?.closest(".card")?.scrollIntoView({ block: "center" });
