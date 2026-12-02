"use strict";

const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const gsap = window.gsap;
const hero = document.querySelector("#page1");

function playGreetings(revealHero) {
    const intro = document.querySelector("#intro");
    if (!gsap || motion.matches) {
        intro.remove();
        revealHero();
        return;
    }

    hero.inert = true;
    intro.hidden = false;
    const greetings = Array.from(intro.querySelectorAll(".greeting"));
    const timeline = gsap.timeline({
        onComplete() {
            intro.remove();
            hero.inert = false;
        }
    });

    gsap.set(greetings, { y: 11 });
    greetings.forEach((greeting, index) => {
        timeline.to(greeting, { autoAlpha: 1, y: 0, duration: index === 0 ? .38 : .12, ease: "power2.out" });
        if (index < greetings.length - 1) {
            timeline.to(greeting, { autoAlpha: 0, y: -10, duration: .12 }, "+=" + (index === 0 ? .38 : .1));
        }
    });
    timeline.call(revealHero, [], "+=.36");
    timeline.to(intro, { yPercent: -100, duration: .72, ease: "power3.inOut" });
}

function setupMagneticHover() {
    if (!gsap) return;
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)", () => {
        const listeners = new AbortController();
        const signal = listeners.signal;

        document.querySelectorAll("[data-magnetic]").forEach((target) => {
            const follower = target.querySelector("[data-follow]");
            const moveX = gsap.quickTo(follower, "x", { duration: .5, ease: "power3.out" });
            const moveY = gsap.quickTo(follower, "y", { duration: .5, ease: "power3.out" });

            target.addEventListener("pointermove", (event) => {
                if (event.pointerType === "touch") return;
                const rect = target.getBoundingClientRect();
                const x = event.clientX - rect.left - rect.width / 2;
                const y = event.clientY - rect.top - rect.height / 2;
                moveX(gsap.utils.clamp(-12, 12, x * .28));
                moveY(y * .38);
            }, { signal });
            target.addEventListener("pointerleave", () => {
                moveX(0);
                moveY(0);
            }, { signal });
        });

        return () => listeners.abort();
    });
}

function createHeroField() {
    const canvas = document.querySelector("#particle-canvas");
    const context = canvas.getContext("2d");
    if (!context) return () => {};

    let width = 0;
    let height = 0;
    let spacing = 15;
    let frame = null;
    let ready = false;
    let onScreen = false;
    const trailLayer = hero.querySelector(".cursor-trail");
    const trailPaths = Array.from(trailLayer.querySelectorAll("path"));
    const trail = [];
    let trailVisible = false;
    const ripples = [];
    const trailLifetime = 520;
    const rippleLifetime = 1000;

    function draw(milliseconds) {
        const time = milliseconds / 1000;
        context.clearRect(0, 0, width, height);
        for (let y = -30; y < height + 45; y += spacing) {
            for (let x = -30; x < width + 45; x += spacing) {
                const dx = x - width / 2;
                const dy = y - height / 2;
                let depth = 22 * Math.sin(x * .010 + y * .005 - time * 1.05)
                    + 15 * Math.cos(y * .018 - x * .004 + time * 1.24);
                for (const ripple of ripples) {
                    const age = Math.max(0, milliseconds - ripple.time);
                    const head = Math.hypot(x - ripple.x, y - ripple.y) - age * .28;
                    if (Math.abs(head) < 92) {
                        const falloff = 1 - Math.abs(head) / 92;
                        depth += 51 * Math.cos(head / 21) * falloff * (1 - age / rippleLifetime) ** 2;
                    }
                }
                const perspective = 1 + depth / 670;
                const horizontal = x + dx * (perspective - 1);
                const vertical = y + dy * (perspective - 1) + depth * .43;
                const centerFade = Math.exp(-((dx / (width * .33)) ** 2) - ((dy / (height * .17)) ** 2));
                context.globalAlpha = Math.max(.12, Math.min(.66, .37 + depth * .003)) * (1 - centerFade * .86);
                context.beginPath();
                context.arc(horizontal, vertical, Math.max(.5, 1.06 + depth * .009), 0, Math.PI * 2);
                context.fill();
            }
        }
    }

    function drawTrail(now) {
        if (trail.length < 2) {
            if (trailVisible) trailLayer.style.opacity = 0;
            trailVisible = false;
            return;
        }

        const last = trail[trail.length - 1];
        const fade = 1 - Math.max(0, now - last.time) / trailLifetime;
        trailLayer.style.opacity = fade ** 2;
        trailVisible = true;

        trailPaths.forEach((path, lineIndex) => {
            let previous;
            let commands = "";
            trail.forEach((point, index) => {
                const before = trail[Math.max(0, index - 1)];
                const after = trail[Math.min(trail.length - 1, index + 1)];
                const dx = after.x - before.x;
                const dy = after.y - before.y;
                const length = Math.hypot(dx, dy) || 1;
                const age = Math.max(0, now - point.time) / trailLifetime;
                const spread = (lineIndex - 1) * (2 + 13 * age);
                const x = Math.round(point.x - dy / length * spread);
                const y = Math.round(point.y + dx / length * spread);

                commands += previous
                    ? ` Q${previous.x} ${previous.y} ${(previous.x + x) / 2} ${(previous.y + y) / 2}`
                    : `M${x} ${y}`;
                previous = { x, y };
            });

            path.setAttribute("d", commands + ` L${previous.x} ${previous.y}`);
        });
    }

    function tick(now) {
        while (trail.length && now - trail[0].time >= trailLifetime) trail.shift();
        while (ripples.length && now - ripples[0].time >= rippleLifetime) ripples.shift();
        draw(now);
        drawTrail(now);
        frame = requestAnimationFrame(tick);
    }

    function update() {
        const visible = ready && onScreen && !document.hidden;
        if (!visible || motion.matches) {
            if (frame !== null) cancelAnimationFrame(frame);
            frame = null;
            trail.length = 0;
            ripples.length = 0;
            drawTrail(0);
            if (visible) draw(0);
            return;
        }
        if (frame === null) frame = requestAnimationFrame(tick);
    }

    function resize() {
        const ratio = Math.min(devicePixelRatio || 1, 2);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        spacing = Math.max(13, Math.min(19, width / 77));
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.fillStyle = "#a13d2c";
        update();
    }

    hero.addEventListener("pointermove", (event) => {
        if (!ready || frame === null) return;
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const time = performance.now();
        const last = trail[trail.length - 1];
        if (last && Math.hypot(x - last.x, y - last.y) < 3) return;
        trail.push({ x, y, time });
        if (trail.length > 42) trail.shift();

        const latestRipple = ripples[ripples.length - 1];
        if (!latestRipple || (time - latestRipple.time > 95 && Math.hypot(x - latestRipple.x, y - latestRipple.y) > 30)) {
            ripples.push({ x, y, time });
            if (ripples.length > 6) ripples.shift();
        }
    });

    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        update();
    }).observe(hero);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener("change", update);
    resize();

    return () => {
        ready = true;
        update();
    };
}

setupMagneticHover();
playGreetings(createHeroField());
