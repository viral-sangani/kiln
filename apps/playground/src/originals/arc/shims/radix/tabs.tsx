/* Kiln's stand-in for @radix-ui/react-tabs: the parts Arc uses. See core.tsx. */
import { createContext, useContext, useRef, type ButtonHTMLAttributes, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref } from "react";
import { compose, composeRefs, moveFocus, Primitive, useControllable, useId } from "./core";

interface Ctx {
  value: string;
  setValue: (value: string) => void;
  baseId: string;
  orientation: "horizontal" | "vertical";
  activationMode: "automatic" | "manual";
}
const TabsContext = createContext<Ctx | null>(null);
const useTabs = () => {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("Tabs parts must be inside Tabs.Root");
  return ctx;
};
const safe = (value: string) => value.replace(/\s+/g, "-");

export type RootProps = Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "dir"> & {
  asChild?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: "horizontal" | "vertical";
  activationMode?: "automatic" | "manual";
  dir?: "ltr" | "rtl";
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
};

export function Root({ value: valueProp, defaultValue = "", onValueChange, orientation = "horizontal", activationMode = "automatic", ...props }: RootProps) {
  const [value, setValue] = useControllable(valueProp, defaultValue, onValueChange);
  const baseId = useId("tabs");
  return (
    <TabsContext.Provider value={{ value, setValue, baseId, orientation, activationMode }}>
      <Primitive data-orientation={orientation} {...props} />
    </TabsContext.Provider>
  );
}

export type ListProps = HTMLAttributes<HTMLDivElement> & { asChild?: boolean; loop?: boolean; ref?: Ref<HTMLDivElement> };

export function List({ loop = true, ref, onKeyDown, ...props }: ListProps) {
  const ctx = useTabs();
  const node = useRef<HTMLElement | null>(null);
  return (
    <Primitive
      role="tablist"
      aria-orientation={ctx.orientation}
      data-orientation={ctx.orientation}
      {...props}
      ref={composeRefs(ref, node)}
      onKeyDown={compose(onKeyDown, (event: ReactKeyboardEvent) => {
        if (moveFocus(node.current, '[role="tab"]', event.key, ctx.orientation, loop)) event.preventDefault();
      })}
    />
  );
}

export type TriggerProps = ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean; value: string; ref?: Ref<HTMLButtonElement> };

export function Trigger({ value, disabled, onMouseDown, onKeyDown, onFocus, ...props }: TriggerProps) {
  const ctx = useTabs();
  const selected = ctx.value === value;
  return (
    <Primitive
      as="button"
      type="button"
      role="tab"
      id={`${ctx.baseId}-trigger-${safe(value)}`}
      aria-selected={selected}
      aria-controls={`${ctx.baseId}-content-${safe(value)}`}
      data-state={selected ? "active" : "inactive"}
      data-disabled={disabled ? "" : undefined}
      data-orientation={ctx.orientation}
      disabled={disabled}
      tabIndex={selected ? 0 : -1}
      {...props}
      onMouseDown={compose(onMouseDown, (event: React.MouseEvent) => {
        if (!disabled && event.button === 0 && !event.ctrlKey) ctx.setValue(value);
        else event.preventDefault();
      })}
      onKeyDown={compose(onKeyDown, (event: ReactKeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") ctx.setValue(value);
      })}
      onFocus={compose(onFocus, () => {
        if (!selected && !disabled && ctx.activationMode === "automatic") ctx.setValue(value);
      })}
    />
  );
}

export type ContentProps = HTMLAttributes<HTMLDivElement> & { asChild?: boolean; value: string; forceMount?: true; ref?: Ref<HTMLDivElement> };

export function Content({ value, forceMount, ...props }: ContentProps) {
  const ctx = useTabs();
  const selected = ctx.value === value;
  if (!selected && !forceMount) return null;
  return (
    <Primitive
      role="tabpanel"
      id={`${ctx.baseId}-content-${safe(value)}`}
      aria-labelledby={`${ctx.baseId}-trigger-${safe(value)}`}
      data-state={selected ? "active" : "inactive"}
      data-orientation={ctx.orientation}
      tabIndex={0}
      {...props}
    />
  );
}

export { Root as Tabs, List as TabsList, Trigger as TabsTrigger, Content as TabsContent };
