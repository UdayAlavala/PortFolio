"use strict";

const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const gsap = window.gsap;
const scrollTrigger = window.ScrollTrigger;
const hero = document.querySelector("#page1");

function playGreetings(revealHero) {
    const intro = document.querySelector("#intro");
    if (location.hash || window.scrollY > 0) {
        intro.remove();
        revealHero();
        return;
    }

    const portfolio = document.querySelector("#portfolio");
    const welcome = intro.querySelector(".welcome-panel");
    const explore = welcome.querySelector(".welcome-explore");
    portfolio.inert = true;
    intro.hidden = false;

    function showWelcome() {
        intro.removeAttribute("aria-hidden");
        welcome.hidden = false;
        const listeners = new AbortController();
        const signal = listeners.signal;
        let touchStart;

        function enterPortfolio(event) {
            listeners.abort();
            const focusHero = event.type === "keydown" || (event.type === "click" && event.detail === 0);

            function finish() {
                intro.remove();
                portfolio.inert = false;
                if (focusHero) hero.focus({ preventScroll: true });
            }

            revealHero();
            if (gsap && !motion.matches) {
                gsap.to(intro, { yPercent: -100, duration: .6, ease: "power3.inOut", onComplete: finish });
            } else {
                finish();
            }
        }

        explore.addEventListener("click", enterPortfolio, { signal });
        window.addEventListener("wheel", (event) => {
            if (!event.ctrlKey && event.deltaY > 0) enterPortfolio(event);
        }, { passive: true, signal });
        welcome.addEventListener("touchstart", (event) => {
            touchStart = event.touches.length === 1 ? event.touches[0].clientY : undefined;
        }, { passive: true, signal });
        welcome.addEventListener("touchmove", (event) => {
            if (touchStart !== undefined && event.touches.length === 1 && touchStart - event.touches[0].clientY > 28) {
                enterPortfolio(event);
            }
        }, { passive: true, signal });
        window.addEventListener("keydown", (event) => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            if (event.target === explore && event.key === " ") return;
            if (["ArrowDown", "PageDown", " ", "End"].includes(event.key)) {
                event.preventDefault();
                enterPortfolio(event);
            }
        }, { signal });
    }

    if (!gsap || motion.matches) {
        showWelcome();
        return;
    }

    const greetings = Array.from(intro.querySelectorAll(".greeting"));
    const timeline = gsap.timeline({ onComplete: showWelcome });

    gsap.set(greetings, { y: 11 });
    greetings.forEach((greeting, index) => {
        timeline.to(greeting, { autoAlpha: 1, y: 0, duration: index === 0 ? .38 : .12, ease: "power2.out" });
        const isLast = index === greetings.length - 1;
        const hold = index === 0 ? .38 : isLast ? .36 : .1;
        timeline.to(greeting, { autoAlpha: 0, y: -10, duration: .12 }, "+=" + hold);
    });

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

