"use client";

import { Button } from "@kiln/ui/porcelain";
import { useState } from "react";
import { Drawer } from "@kiln/ui/porcelain";
import { Badge } from "@kiln/ui/porcelain";

/* Drawer: an order list. One controlled drawer shows the order you pick, sliding in from the right. */
const ORDERS = [
  {
    id: "1042",
    customer: "Mara Okafor",
    placed: "today at 9:41",
    status: "Paid",
    lines: [
      { name: "Linen overshirt", qty: 1, price: 98 },
      { name: "Merino socks, 3 pack", qty: 2, price: 24 },
    ],
    shipping: 8,
    address: "Rua das Flores 12, 1200-195 Lisbon",
  },
  {
    id: "1041",
    customer: "Theo Lindqvist",
    placed: "yesterday at 18:02",
    status: "Shipped",
    lines: [{ name: "Canvas tote", qty: 1, price: 42 }],
    shipping: 0,
    address: "Kungsgatan 4, 111 43 Stockholm",
  },
  {
    id: "1040",
    customer: "Ana Ruiz",
    placed: "Mar 2 at 11:15",
    status: "Refunded",
    lines: [
      { name: "Wool beanie", qty: 1, price: 36 },
      { name: "Leather card case", qty: 1, price: 54 },
    ],
    shipping: 6,
    address: "Calle Mayor 7, 28013 Madrid",
  },
];

const money = (n: number) => `€${n.toFixed(2)}`;

export default function DrawerDemo() {
  const [open, setOpen] = useState(false);
  const [order, setOrder] = useState(ORDERS[0]!);
  const subtotal = order.lines.reduce((sum, l) => sum + l.qty * l.price, 0);
  return (
    <div className="w-full max-w-sm divide-y divide-line-soft rounded-panel bg-panel shadow-resting">
      {ORDERS.map((o) => (
        <div key={o.id} className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-body font-medium text-ink">Order #{o.id}</p>
            <p className="truncate text-label text-ink-muted">
              {o.customer} · {money(o.lines.reduce((sum, l) => sum + l.qty * l.price, 0) + o.shipping)}
            </p>
          </div>
          <Button
            size="xs"
            variant="secondary"
            aria-label={`View order ${o.id}`}
            onClick={() => {
              setOrder(o);
              setOpen(true);
            }}
          >
            View
          </Button>
        </div>
      ))}
      {/* The order stays set while the drawer slides out, so its content never blanks mid-exit. */}
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title={`Order #${order.id}`}
        description={`${order.customer}, placed ${order.placed}`}
        footer={({ close }) => (
          <>
            <Button variant="secondary" onClick={close}>
              Close
            </Button>
            <Button onClick={close}>Print packing slip</Button>
          </>
        )}
      >
        <div className="flex flex-col gap-6">
          <Badge tone={order.status === "Refunded" ? "warning" : order.status === "Shipped" ? "success" : "accent"} className="self-start">
            {order.status}
          </Badge>
          <section>
            <h3 className="text-label font-medium text-ink-muted">Items</h3>
            <ul className="mt-2 divide-y divide-line-soft">
              {order.lines.map((l) => (
                <li key={l.name} className="flex items-baseline justify-between gap-3 py-2.5 text-body">
                  <span className="text-ink">
                    {l.name} <span className="text-ink-muted">× {l.qty}</span>
                  </span>
                  <span className="tabular-nums text-ink">{money(l.qty * l.price)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 flex flex-col gap-1.5 border-t border-line-soft pt-3 text-body">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Shipping</dt>
                <dd className="tabular-nums text-ink">{order.shipping ? money(order.shipping) : "Free"}</dd>
              </div>
              <div className="flex justify-between font-medium">
                <dt className="text-ink">Total</dt>
                <dd className="tabular-nums text-ink">{money(subtotal + order.shipping)}</dd>
              </div>
            </dl>
          </section>
          <section>
            <h3 className="text-label font-medium text-ink-muted">Ship to</h3>
            <p className="mt-2 text-body text-ink">{order.address}</p>
          </section>
        </div>
      </Drawer>
    </div>
  );
}
