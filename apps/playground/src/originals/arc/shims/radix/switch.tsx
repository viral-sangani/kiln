/* Kiln's stand-in for @radix-ui/react-switch: the parts Arc uses. See core.tsx. */
import { createContext, useContext, type ButtonHTMLAttributes, type HTMLAttributes, type Ref } from "react";
import { compose, Primitive, useControllable } from "./core";

const SwitchContext = createContext(false);

export type SwitchProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value" | "onChange"> & {
  asChild?: boolean;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  required?: boolean;
  name?: string;
  value?: string;
  ref?: Ref<HTMLButtonElement>;
};

export function Root({ checked: checkedProp, defaultChecked = false, onCheckedChange, required, name, value = "on", disabled, onClick, children, ...props }: SwitchProps) {
  const [checked, setChecked] = useControllable(checkedProp, defaultChecked, onCheckedChange);
  return (
    <SwitchContext.Provider value={checked}>
      <Primitive
        as="button"
        type="button"
        role="switch"
        aria-checked={checked}
        aria-required={required || undefined}
        data-state={checked ? "checked" : "unchecked"}
        data-disabled={disabled ? "" : undefined}
        disabled={disabled}
        value={value}
        {...props}
        onClick={compose(onClick, () => setChecked(!checked))}
      >
        {children}
      </Primitive>
      {name ? <input type="checkbox" aria-hidden="true" tabIndex={-1} hidden name={name} value={value} checked={checked} required={required} disabled={disabled} readOnly /> : null}
    </SwitchContext.Provider>
  );
}

export function Thumb(props: HTMLAttributes<HTMLSpanElement> & { asChild?: boolean }) {
  const checked = useContext(SwitchContext);
  return <Primitive as="span" data-state={checked ? "checked" : "unchecked"} {...props} />;
}

export { Root as Switch, Thumb as SwitchThumb };
