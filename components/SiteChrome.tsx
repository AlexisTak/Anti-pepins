"use client";

import dynamic from "next/dynamic";
import type { ToasterProps } from "react-hot-toast";

const CookieBanner = dynamic(() => import("@/components/CookieBanner"), {
  ssr: false,
});

const Toaster = dynamic(
  () => import("react-hot-toast").then((m) => m.Toaster),
  { ssr: false },
);

const TOASTER_OPTIONS: ToasterProps["toastOptions"] = {
  className: "bg-white border border-slate-200 shadow-lg",
  duration: 5000,
  success: {
    icon: "✓",
    style: { background: "#10B981", color: "white" },
  },
  error: {
    icon: "✗",
    style: { background: "#EF4444", color: "white" },
  },
};

export function SiteChrome(): React.JSX.Element {
  return (
    <>
      <CookieBanner />
      <Toaster
        position="top-right"
        reverseOrder={false}
        toastOptions={TOASTER_OPTIONS}
      />
    </>
  );
}
