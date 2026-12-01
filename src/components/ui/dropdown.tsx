"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const EASE = [0.23, 1, 0.32, 1] as const;
const EXIT = [0.4, 0, 1, 1] as const;
const NONE = { duration: 0 } as const;
const ROW_H = 32;

export type DropdownItem = {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
};

export type DropdownProps = {
  items: DropdownItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  emptyLabel?: string;
  className?: string;
  defaultOpen?: boolean;
  id?: string;
  required?: boolean;
};

export function Dropdown({
  items,
  value,
  defaultValue,
  onChange,
  label = "Options",
  placeholder = "Select an option",
  disabled = false,
  emptyLabel = "Nothing to choose",
  className = "",
  defaultOpen = false,
  id,
  required = false,
}: DropdownProps) {
  const uid = useId();
  const listId = `${uid}-list`;
  const itemId = useCallback((i: number) => `${uid}-opt-${i}`, [uid]);
  const [uncontrolled, setUncontrolled] = useState<string | null>(defaultValue ?? null);
  const selectedValue = value !== undefined ? value : uncontrolled;
  const selectedIndex = items.findIndex((item) => item.value === selectedValue);
  const selectedItem = selectedIndex >= 0 ? items[selectedIndex] : null;
  const [open, setOpen] = useState(defaultOpen);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const viaKey = useRef(false);
  const buffer = useRef("");
  const bufferTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emit = useRef(onChange);
  emit.current = onChange;
  const reduced = useReducedMotion();

  const step = useCallback((from: number, dir: 1 | -1) => {
    const n = items.length;
    if (n === 0) return -1;
    let i = from;
    for (let k = 0; k < n; k++) {
      i = (i + dir + n) % n;
      if (!items[i].disabled) return i;
    }
    return from;
  }, [items]);

  const edge = useCallback((dir: 1 | -1) => step(dir === 1 ? -1 : items.length, dir), [step, items.length]);

  const close = useCallback((restoreFocus = true) => {
    buffer.current = "";
    setOpen(false);
    setActiveIndex(-1);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  const openMenu = useCallback((index?: number) => {
    if (disabled || items.length === 0) return;
    const usable = selectedIndex >= 0 && !items[selectedIndex].disabled;
    viaKey.current = true;
    setActiveIndex(index ?? (usable ? selectedIndex : edge(1)));
    setOpen(true);
  }, [disabled, items, selectedIndex, edge]);

  const select = useCallback((index: number) => {
    const item = items[index];
    if (!item || item.disabled) return;
    if (value === undefined) setUncontrolled(item.value);
    emit.current?.(item.value);
    close();
  }, [items, value, close]);

  const typeahead = useCallback((char: string) => {
    if (bufferTimer.current) clearTimeout(bufferTimer.current);
    buffer.current += char.toLowerCase();
    bufferTimer.current = setTimeout(() => { buffer.current = ""; }, 600);
    const q = buffer.current;
    const from = activeIndex < 0 ? 0 : activeIndex;
    const start = q.length > 1 ? from : from + 1;
    for (let k = 0; k < items.length; k++) {
      const i = (start + k) % items.length;
      const item = items[i];
      if (!item.disabled && item.label.toLowerCase().startsWith(q)) {
        viaKey.current = true;
        setActiveIndex(i);
        return;
      }
    }
  }, [items, activeIndex]);

  useEffect(() => { if (open) listRef.current?.focus(); }, [open]);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    const onBlur = () => close(false);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("blur", onBlur);
    };
  }, [open, close]);
  useEffect(() => {
    if (!open || activeIndex < 0 || !viaKey.current) return;
    viaKey.current = false;
    itemRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);
  useEffect(() => () => {
    if (bufferTimer.current) clearTimeout(bufferTimer.current);
  }, []);

  const triggerProps = {
    ref: triggerRef,
    id,
    type: "button" as const,
    disabled,
    "aria-haspopup": "listbox" as const,
    "aria-expanded": open,
    "aria-required": required || undefined,
    "aria-controls": open ? listId : undefined,
    onClick: () => (open ? close() : openMenu()),
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openMenu();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        openMenu(edge(-1));
      }
    },
  };

  const listProps = {
    ref: listRef,
    id: listId,
    role: "listbox" as const,
    tabIndex: -1,
    "aria-activedescendant": activeIndex >= 0 ? itemId(activeIndex) : undefined,
    onKeyDown: (event: React.KeyboardEvent<HTMLUListElement>) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        viaKey.current = true;
        setActiveIndex((index) => step(index, event.key === "ArrowDown" ? 1 : -1));
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        viaKey.current = true;
        setActiveIndex(edge(event.key === "Home" ? 1 : -1));
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        select(activeIndex);
      } else if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "Tab") {
        event.preventDefault();
        close();
      } else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        typeahead(event.key);
      }
    },
  };

  const getItemProps = (index: number) => ({
    id: itemId(index),
    role: "option" as const,
    "aria-selected": index === selectedIndex,
    "aria-disabled": items[index]?.disabled ? (true as const) : undefined,
    ref: (element: HTMLLIElement | null) => { itemRefs.current[index] = element; },
    onPointerMove: () => {
      if (items[index]?.disabled) return;
      viaKey.current = false;
      setActiveIndex(index);
    },
    onClick: () => select(index),
  });

  return (
    <div ref={rootRef} className={`relative inline-block text-left ${open ? "z-[60]" : ""} ${className}`}>
      <button
        {...triggerProps}
        className="flex h-9 w-full select-none items-center justify-between gap-2 whitespace-nowrap rounded-[9px] border border-stone-200 bg-white px-3 text-[13px] font-medium text-stone-700 outline-none transition-[box-shadow,border-color] duration-150 disabled:opacity-50 dark:border-white/[0.16] dark:bg-[#1D1D1A] dark:text-stone-200"
      >
        <span className="sr-only">{label}: {selectedItem ? selectedItem.label : placeholder}</span>
        <span aria-hidden className="truncate">{selectedItem?.label ?? placeholder}</span>
        <motion.svg aria-hidden viewBox="0 0 12 12" className="size-3 shrink-0 text-stone-500"
          initial={false} animate={{ rotate: open ? 180 : 0 }}
          transition={reduced ? NONE : { type: "spring", stiffness: 700, damping: 46, mass: 0.5 }}>
          <path d="M3 4.75 6 7.75 9 4.75" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </motion.svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6, transition: reduced ? NONE : { duration: 0.12, ease: EXIT } }}
            transition={reduced ? NONE : { type: "spring", stiffness: 620, damping: 38, mass: 0.6, opacity: { duration: 0.12, ease: EASE } }}
            style={{ transformOrigin: "top left" }}
            className="absolute left-0 top-[calc(100%+6px)] z-50 min-w-full whitespace-nowrap rounded-[11px] border border-emerald-100 bg-[#f2f8f2] p-[5px] shadow-[0_16px_36px_-18px_rgba(28,25,23,0.5)]"
          >
            <ul {...listProps} aria-label={label} className="relative max-h-[216px] overflow-y-auto outline-none [scrollbar-gutter:stable]">
              <motion.span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-8 rounded-[7px] bg-emerald-100"
                initial={false} animate={{ y: activeIndex < 0 ? 0 : activeIndex * ROW_H, opacity: activeIndex < 0 ? 0 : 1 }}
                transition={reduced ? NONE : { type: "spring", stiffness: 700, damping: 46, mass: 0.5, opacity: { duration: 0.1, ease: EASE } }} />
              {items.map((item, i) => {
                const active = i === activeIndex && !item.disabled;
                const picked = i === selectedIndex;
                return (
                  <li key={item.value} {...getItemProps(i)}
                    className={`relative flex h-8 cursor-default select-none items-center rounded-[7px] px-2.5 text-[13px] ${item.disabled ? "text-stone-400" : active ? "text-stone-900" : "text-stone-700"}`}>
                    <span className="relative flex min-w-0 flex-1 items-center gap-3">
                      <span className="truncate">{item.label}</span>
                      {item.hint ? <span className="ml-auto shrink-0 font-mono text-[10.5px] text-stone-500">{item.hint}</span> : null}
                    </span>
                    <motion.span aria-hidden initial={false} animate={{ opacity: picked ? 1 : 0, scale: picked ? 1 : 0.7 }}
                      transition={reduced ? NONE : { type: "spring", stiffness: 520, damping: 34, mass: 0.45 }}
                      className="relative ml-2 flex size-[14px] shrink-0 items-center justify-center">
                      <svg viewBox="0 0 14 14" className="size-[14px]">
                        <path d="M3 7.4 5.8 10.2 11 4.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </motion.span>
                  </li>
                );
              })}
              {items.length === 0 && <li role="presentation" className="flex h-8 items-center px-2.5 text-[13px] text-stone-500">{emptyLabel}</li>}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Dropdown;
