// Delivered by Originkit · stack: nextjs · styling: tailwind
/* eslint-disable */
// @ts-nocheck
"use client";
import GauzeBlaze, { type GauzeBlazeProps } from "@/components/originkit/ui/hero-58/gauze-blaze"
export type Theme = "light" | "dark"

// Fills the short, wide hero band (the defaults are tuned for a full-screen frame).
const FIT = { scale: 150, amplitude: 52 }

// Background colours must match --bg in hero.css: the canvas is opaque.
const BLAZE: Record<Theme, GauzeBlazeProps> = {
    // Soft blue gauze drawn as ink on white, echoing the original reference.
    light: {
        ground: "light",
        background: "#ffffff",
        baseColor: "#2F6FE0",
        midColor: "#4F94F0",
        accentColor: "#7FB2F5",
        particles: 160,
        speed: 40,
        advanced: { coreColor: "#2F6FE0", exposure: 450, lineOpacity: 80, haze: 0, vignette: 0, edgeGlow: 80 },
    },
    // Brand pink + orange glowing on navy.
    dark: {
        background: "#030712",
        baseColor: "#E8137A",
        midColor: "#FF0F7B",
        accentColor: "#FF6A1A",
        particles: 1000, // embers (component default 400)
        speed: 50,
        advanced: {
            coreColor: "#FF6A1A", // keep the hot centre the button orange, not pale gold
            coreGain: 170, // less core boost so the orange doesn't burn out to yellow-white (default 300)
            edgeGlow: 280, // bloom strength (default 160)
            glowSize: 36, // bloom spread (default 24)
            exposure: 460, // bright, rich colour; hue-preserving tone map keeps orange true (default 300)
            lineOpacity: 52,
            emberSize: 120,
            hazeColor: "#3D0A26",
            haze: 90,
            vignette: 0,
        },
    },
}

const NAV = ["Platform", "AI Insights", "How It Works", "Privacy", "About Us"]

const ARROWS = {
    right: "M4 12h15M13 6l6 6-6 6", // "Discover the Platform"
    "up-right": "M6 18L18 6M8 6h10v10", // nav "get started"
}

function ArrowIcon({ dir, size = 18 }: { dir: keyof typeof ARROWS; size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none"
            stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d={ARROWS[dir]} />
        </svg>
    )
}

export default function Hero({ theme = "light" }: { theme?: Theme }) {
    return (
        <div className="page" data-theme={theme}>
            <header className="nav">
                <a href="/" className="logo" aria-label="Home">
                    {/* a heartbeat brought into focus: viewfinder corners around a pulse line */}
                    <svg width="42" height="42" viewBox="0 0 42 42" aria-hidden="true" fill="none" stroke="currentColor">
                        <path d="M2.5 12V2.5H12M30 2.5h9.5V12M39.5 30v9.5H30M12 39.5H2.5V30" strokeWidth="2.6" />
                        <path d="M9 22h6.5l3-7 4.5 13 3-6H33" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </a>

                <nav className="nav-links" aria-label="Main">
                    {NAV.map((label, i) => (
                        <a key={label} href="#" className={i === 0 ? "active" : undefined}>
                            {label}
                        </a>
                    ))}
                </nav>

                <div className="nav-cta">
                    <a href="#" className="contact">Contact Us</a>
                    <a href="#" className="start-btn" aria-label="Get started">
                        <ArrowIcon dir="up-right" size={22} />
                    </a>
                </div>
            </header>

            <section className="hero">
                <div className="visual" aria-hidden="true">
                    {/* key: remount on theme change so the canvas picks up the new ground */}
                    <GauzeBlaze key={theme} {...FIT} {...BLAZE[theme]} />
                </div>

                <div className="hero-body">
                    <div>
                        <h1>
                            A Smarter Perspective
                            <br />
                            on Your Health.
                        </h1>
                        <p>
                            Bring personal health information into focus with AI-powered insights designed
                            to help you better understand your health.
                        </p>
                    </div>

                    <a href="#" className="cta">
                        Discover the Platform
                        <ArrowIcon dir="right" />
                    </a>
                </div>
            </section>
        </div>
    )
}