function setupButtonSwipes() {
    if (!gsap) return;
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        const listeners = new AbortController();
        const signal = listeners.signal;
        const hover = window.matchMedia("(any-hover: hover)");
        const cleanups = [];

        document.querySelectorAll(".menu-toggle, [data-resume]").forEach((button) => {
            const fill = document.createElement("span");
            fill.className = "button-swipe-fill";
            fill.setAttribute("aria-hidden", "true");

            const content = document.createElement("span");
            content.className = "button-swipe-content";
            content.append(...button.childNodes);
            button.append(fill, content);
            button.classList.add("button-swipe");
            gsap.set(fill, { yPercent: 100, y: 0 });

            let animation;
            let hovered = false;
            let focused = button.matches(":focus-visible");
            let active = false;

            function update() {
                const shouldFill = hovered || focused;
                if (shouldFill === active) return;
                active = shouldFill;
                animation?.kill();
                animation = gsap.timeline();

                if (active) {
                    animation
                        .to(fill, { yPercent: 0, duration: .55, ease: "power3.inOut" })
                        .to(content, { color: "#fff", duration: .18 }, .14);
                } else {
                    animation
                        .to(fill, { yPercent: -100, duration: .5, ease: "power3.inOut" })
                        .to(content, { color: getComputedStyle(button).color, duration: .18 }, .24)
                        .set(content, { clearProps: "color" })
                        .set(fill, { yPercent: 100 });
                }
            }

            button.addEventListener("pointerenter", (event) => {
                hovered = hover.matches && event.pointerType !== "touch";
                update();
            }, { signal });
            button.addEventListener("pointerleave", () => {
                hovered = false;
                update();
            }, { signal });
            button.addEventListener("focus", () => {
                focused = button.matches(":focus-visible");
                update();
            }, { signal });
            button.addEventListener("blur", () => {
                focused = false;
                update();
            }, { signal });
            update();

            cleanups.push(() => {
                animation?.kill();
                button.classList.remove("button-swipe");
                button.replaceChildren(...content.childNodes);
            });
        });

        return () => {
            listeners.abort();
            cleanups.forEach((cleanup) => cleanup());
        };
    });
}

function createHeroField() {
    const canvas = document.querySelector("#contour-canvas");
    const context = canvas.getContext("2d");
    if (!context) return { reveal() {}, refresh() {} };

    let width = 0;
    let height = 0;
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
        const dark = hero.classList.contains("is-dark");
        const columns = Math.ceil(width / 16);
        const gap = Math.max(16, Math.min(30, height / 36));
        const color = dark ? "255, 255, 255" : "199, 74, 29";
        const gradient = context.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, `rgba(${color}, .42)`);
        gradient.addColorStop(.46, `rgba(${color}, .12)`);
        gradient.addColorStop(.66, `rgba(${color}, .2)`);
        gradient.addColorStop(1, `rgba(${color}, .47)`);

        context.clearRect(0, 0, width, height);
        context.strokeStyle = gradient;

        const waves = ripples.map((ripple) => {
            const age = Math.max(0, milliseconds - ripple.time);
            return { ...ripple, radius: age * .32, strength: 45 * (1 - age / rippleLifetime) ** 2 };
        });

        for (let row = -2; row * gap < height + 80; row++) {
            const y = row * gap;
            context.beginPath();
            for (let column = 0; column <= columns; column++) {
                const x = column * width / columns;
                let heightOffset = 46 * Math.sin(x * .006 + y * .008 - time * .8)
                    + 23 * Math.cos(x * .013 - y * .004 + time * .6)
                    + (x - width / 2) * .08;

                for (const wave of waves) {
                    const front = Math.hypot(x - wave.x, y - wave.y) - wave.radius;
                    if (Math.abs(front) < 78) {
                        heightOffset += Math.cos(front / 19) * (1 - Math.abs(front) / 78) * wave.strength;
                    }
                }
                if (column === 0) context.moveTo(x, y + heightOffset);
                else context.lineTo(x, y + heightOffset);
            }
            context.lineWidth = row % 4 === 0 ? 1.15 : .65;
            context.stroke();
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
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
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

    return {
        reveal() {
            ready = true;
            update();
        },
        refresh: update
    };
}

function setupScrollReveals() {
    if (!gsap || !scrollTrigger) return;

    gsap.registerPlugin(scrollTrigger);
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray("[data-reveal]").forEach((element) => {
            gsap.timeline({
                scrollTrigger: {
                    trigger: element,
                    start: "top 94%",
                    toggleActions: "play none none reverse"
                }
            })
                .fromTo(element, { opacity: .55, y: 24 }, { opacity: 1, y: 0, duration: .48, ease: "power2.out" })
                .to(element, { y: -4, duration: .14, repeat: 1, yoyo: true, ease: "sine.inOut" });
        });
    });
}

