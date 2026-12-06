/** Minimal element builder: keeps the UI modules readable without a framework. */

type Child = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number | boolean | undefined> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue;
    if (key === "class") el.className = String(value);
    else if (key === "text") el.textContent = String(value);
    else el.setAttribute(key, value === true ? "" : String(value));
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.append(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return el;
}

export function externalLink(href: string, label: string, cls = ""): HTMLAnchorElement {
  const isExternal = /^https?:\/\//.test(href);
  return h(
    "a",
    { class: cls, href, target: isExternal ? "_blank" : undefined, rel: isExternal ? "noopener noreferrer" : undefined },
    label,
  );
}
