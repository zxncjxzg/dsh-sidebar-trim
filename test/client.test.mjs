import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = fs.readFileSync(
  new URL("../client/client.js", import.meta.url),
  "utf8",
);

const MODES = ["all", "keep-more", "keep-plugins", "keep-market", "keep-schedules", "off"];

const LABELS = {
  "keep-plugins": ["插件", "Plugins", "プラグイン", "Complementos", "Плагины", "Plug-ins"],
  "keep-market": ["插件市场", "Plugin Market", "プラグインマーケット"],
  "keep-schedules": [
    "自动化任务",
    "Automation tasks",
    "自動化タスク",
    "Tareas de automatización",
    "Tâches d'automatisation",
    "Automatisierungsaufgaben",
    "Задачи автоматизации",
    "Tarefas de automação",
  ],
};

const TITLES = {
  zh: ["全部隐藏", "保留「更多」", "保留「插件」", "保留「插件市场」", "保留「自动化任务」", "不隐藏"],
  en: [
    "Hide all",
    "Keep \u201cMore\u201d",
    "Keep \u201cPlugins\u201d",
    "Keep \u201cPlugin Market\u201d",
    "Keep \u201cAutomation tasks\u201d",
    "Hide nothing",
  ],
};

function walk(node, visit) {
  if (!node || typeof node !== "object") return;
  visit(node);
  for (const child of node.children ?? []) walk(child, visit);
}

function textOf(node) {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (!node || typeof node !== "object") return "";
  return (node.children ?? []).map(textOf).join("");
}

function createHarness(initial = {}) {
  const storage = new Map(Object.entries(initial.localStorage ?? {}));
  const cookieMap = new Map();
  if (initial.mode !== undefined) {
    cookieMap.set("dsh-sidebar-trim.mode", encodeURIComponent(initial.mode));
  }

  let styleTag = null;
  let loaded = null;
  let mountStyle = null;
  let component = null;
  let meta = null;

  const document = {
    documentElement: { lang: initial.lang ?? "zh" },
    get cookie() {
      return Array.from(cookieMap, ([key, value]) => `${key}=${value}`).join("; ");
    },
    set cookie(value) {
      const pair = String(value).split(";")[0];
      const index = pair.indexOf("=");
      if (index > 0) cookieMap.set(pair.slice(0, index).trim(), pair.slice(index + 1).trim());
    },
    querySelector(selector) {
      return selector.startsWith("style[") ? styleTag : null;
    },
    createElement() {
      return { dataset: {}, textContent: "" };
    },
    head: {
      appendChild(tag) {
        styleTag = tag;
      },
    },
  };

  const localStorage = {
    getItem(key) {
      return storage.has(key) ? storage.get(key) : null;
    },
    setItem(key, value) {
      storage.set(key, String(value));
    },
  };

  const React = {
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children: children.flat(Infinity) };
    },
    useState(initialValue) {
      const value = typeof initialValue === "function" ? initialValue() : initialValue;
      return [value, () => {}];
    },
  };

  const window = {
    localStorage,
    __ModuleLoader__: {
      load(spec) {
        loaded = spec;
      },
    },
  };

  const sandbox = {
    console,
    document,
    localStorage,
    navigator: { language: "en-US" },
    window,
  };
  vm.runInNewContext(source, sandbox, { filename: "client/client.js" });
  assert.ok(loaded, "the client module registered itself");

  const plugin = loaded.factory((name) => {
    if (name === "react") return React;
    throw new Error(`unexpected module: ${name}`);
  });

  plugin.apply({
    effect(effect) {
      mountStyle = effect;
      return effect();
    },
    slots: {
      inject(_name, callback) {
        return callback();
      },
      register(nextMeta, nextComponent) {
        meta = nextMeta;
        component = nextComponent;
        return () => {};
      },
    },
  });

  assert.ok(mountStyle, "the stylesheet effect is registered");
  assert.ok(component, "the settings section is registered");
  assert.ok(meta);

  function render() {
    return component();
  }

  function cookieMode() {
    return decodeURIComponent(cookieMap.get("dsh-sidebar-trim.mode") ?? "");
  }

  return {
    document,
    storage,
    get styleTag() {
      return styleTag;
    },
    component: render,
    cookieMode,
  };
}

