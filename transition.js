"use strict";

try {
    const arrival = JSON.parse(sessionStorage.getItem("portfolio-swipe"));
    if (arrival?.destination === location.href) {
        sessionStorage.removeItem("portfolio-swipe");
        if (typeof arrival.label === "string" && arrival.expires > Date.now() && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
            window.portfolioArrival = arrival.label;
            document.documentElement.style.setProperty("--arrival-label", JSON.stringify(arrival.label));
            document.documentElement.classList.add("is-arriving");
        }
    }
} catch {
    // The page still works when browser storage is unavailable.
}
