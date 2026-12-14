// Delivered by Originkit · stack: nextjs · styling: tailwind
/* eslint-disable */
// @ts-nocheck
"use client";
import Hero from "@/components/originkit/ui/hero-58/hero-58-hero"

declare global { interface Window { HERO_THEME?: string } }

// Light by default; open with #dark (or set window.HERO_THEME) for the dark theme.
const theme = location.hash === "#dark" || window.HERO_THEME === "dark" ? "dark" : "light"
document.body.dataset.theme = theme

export default function App() {
    return <Hero theme={theme} />
}