function setupCursorHighlight() {
    const ring = document.querySelector(".cursor-highlight");
    let pointer;
    let scrollFrame = null;

    function updateTarget(target) {
        ring.classList.toggle("is-over-project", Boolean(target?.closest?.(".project-link")));
        ring.classList.toggle("is-over-control", Boolean(target?.closest?.("a, button, [data-magnetic]")));
    }

    function hide() {
        pointer = undefined;
        ring.classList.remove("is-visible");
        updateTarget(null);
    }

    window.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        pointer = { x: event.clientX, y: event.clientY };
        updateTarget(event.target);
        ring.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
        if (!ring.classList.contains("is-visible")) {
            // Position the follower at the pointer before enabling its transition.
            ring.getBoundingClientRect();
            ring.classList.add("is-visible");
        }
    }, { passive: true });

    window.addEventListener("scroll", () => {
        if (!pointer || scrollFrame !== null) return;
        scrollFrame = requestAnimationFrame(() => {
            scrollFrame = null;
            if (pointer) updateTarget(document.elementFromPoint(pointer.x, pointer.y));
        });
    }, { capture: true, passive: true });

    document.documentElement.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
}

function setupPageScroll(refreshField) {
    const body = document.body;
    const navigation = hero.querySelector(".hero-nav");
    const track = hero.querySelector(".name-track");
    const nameRun = track.firstElementChild;
    const about = document.querySelector("#about");
    const profileSections = document.querySelectorAll("#about, #skills");
    const menuToggle = document.querySelector(".menu-toggle");
    const themedSections = Array.from(document.querySelectorAll("[data-menu-theme]"));
    let lastLayoutScroll;
    let heroHeight;
    let loopWidth;
    let frame = null;
    let lastFrame;
    let previousScroll = Math.max(0, window.scrollY);
    let previousProgress;
    let namePosition = 0;
    const marqueeCruiseSpeed = .075;
    let nameDirection = -1;
    let nameSpeed = marqueeCruiseSpeed;
    let ready = false;

    function update(now) {
        frame = null;
        const position = window.scrollY;
        const progress = Math.max(0, Math.min(1, position / heroHeight));
        if (progress !== previousProgress) {
            previousProgress = progress;
            const showMenu = progress >= .3;
            const dark = progress >= .4;
            const wasDark = hero.classList.contains("is-dark");

            hero.classList.toggle("is-dark", dark);
            about.classList.toggle("is-dark", dark);
            body.classList.toggle("has-floating-menu", showMenu);
            menuToggle.inert = !showMenu;
            navigation.inert = showMenu;

            if (wasDark !== dark) refreshField();
        }

        if (position !== lastLayoutScroll) {
            lastLayoutScroll = position;
            profileSections.forEach((section) => {
                if (motion.matches) {
                    section.style.removeProperty("--section-top-radius");
                    return;
                }
                const approach = section.getBoundingClientRect().top / (window.innerHeight * .52);
                const radius = 82 * Math.max(0, Math.min(1, approach));
                section.style.setProperty("--section-top-radius", `${radius}px`);
            });
            if (progress >= .3) {
                const sampleY = menuToggle.offsetTop + menuToggle.offsetHeight / 2;
                const section = themedSections.find((candidate) => {
                    const bounds = candidate.getBoundingClientRect();
                    return bounds.top <= sampleY && bounds.bottom > sampleY;
                });
                const onDark = section?.dataset.menuTheme === "scroll"
                    ? section.classList.contains("is-dark")
                    : section?.dataset.menuTheme === "dark";
                menuToggle.classList.toggle("is-on-dark", onDark);
            }
        }

        const heroScroll = progress * heroHeight;
        const scrollDelta = heroScroll - previousScroll;
        previousScroll = heroScroll;
        const elapsed = Math.min(34, now - (lastFrame ?? now));
        lastFrame = now;
        if (!ready || motion.matches || !loopWidth) {
            track.style.removeProperty("transform");
            return;
        }

        if (scrollDelta !== 0) {
            nameDirection = Math.sign(scrollDelta);
            nameSpeed = Math.max(marqueeCruiseSpeed, Math.min(1.05, Math.abs(scrollDelta) / (elapsed || 16) * 1.65));
        } else {
            nameSpeed = marqueeCruiseSpeed + (nameSpeed - marqueeCruiseSpeed) * Math.exp(-elapsed / 135);
        }
        namePosition += nameDirection * nameSpeed * elapsed;

        // Both runs contain identical text, so wrapping is seamless in either direction.
        namePosition = ((namePosition % loopWidth) + loopWidth) % loopWidth - loopWidth;
        track.style.transform = `translate3d(${namePosition}px, 0, 0)`;
        if (progress < 1) queueUpdate();
    }

    function measure() {
        heroHeight = Math.max(1, hero.offsetHeight);
        loopWidth = nameRun.getBoundingClientRect().width;
        previousProgress = undefined;
        lastLayoutScroll = undefined;
        queueUpdate();
    }

    function queueUpdate() {
        if (frame === null) frame = requestAnimationFrame(update);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(hero);
    observer.observe(nameRun);
    window.addEventListener("scroll", queueUpdate, { passive: true });
    motion.addEventListener("change", measure);
    measure();

    return () => {
        ready = true;
        queueUpdate();
    };
}

function setupMenu() {
    const menuToggle = document.querySelector(".menu-toggle");
    const menu = document.querySelector("#site-menu");
    menuToggle.addEventListener("click", () => {
        menu.showModal();
        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute("aria-label", "Close navigation");
    });
    menu.addEventListener("close", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
    });

}

