"use client";

import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
const [theme, setTheme] = useState("dark");

useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("pingus-theme") : null;
    const initial = saved === "light" || saved === "dark" ? saved : "dark";
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
}, []);

const toggleTheme = () => {
    setTheme((prev) => {
    const next = prev === "dark" ? "light" : "dark";
    localStorage.setItem("pingus-theme", next);
    document.documentElement.setAttribute("data-theme", next);
    return next;
    });
};

return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
    {children}
    </ThemeContext.Provider>
);
}

export function useTheme() {
const ctx = useContext(ThemeContext);
if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
return ctx;
}