import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export default function AccessibleSelect({
  ariaLabel,
  className = "",
  onChange,
  options,
  placeholder,
  required = false,
  value,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);
  const listRef = useRef(null);
  const triggerRef = useRef(null);
  const id = useId();
  const triggerId = `${id}-trigger`;
  const listboxId = `${id}-listbox`;
  const menuOptions = [
    { value: "", label: placeholder },
    ...options,
  ];
  const selectedIndex = Math.max(
    0,
    menuOptions.findIndex((option) => option.value === value),
  );

  useEffect(() => {
    if (!isOpen) return undefined;
    function closeOnOutsideClick(event) {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    listRef.current
      ?.querySelector(`[data-option-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, isOpen]);

  function chooseOption(index) {
    onChange(menuOptions[index].value);
    setActiveIndex(index);
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      if (!isOpen) {
        setActiveIndex(selectedIndex);
        setIsOpen(true);
      } else {
        setActiveIndex((current) =>
          (current + direction + menuOptions.length) % menuOptions.length,
        );
      }
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex(event.key === "Home" ? 0 : menuOptions.length - 1);
      return;
    }

    if (isOpen && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      chooseOption(activeIndex);
    } else if (isOpen && event.key === "Escape") {
      event.preventDefault();
      setIsOpen(false);
    } else if (event.key === "Tab") {
      setIsOpen(false);
    }
  }

  return (
    <div className={`accessible-select${isOpen ? " is-open" : ""} ${className}`} ref={containerRef}>
      <button
        aria-activedescendant={isOpen ? `${id}-option-${activeIndex}` : undefined}
        aria-controls={isOpen ? listboxId : undefined}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        aria-required={required || undefined}
        className="accessible-select-trigger"
        id={triggerId}
        onClick={() => {
          if (isOpen) {
            setIsOpen(false);
          } else {
            setActiveIndex(selectedIndex);
            setIsOpen(true);
          }
        }}
        onKeyDown={handleKeyDown}
        ref={triggerRef}
        role="combobox"
        type="button"
      >
        <span className={value ? "" : "accessible-select-placeholder"}>
          {menuOptions[selectedIndex].label}
        </span>
        <ChevronDown aria-hidden="true" className={isOpen ? "is-open" : ""} size={17} />
      </button>
      {isOpen && (
        <div
          aria-labelledby={triggerId}
          className="accessible-select-listbox"
          id={listboxId}
          ref={listRef}
          role="listbox"
        >
          {menuOptions.map((option, index) => (
            <div
              aria-selected={option.value === value}
              className="accessible-select-option"
              data-active={index === activeIndex}
              data-option-index={index}
              id={`${id}-option-${index}`}
              key={option.value || "placeholder"}
              onClick={() => chooseOption(index)}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              role="option"
            >
              <span>{option.label}</span>
              {option.value === value && <Check aria-hidden="true" size={16} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