function setupSectionNavigation() {
    const wipe = document.querySelector(".navigation-wipe");
    const label = wipe.querySelector("span");
    const menu = document.querySelector("#site-menu");
    let navigating = false;

    function clearWipe() {
        wipe.hidden = true;
        document.documentElement.classList.remove("is-arriving");
        document.documentElement.style.removeProperty("--arrival-label");
        navigating = false;
    }

    function revealPage(timeline, onReveal, position) {
        return timeline.to(wipe, { yPercent: -100, duration: .6, ease: "power3.inOut" }, position)
            .call(() => {
                clearWipe();
                onReveal?.();
            });
    }

    if (window.portfolioArrival && gsap && !motion.matches) {
        navigating = true;
        label.textContent = window.portfolioArrival;
        wipe.hidden = false;
        document.documentElement.classList.remove("is-arriving");
        gsap.set(wipe, { yPercent: 0 });
        gsap.set(label, { opacity: 1, y: 0 });
        revealPage(gsap.timeline());
    } else {
        clearWipe();
    }

    window.addEventListener("pageshow", (event) => {
        if (event.persisted) clearWipe();
    });

    document.querySelectorAll(".hero-nav a, .site-menu nav a, [data-swipe]").forEach((link) => {
        link.addEventListener("click", (event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const destination = new URL(link.href);
            const samePage = destination.origin === location.origin && destination.pathname === location.pathname && destination.search === location.search;
            const section = samePage && document.getElementById(destination.hash.slice(1));

            if (menu.open) menu.close();
            if (samePage && !section) {
                event.preventDefault();
                return;
            }
            if (!section && (!gsap || motion.matches)) return;

            event.preventDefault();
            if (navigating) return;

            function goToSection() {
                if (location.hash !== destination.hash) history.pushState(null, "", destination.hash);
                section.scrollIntoView({ behavior: "instant" });
            }

            function focusSection() {
                const target = section.querySelector("[tabindex='-1']") || section;
                target.focus({ preventScroll: true });
            }

            if (!gsap || motion.matches) {
                goToSection();
                requestAnimationFrame(focusSection);
                return;
            }

            navigating = true;
            label.textContent = link.dataset.swipe || link.textContent.trim();
            wipe.hidden = false;
            const swipe = gsap.timeline()
                .fromTo(wipe, { yPercent: 100 }, { yPercent: 0, duration: .47, ease: "power3.inOut" })
                .fromTo(label, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .27 }, "-=.14");

            if (section) {
                swipe.call(goToSection, [], .47);
                revealPage(swipe, focusSection, "+=.08");
            } else {
                swipe.call(() => {
                    try {
                        sessionStorage.setItem("portfolio-swipe", JSON.stringify({
                            destination: destination.href,
                            label: label.textContent,
                            expires: Date.now() + 8000
                        }));
                    } catch {
                        // Navigation remains available without storage.
                    }
                    location.assign(destination.href);
                }, [], "+=.08");
            }
        });
    });
}

