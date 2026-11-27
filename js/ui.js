const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function showToast(message, tone = "success") {
  const stack = document.querySelector("#toast-stack");
  if (!stack) return;

  const toast = document.createElement("p");
  toast.className = "toast";
  toast.dataset.tone = tone;
  toast.textContent = message;
  stack.append(toast);

  window.setTimeout(() => {
    toast.classList.add("toast--out");
    window.setTimeout(() => toast.remove(), 180);
  }, 3000);
}

export function showSkeleton() {
  const metrics = document.querySelector("#metric-list");
  if (!metrics) return;

  metrics.replaceChildren(
    ...Array.from({ length: 4 }, () => {
      const item = document.createElement("li");
      item.className = "metric skeleton-card";
      const shortLine = document.createElement("span");
      shortLine.className = "skeleton-line skeleton-line--short";
      const line = document.createElement("span");
      line.className = "skeleton-line";
      item.append(shortLine, line);
      return item;
    }),
  );
}

export function animateCounters() {
  document.querySelectorAll("[data-count]").forEach((node) => {
    const target = Number(node.textContent.trim());
    if (!Number.isFinite(target) || target <= 0) return;

    const start = performance.now();
    const duration = 500;

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      node.textContent = String(Math.round(target * progress));
      if (progress < 1) requestAnimationFrame(step);
      else node.textContent = String(target);
    };

    requestAnimationFrame(step);
  });
}

export function initTabs(onChange) {
  const list = document.querySelector('[role="tablist"]');
  if (!list) return;

  const tabs = [...list.querySelectorAll('[role="tab"]')];

  const select = (tab) => {
    tabs.forEach((item) => {
      const active = item === tab;
      item.setAttribute("aria-selected", String(active));
      item.tabIndex = active ? 0 : -1;
    });

    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    if (panel) panel.setAttribute("aria-labelledby", tab.id);

    onChange(tab.dataset.filter);
  };

  list.addEventListener("click", (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab && list.contains(tab)) select(tab);
  });

  list.addEventListener("keydown", (event) => {
    const current = event.target.closest('[role="tab"]');
    if (!current) return;

    const index = tabs.indexOf(current);
    let next = null;

    if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
    if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
    if (event.key === "Home") next = tabs[0];
    if (event.key === "End") next = tabs[tabs.length - 1];

    if (!next) return;
    event.preventDefault();
    select(next);
    next.focus();
  });
}

export function initDealModal(onSubmit) {
  const dialog = document.querySelector("#deal-modal");
  const openButton = document.querySelector("#open-deal-modal");
  const closeButton = document.querySelector("#close-modal");
  const cancelButton = document.querySelector("#cancel-modal");
  const form = document.querySelector("#deal-form");
  if (!dialog || !openButton || !form) return;

  const fields = [...form.querySelectorAll("input")];
  const validators = {
    title: (value) => (value.trim().length >= 4 ? "" : "Минимум 4 символа"),
    amount: (value) => (Number(value) >= 1000 ? "" : "Минимум 1 000 ₽"),
    email: (value) => (EMAIL_RE.test(value.trim()) ? "" : "Введите корректный email"),
  };

  const errorFor = (input) => document.getElementById(`${input.id}-error`);

  const validate = (input, show = true) => {
    const message = validators[input.name]?.(input.value) ?? "";
    if (show) {
      input.setAttribute("aria-invalid", String(Boolean(message)));
      const error = errorFor(input);
      if (error) error.textContent = message;
    }
    return !message;
  };

  fields.forEach((input) => {
    let timer;

    input.addEventListener("blur", () => validate(input));
    input.addEventListener("input", () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => validate(input), 250);
    });
  });

  openButton.addEventListener("click", () => {
    form.reset();
    fields.forEach((input) => {
      input.removeAttribute("aria-invalid");
      const error = errorFor(input);
      if (error) error.textContent = "";
    });
    dialog.showModal();
    fields[0].focus();
  });

  [closeButton, cancelButton].forEach((button) => {
    if (button) button.addEventListener("click", () => dialog.close());
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const valid = fields.map((input) => validate(input)).every(Boolean);
    if (!valid) {
      showToast("Проверьте поля формы", "error");
      const firstInvalid = fields.find(
        (input) => input.getAttribute("aria-invalid") === "true",
      );
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    onSubmit({
      title: fields[0].value.trim(),
      amount: Number(fields[1].value),
      email: fields[2].value.trim(),
    });
    dialog.close();
    showToast("Сделка добавлена");
  });
}

export function initClientDelegation(onClientClick) {
  const list = document.querySelector("#client-list");
  if (!list) return;

  list.addEventListener("click", (event) => {
    if (event.target.closest("a")) return;
    const card = event.target.closest(".client-card");
    if (!card || !list.contains(card)) return;
    onClientClick(card.querySelector("h3")?.textContent ?? "Клиент");
  });
}
