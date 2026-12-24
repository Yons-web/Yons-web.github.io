const SAMPLE_PAYLOAD = {
  event: "booking.requested",
  guest: { name: "Amina El Idrissi", email: "amina@example.com" },
  stay: { nights: 3, guests: 2 },
  preferences: ["courtyard", "breakfast"],
  confirmed: false
};

const jsonInput = document.getElementById("json-input");
const jsonStatus = document.getElementById("json-status");
const tsOutput = document.getElementById("ts-output");
const jsonStats = document.getElementById("json-stats");
const loadSampleBtn = document.getElementById("load-sample-btn");
const formatJsonBtn = document.getElementById("format-json-btn");
const copyTsBtn = document.getElementById("copy-ts-btn");

function toTypeName(value) {
  const parts = String(value).split(/[^a-zA-Z0-9_$]+/).filter(Boolean);
  const name = parts.map((part) => part[0].toUpperCase() + part.slice(1)).join("");
  return /^[A-Za-z_$]/.test(name) ? name : `Type${name || "Item"}`;
}

function propertyName(key) {
  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
}

function inferType(value, name, interfaces) {
  if (value === null) return "null";
  if (Array.isArray(value)) {
    if (value.length === 0) return "unknown[]";
    const types = [...new Set(value.map((item) => inferType(item, `${name}Item`, interfaces)))];
    const elementType = types.length === 1 ? types[0] : `(${types.join(" | ")})`;
    return `${elementType}[]`;
  }
  if (typeof value === "object") {
    const interfaceName = toTypeName(name);
    const fields = Object.entries(value).map(([key, item]) => `  ${propertyName(key)}: ${inferType(item, key, interfaces)};`);
    interfaces.set(interfaceName, `export interface ${interfaceName} {\n${fields.join("\n")}\n}`);
    return interfaceName;
  }
  return typeof value;
}

function countMetrics(node, depth = 0) {
  if (node === null || typeof node !== "object") return { keys: 0, maxDepth: depth };
  if (Array.isArray(node)) {
    const children = node.map((item) => countMetrics(item, depth + 1));
    return {
      keys: children.reduce((sum, child) => sum + child.keys, 0),
      maxDepth: Math.max(depth + 1, ...children.map((child) => child.maxDepth))
    };
  }
  const entries = Object.entries(node);
  const children = entries.map(([, item]) => countMetrics(item, depth + 1));
  return {
    keys: entries.length + children.reduce((sum, child) => sum + child.keys, 0),
    maxDepth: Math.max(depth + 1, ...children.map((child) => child.maxDepth))
  };
}

function renderJsonDemo() {
  try {
    const parsed = JSON.parse(jsonInput.value);
    const interfaces = new Map();
    const rootType = inferType(parsed, "Payload", interfaces);
    const declarations = [...interfaces.values()].reverse();
    const output = declarations.length
      ? declarations.join("\n\n")
      : `export type Payload = ${rootType};`;
    tsOutput.textContent = output;
    const { keys, maxDepth } = countMetrics(parsed);
    jsonStats.textContent = `${keys} keys · depth ${maxDepth} · ${declarations.length || 1} type${declarations.length === 1 ? "" : "s"}`;
    jsonStatus.textContent = "Valid JSON · types generated in this browser";
    jsonStatus.classList.remove("error");
  } catch (error) {
    tsOutput.textContent = "// Correct the JSON syntax to generate a type.";
    jsonStats.textContent = "";
    jsonStatus.textContent = `JSON error: ${error.message}`;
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
  } catch (error) {
    jsonStatus.textContent = `Cannot format invalid JSON: ${error.message}`;
    jsonStatus.classList.add("error");
  }
});

jsonInput.addEventListener("input", renderJsonDemo);

copyTsBtn.addEventListener("click", async () => {
  const label = copyTsBtn.textContent;
  try {
    await navigator.clipboard.writeText(tsOutput.textContent);
    copyTsBtn.textContent = "Copied";
  } catch {
    copyTsBtn.textContent = "Select code";
  }
  window.setTimeout(() => { copyTsBtn.textContent = label; }, 1500);
});

jsonInput.value = JSON.stringify(SAMPLE_PAYLOAD, null, 2);
renderJsonDemo();