function setupResumeDialog() {
    const dialog = document.querySelector(".resume-dialog");
    const menu = document.querySelector("#site-menu");
    const menuToggle = document.querySelector(".menu-toggle");
    let returnFocus;
    let closing = false;

    document.querySelectorAll("[data-resume]").forEach((button) => {
        button.addEventListener("click", () => {
            if (dialog.open) return;
            returnFocus = menu.open ? menuToggle : button;
            if (menu.open) menu.close();
            dialog.showModal();
            if (gsap && !motion.matches) {
                gsap.fromTo(dialog, { opacity: 0, y: 22, scale: .96 }, {
                    opacity: 1, y: 0, scale: 1, duration: .4, ease: "power3.out", overwrite: true
                });
            }
        });
    });

    function dismiss(event) {
        event.preventDefault();
        if (closing) return;
        if (!gsap || motion.matches) {
            dialog.close();
            return;
        }
        closing = true;
        gsap.to(dialog, { opacity: 0, y: 14, scale: .97, duration: .24, ease: "power2.in", overwrite: true,
            onComplete: () => dialog.close()
        });
    }

    dialog.querySelector("form").addEventListener("submit", dismiss);
    dialog.addEventListener("cancel", dismiss);
    dialog.addEventListener("close", () => {
        closing = false;
        gsap?.set(dialog, { clearProps: "opacity,transform" });
        returnFocus?.focus({ preventScroll: true });
    });
}

function setupContactForm() {
    const form = document.querySelector(".contact-form");
    const emailLink = document.querySelector("#contact-email");
    const submit = form.querySelector("button[type='submit']");

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const fields = new FormData(form);
        const name = fields.get("name").trim();
        const replyTo = fields.get("email").trim();
        const message = fields.get("message").trim();
        const subject = encodeURIComponent(`Portfolio message from ${name}`);
        const body = encodeURIComponent(`Name: ${name}\r\nEmail: ${replyTo}\r\n\r\n${message}`);
        window.location.href = `${emailLink.href}?subject=${subject}&body=${body}`;
    });

    submit.hidden = false;
}

function setupFooterClock() {
    const clock = document.querySelector("[data-ist-clock]");
    if (!clock) return;

    const timeZone = "Asia/Kolkata";
    const time = new Intl.DateTimeFormat("en-IN", { timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
    const date = new Intl.DateTimeFormat("en-IN", { timeZone, day: "numeric", month: "short", year: "numeric" });

    function render() {
        const now = new Date();
        clock.dateTime = now.toISOString();
        clock.textContent = `${time.format(now)} IST · ${date.format(now)}`;
        clock.hidden = false;
    }

    render();
    window.setInterval(render, 1000);
}

setupMenu();
setupResumeDialog();
setupButtonSwipes();
setupSectionNavigation();
setupScrollReveals();
setupCursorHighlight();
setupFooterClock();
if (document.querySelector(".contact-form")) setupContactForm();

if (hero) {
    setupMagneticHover();
    const heroField = createHeroField();
    const startScrollMotion = setupPageScroll(() => {
        if (motion.matches) heroField.refresh();
    });
    playGreetings(() => {
        heroField.reveal();
        startScrollMotion();
    });
}
