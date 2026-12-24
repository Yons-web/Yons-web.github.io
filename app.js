const SAMPLE_PAYLOAD = {
  event: "order.paid",
  currency: "USDC",
  amount: 75,
  network: "solana",
  deliverable: {
    type: "landing-page",
    turnaroundHours: 24,
    responsive: true,
    tags: ["html", "css", "javascript"]
  }
};

const jsonInput = document.getElementById("json-input");
const jsonStatus = document.getElementById("json-status");
const tsOutput = document.getElementById("ts-output");
const jsonStats = document.getElementById("json-stats");
const loadSampleBtn = document.getElementById("load-sample-btn");
const formatJsonBtn = document.getElementById("format-json-btn");
const copyTsBtn = document.getElementById("copy-ts-btn");

function capitalize(str) {
  const clean = str.replace(/[^a-zA-Z0-9]/g, "");
  return clean ? clean[0].toUpperCase() + clean.slice(1) : "NestedItem";
}

function inferType(value, name, interfaces) {
  if (value === null) return "null";
  if (Array.isArray(value)) {
    if (value.length === 0) return "unknown[]";
    const elementTypes = [...new Set(value.map((item) => inferType(item, `${name}Item`, interfaces)))];
    return elementTypes.length === 1 ? `${elementTypes[0]}[]` : `(${elementTypes.join(" | ")})[]`;
  }
  if (typeof value === "object") {
    const interfaceName = capitalize(name);
    const fields = Object.entries(value).map(([key, val]) => {
      const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
      return `  ${safeKey}: ${inferType(val, key, interfaces)};`;
    });
    interfaces.set(interfaceName, `interface ${interfaceName} {\n${fields.join("\n")}\n}`);
    return interfaceName;
  }
  return typeof value;
}

function countMetrics(node, depth = 0) {
  if (node === null || typeof node !== "object") {
    return { keys: 0, maxDepth: depth };
  }
  const entries = Array.isArray(node) ? node.map((v, i) => [String(i), v]) : Object.entries(node);
  let keys = Array.isArray(node) ? 0 : entries.length;
  let maxDepth = depth + 1;
  for (const [, val] of entries) {
    const child = countMetrics(val, depth + 1);
    keys += child.keys;
    if (child.maxDepth > maxDepth) maxDepth = child.maxDepth;
  }
  return { keys, maxDepth };
}

function renderJsonDemo() {
  try {
    const parsed = JSON.parse(jsonInput.value);
    const interfaces = new Map();
    const rootType = inferType(parsed, "WebhookPayload", interfaces);
    const output = interfaces.size
      ? Array.from(interfaces.values()).reverse().join("\n\n")
      : `type WebhookPayload = ${rootType};`;

    tsOutput.textContent = output;
    const { keys, maxDepth } = countMetrics(parsed);
    jsonStats.textContent = `Keys: ${keys} · Max depth: ${maxDepth} · Interfaces: ${interfaces.size || 1}`;
    jsonStatus.textContent = "Valid JSON — TypeScript types generated.";
    jsonStatus.classList.remove("error");
  } catch (err) {
    tsOutput.textContent = "// Fix JSON syntax on the left to inspect types.";
    jsonStats.textContent = "";
    jsonStatus.textContent = `Syntax error: ${err.message}`;
    jsonStatus.classList.add("error");
  }
}

loadSampleBtn.addEventListener("click", () => {
  jsonInput.value = JSON.stringify(SAMPLE_PAYLOAD, null, 2);
  renderJsonDemo();
});

formatJsonBtn.addEventListener("click", () => {
  try {
    jsonInput.value = JSON.stringify(JSON.parse(jsonInput.value), null, 2);
    renderJsonDemo();
  } catch (err) {
    jsonStatus.textContent = `Cannot format invalid JSON: ${err.message}`;
    jsonStatus.classList.add("error");
  }
});

jsonInput.addEventListener("input", renderJsonDemo);

copyTsBtn.addEventListener("click", async () => {
  await copyWithFeedback(copyTsBtn, tsOutput.textContent, "Copy TS");
});

// Scope & quote estimator
const BASE_PRICES = {
  landing: { price: 50, label: "Landing Page / Portfolio" },
  script: { price: 45, label: "Automation / Data Script" },
  bugfix: { price: 30, label: "Bug Fix / UI Polish" },
};

const serviceSelect = document.getElementById("service-type");
const speedSelect = document.getElementById("speed-tier");
const addonInputs = Array.from(document.querySelectorAll(".addons input[type='checkbox']"));
const quoteTotal = document.getElementById("quote-total");
const quoteEta = document.getElementById("quote-eta");
const quoteBrief = document.getElementById("quote-brief");
const copyBriefBtn = document.getElementById("copy-brief-btn");
const mailtoBtn = document.getElementById("mailto-btn");

function updateQuote() {
  const base = BASE_PRICES[serviceSelect.value];
  const rushFee = speedSelect.value === "rush" ? 20 : 0;
  const selectedAddons = addonInputs.filter((input) => input.checked);
  const addonsFee = selectedAddons.reduce((sum, input) => sum + Number(input.value), 0);
  const total = base.price + rushFee + addonsFee;
  const etaText = speedSelect.value === "rush" ? "24 hours" : "48 hours";

  quoteTotal.textContent = `$${total}`;
  quoteEta.textContent = `Estimated delivery: ${etaText}`;

  const addonNames = selectedAddons.length
    ? selectedAddons.map((i) => `- ${i.dataset.label} (+$${i.value})`).join("\n")
    : "- None";

  const briefText = [
    `Service: ${base.label} ($${base.price})`,
    `Turnaround: ${etaText}${rushFee ? ` (+$${rushFee})` : ""}`,
    `Add-ons:\n${addonNames}`,
    `Estimated Total: $${total} (USDC / SOL / Bank Transfer)`,
  ].join("\n\n");

  quoteBrief.value = briefText;
  const subject = encodeURIComponent(`Build Request: ${base.label} ($${total})`);
  const body = encodeURIComponent(`${briefText}\n\nProject details:\n`);
  mailtoBtn.href = `mailto:yon.bcr@proton.me?subject=${subject}&body=${body}`;
}

serviceSelect.addEventListener("change", updateQuote);
speedSelect.addEventListener("change", updateQuote);
addonInputs.forEach((input) => input.addEventListener("change", updateQuote));

copyBriefBtn.addEventListener("click", async () => {
  await copyWithFeedback(copyBriefBtn, quoteBrief.value, "Copy Brief");
});

document.querySelectorAll("[data-copy]").forEach((btn) => {
  const original = btn.textContent;
  btn.addEventListener("click", async () => {
    await copyWithFeedback(btn, btn.dataset.copy, original);
  });
});

async function copyWithFeedback(button, text, originalLabel) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied!";
  } catch {
    button.textContent = "Selected";
  }
  setTimeout(() => {
    button.textContent = originalLabel;
  }, 1500);
}

// Initialize defaults on load
jsonInput.value = JSON.stringify(SAMPLE_PAYLOAD, null, 2);
renderJsonDemo();
updateQuote();
