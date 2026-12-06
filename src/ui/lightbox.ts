import { h } from "./dom";

/** Click any card image to see it full size. Uses the native <dialog> for focus handling and Esc to close. */
export function initLightbox(root: HTMLElement): void {
  const img = h("img", { alt: "" });
  const caption = h("p", { class: "lightbox__caption" });
  const close = h("button", { class: "lightbox__close", type: "button", "aria-label": "Close" }, "Close ✕");
  const dialog = h("dialog", { class: "lightbox" }, close, img, caption);
  document.body.append(dialog);

  root.addEventListener("click", (e) => {
    const frame = (e.target as HTMLElement).closest<HTMLButtonElement>(".media__frame");
    if (!frame) return;
    const thumb = frame.querySelector("img");
    img.src = frame.dataset.full ?? thumb?.src ?? "";
    img.alt = thumb?.alt ?? "";
    caption.textContent = thumb?.alt ?? "";
    dialog.showModal();
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
}