test("old modes keep their stylesheet behavior and defaults", () => {
  const all = createHarness({ mode: "all" });
  assert.match(all.styleTag.textContent, /\[data-slot="sidebar"\] nav \{\n  display: none !important;/);

  const more = createHarness({ mode: "keep-more" });
  assert.match(more.styleTag.textContent, /nav button:not\(\[aria-haspopup\]\)/);

  const off = createHarness({ mode: "off" });
  assert.equal(off.styleTag.textContent.includes('nav button'), false);

  const invalid = createHarness({ mode: "not-a-mode" });
  assert.equal(invalid.cookieMode(), "not-a-mode");
  assert.match(invalid.styleTag.textContent, /\[data-slot="sidebar"\] nav \{\n  display: none !important;/);
});

test("each keep-one mode hides every nav button except its localized labels", () => {
  for (const mode of ["keep-plugins", "keep-market", "keep-schedules"]) {
    const harness = createHarness({ mode });
    const css = harness.styleTag.textContent;
    for (const label of LABELS[mode]) {
      assert.ok(css.includes(`:not([aria-label=${JSON.stringify(label)}])`), `${mode} keeps ${label}`);
    }
    assert.equal((css.match(/:not\(\[aria-label=/g) ?? []).length, LABELS[mode].length);
    assert.equal(css.includes("[aria-haspopup]"), false);
  }
});

test("the settings page shows the six modes in order in both UI languages", () => {
  for (const lang of ["zh", "en"]) {
    const harness = createHarness({ mode: "all", lang });
    const tree = harness.component();
    const labels = [];
    walk(tree, (node) => {
      if (node.type === "label") labels.push(node);
    });
    assert.equal(labels.length, 6);
    assert.deepEqual(labels.map((label) => label.props["data-selected"]), ["true", "false", "false", "false", "false", "false"]);
    for (const [index, label] of labels.entries()) {
      let title = "";
      walk(label, (node) => {
        if (node.props?.className === "dst-option-title") title = textOf(node);
      });
      assert.equal(title, TITLES[lang][index]);
      const input = label.children.find((node) => node.type === "input");
      assert.equal(input.props.value, MODES[index]);
    }
  }
});

test("picking a keep-one mode applies it immediately and persists it", () => {
  const harness = createHarness({ mode: "all", lang: "en" });
  const tree = harness.component();
  const labels = [];
  walk(tree, (node) => {
    if (node.type === "label") labels.push(node);
  });
  const input = labels[3].children.find((node) => node.type === "input");
  assert.equal(input.props.value, "keep-market");
  input.props.onChange();

  assert.equal(harness.cookieMode(), "keep-market");
  assert.equal(harness.storage.get("dsh-sidebar-trim:mode"), "keep-market");
  assert.match(harness.styleTag.textContent, /:not\(\[aria-label="Plugin Market"\]\)/);

  const nextLabels = [];
  walk(harness.component(), (node) => {
    if (node.type === "label") nextLabels.push(node);
  });
  assert.equal(nextLabels.filter((label) => label.props["data-selected"] === "true").length, 1);
  assert.equal(nextLabels[3].props["data-selected"], "true");
});

test("a mode saved by an earlier version migrates from localStorage to the cookie", () => {
  const harness = createHarness({
    localStorage: { "dsh-sidebar-trim:mode": "keep-schedules" },
  });
  assert.equal(harness.cookieMode(), "keep-schedules");
  assert.match(harness.styleTag.textContent, /:not\(\[aria-label="自动化任务"\]\)/);
});
