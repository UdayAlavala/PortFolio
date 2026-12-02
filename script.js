
const greetings = gsap.utils.toArray(".greeting");

const tl = gsap.timeline({
    onComplete: () => {
        document.querySelector("#intro").style.display = "none";
        document.body.style.overflow = "auto";
    }
});

// Initial state
gsap.set(greetings, {
    autoAlpha: 0,
    y: 40
});

gsap.set(".dot", {
    scale: 0,
    transformOrigin: "center"
});

// FIRST GREETING — smooth entrance
tl.to(greetings[0], {
    autoAlpha: 1,
    y: 0,
    duration: 0.6,
    ease: "power3.out"
});

tl.to(greetings[0].querySelector(".dot"), {
    scale: 1,
    duration: 0.1,
    ease: "back.out(2)"
}, "<0.1");

// First greeting hold
tl.to({}, {
    duration: 0.4
});

// REMAINING GREETINGS — fast switching
for (let i = 0; i < greetings.length - 1; i++) {

    const currentGreeting = greetings[i];
    const nextGreeting = greetings[i + 1];

    const nextDot = nextGreeting.querySelector(".dot");

    // Hide current greeting
    tl.to(currentGreeting, {
        autoAlpha: 0,
        duration: 0.1
    });

    // Show next greeting
    tl.to(nextGreeting, {
        autoAlpha: 1,
        duration: 0.1
    }, "<");

    // Animate next dot
    tl.fromTo(nextDot, {
        scale: 0
    }, {
        scale: 1,
        duration: 0.1,
        ease: "back.out(1.7)"
    }, "<");

    // Short hold
    tl.to({}, {
        duration: 0.15
    });
}

// Final greeting hold
tl.to({}, {
    duration: 0.5
});

// INTRO EXIT
tl.to("#intro", {
    yPercent: -100,
    duration: 0.6,
    ease: "power4.inOut"
});

// HOMEPAGE REVEAL
tl.from("#main h1", {
    y: 60,
    opacity: 0,
    duration: 0.6,
    ease: "power3.out"
}, "<0.3");
