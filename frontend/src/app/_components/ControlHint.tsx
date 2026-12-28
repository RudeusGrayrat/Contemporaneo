"use client";

import { useEffect } from "react";
import styles from "./controlHint.module.css";

// One delegated tooltip for titles and icon controls, including dynamic panels.
export default function ControlHint() {
  useEffect(() => {
    const tip = document.createElement("div");
    tip.className = styles.tip;
    tip.role = "tooltip";
    tip.id = "control-hint";
    tip.hidden = true;
    if ("showPopover" in tip) tip.popover = "manual";
    document.body.appendChild(tip);
    let owner: HTMLElement | null = null;
    let title: string | null = null;
    let timer: number | undefined;
    const observer = new MutationObserver(() => {
      if (owner && (!owner.isConnected || !owner.getClientRects().length)) close();
    });

    function close() {
      window.clearTimeout(timer);
      observer.disconnect();
      if (owner) {
        if (title !== null && owner.getAttribute("title") === "") owner.setAttribute("title", title);
        if (owner.getAttribute("aria-describedby") === tip.id) owner.removeAttribute("aria-describedby");
      }
      owner = null;
      if (!tip.hidden) tip.hidePopover?.();
      tip.hidden = true;
    }

    function enter(event: PointerEvent | FocusEvent) {
      if (!(event.target instanceof Element)) return;
      if (event instanceof PointerEvent && event.pointerType !== "mouse") return;
      if (event instanceof FocusEvent && !event.target.matches(":focus-visible")) return;
      const target = event.target.closest<HTMLElement>("[data-tooltip],[title],button[aria-label],a[aria-label],summary[aria-label],select[aria-label]");
      if (target === owner) return;
      close();
      if (!target || target.dataset.tooltip === "off") return;
      title = target.getAttribute("title");
      const label = target.dataset.tooltip || title || target.getAttribute("aria-label");
      if (!label || !label.trim()) return;
      owner = target;
      // Suppress the browser's second tooltip only for the duration of this interaction.
      if (title) target.setAttribute("title", "");
      timer = window.setTimeout(() => {
        if (!target.isConnected || !target.getClientRects().length) return close();
        tip.textContent = label;
        if (!target.hasAttribute("aria-describedby") && target.getAttribute("aria-label") !== label) {
          target.setAttribute("aria-describedby", tip.id);
        }
        tip.hidden = false;
        tip.showPopover?.();
        const rect = target.getBoundingClientRect();
        const left = rect.left + (rect.width - tip.offsetWidth) / 2;
        const above = rect.top - tip.offsetHeight - 8;
        tip.style.left = Math.max(8, Math.min(left, innerWidth - tip.offsetWidth - 8)) + "px";
        tip.style.top = Math.max(8, Math.min(above >= 8 ? above : rect.bottom + 8, innerHeight - tip.offsetHeight - 8)) + "px";
        observer.observe(document.body, { childList: true, subtree: true });
      }, 320);
    }

    function leave(event: PointerEvent | FocusEvent) {
      if (owner && event.target instanceof Node && owner.contains(event.target) &&
          !(event.relatedTarget instanceof Node && owner.contains(event.relatedTarget))) close();
    }
    const abort = new AbortController();
    const options = { capture: true, signal: abort.signal };
    document.addEventListener("pointerover", enter, options);
    document.addEventListener("focusin", enter, options);
    document.addEventListener("pointerout", leave, options);
    document.addEventListener("focusout", leave, options);
    document.addEventListener("pointerdown", close, options);
    document.addEventListener("keydown", close, options);
    document.addEventListener("scroll", close, options);
    window.addEventListener("resize", close, options);
    window.addEventListener("blur", close, options);
    return () => {
      abort.abort();
      close();
      tip.remove();
    };
  }, []);
  return null;
}
