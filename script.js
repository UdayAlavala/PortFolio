
const greetings = gsap.utils.toArray(".greeting");

const tl = gsap.timeline({
    onComplete: () => {
        document.querySelector("#intro").style.display = "none";
        document.body.style.overflow = "auto";
    }
});

// INITIAL STATE
gsap.set(greetings, {
    autoAlpha: 0,
    y: 12
});

gsap.set(".dot", {
    scale: 0,
    transformOrigin: "center"
});

// FIRST GREETING — HELLO
tl.to(greetings[0], {
    autoAlpha: 1,
    y: 0,
    duration: 0.65,
    ease: "power2.out"
});

tl.to(greetings[0].querySelector(".dot"), {
    scale: 1,
    duration: 0.25,
    ease: "power2.out"
}, "<0.1");

// HELLO HOLD
tl.to({}, {
    duration: 0.4
});

// REMAINING GREETINGS — QUICK TRANSITIONS
for (let i = 0; i < greetings.length - 1; i++) {

    const current = greetings[i];
    const next = greetings[i + 1];

    const nextDot = next.querySelector(".dot");

    // CURRENT GREETING FADES AND MOVES SLIGHTLY UP
    // CURRENT GREETING EXITS
    tl.to(current, {
        autoAlpha: 0,
        y: -12,
        duration: 0.12,
        ease: "power1.in"
    });

    // NEXT GREETING ENTERS
    tl.fromTo(next, {
        autoAlpha: 0,
        y: 12
    }, {
        autoAlpha: 1,
        y: 0,
        duration: 0.15,
        ease: "power2.out"
    }, "<0.03");

    // DOT APPEARS
    tl.to(nextDot, {
        scale: 1,
        duration: 0.12,
        ease: "power2.out"
    }, "<0.04");

    // SHORT HOLD
    tl.to({}, {
        duration: 0.05
    });
}

// FINAL GREETING HOLD
tl.to({}, {
    duration: 0.55
});

// INTRO EXITS UPWARDS
tl.to("#intro", {
    yPercent: -100,
    duration: 0.75,
    ease: "power3.inOut"
});

// HOMEPAGE REVEAL
tl.from("#main h1", {
    y: 40,
    autoAlpha: 0,
    duration: 0.65,
    ease: "power2.out"
}, "<0.25");
