import { useEffect, useState } from "react";

export function useNow() {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function age(time: number, now: number, inline = false) {
  const mins = Math.max(0, Math.floor((now - time) / 60000));
  if (!mins) return inline ? "just now" : "Just now";
  if (mins < 60) return mins + " min ago";
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  if (time >= +day) return Math.floor(mins / 60) + " hr ago";
  day.setDate(day.getDate() - 1);
  if (time >= +day) return inline ? "yesterday" : "Yesterday";
  const date = new Date(time);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === new Date(now).getFullYear() ? undefined : "numeric",
  });
}
