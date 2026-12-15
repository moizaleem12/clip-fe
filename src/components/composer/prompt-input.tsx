import { useLayoutEffect, useRef } from "react";

type Props = {
  value: string;
  placeholder: string;
  disabled: boolean;
  invalid: boolean;
  describedBy?: string;
  onChange: (value: string) => void;
};

export function PromptInput({ value, placeholder, disabled, invalid, describedBy, onChange }: Props) {
  const editor = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const field = editor.current;
    // Keep the caret intact while typing. Only sync external changes such as prompt reuse.
    if (field && field.innerText !== value) {
      field.textContent = value;
      field.scrollTop = 0;
    }
  }, [value]);

  return (
    <div
      ref={editor}
      className="prompt-input"
      role="textbox"
      aria-label="Your content"
      aria-multiline="true"
      aria-describedby={describedBy}
      aria-invalid={invalid}
      aria-disabled={disabled}
      aria-placeholder={placeholder}
      data-empty={!value}
      contentEditable={disabled ? false : "plaintext-only"}
      onInput={event => {
        const field = event.currentTarget;
        const text = field.innerText;
        if (text.length > 4000) {
          field.textContent = text.slice(0, 4000);
          window.getSelection()?.collapse(field, field.childNodes.length);
        }
        onChange(field.innerText);
      }}
      onKeyDown={event => {
        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
          event.preventDefault();
          if (!disabled && !event.repeat) event.currentTarget.closest("form")?.requestSubmit();
        }
      }}
    />
  );
}
