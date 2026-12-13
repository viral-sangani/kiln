/* Kiln's stand-in for @radix-ui/react-checkbox: the parts Arc uses. See core.tsx. */
import { createContext, useContext, type ButtonHTMLAttributes, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type Ref } from "react";
import { compose, Primitive, useControllable } from "./core";

export type CheckedState = boolean | "indeterminate";
const stateOf = (checked: CheckedState) => (checked === "indeterminate" ? "indeterminate" : checked ? "checked" : "unchecked");
const CheckboxContext = createContext<CheckedState>(false);

export type CheckboxProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "checked" | "defaultChecked" | "value" | "onChange"> & {
  asChild?: boolean;
  checked?: CheckedState;
  defaultChecked?: CheckedState;
  onCheckedChange?: (checked: CheckedState) => void;
  required?: boolean;
  name?: string;
  value?: string;
  ref?: Ref<HTMLButtonElement>;
};

export function Root({ checked: checkedProp, defaultChecked = false, onCheckedChange, required, name, value = "on", disabled, onClick, onKeyDown, children, ...props }: CheckboxProps) {
  const [checked, setChecked] = useControllable<CheckedState>(checkedProp, defaultChecked, onCheckedChange);
  return (
    <CheckboxContext.Provider value={checked}>
      <Primitive
        as="button"
        type="button"
        role="checkbox"
        aria-checked={checked === "indeterminate" ? "mixed" : checked}
        aria-required={required || undefined}
        data-state={stateOf(checked)}
        data-disabled={disabled ? "" : undefined}
        disabled={disabled}
        value={value}
        {...props}
        // Like a native checkbox, Enter does not toggle.
        onKeyDown={compose(onKeyDown, (event: ReactKeyboardEvent) => {
          if (event.key === "Enter") event.preventDefault();
        })}
        onClick={compose(onClick, () => setChecked(checked === "indeterminate" ? true : !checked))}
      >
        {children}
      </Primitive>
      {name ? <input type="checkbox" aria-hidden="true" tabIndex={-1} hidden name={name} value={value} checked={checked === true} required={required} disabled={disabled} readOnly /> : null}
    </CheckboxContext.Provider>
  );
}

export function Indicator({ forceMount, ...props }: HTMLAttributes<HTMLSpanElement> & { asChild?: boolean; forceMount?: true }) {
  const checked = useContext(CheckboxContext);
  if (!checked && !forceMount) return null;
  return <Primitive as="span" data-state={stateOf(checked)} style={{ pointerEvents: "none" }} {...props} />;
}

export { Root as Checkbox, Indicator as CheckboxIndicator };
