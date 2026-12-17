/* =========================================================
   BIBEK CHAUDHARY — PORTFOLIO INTERACTIONS
   Centralised, dependency-free page behaviour.
   ========================================================= */

(() => {
    "use strict";

    const initialise = () => {
        const body = document.body;
        const header = document.querySelector("header");
        const themeButton = document.getElementById("theme-btn");
        const mobileToggle = document.getElementById("mobile-toggle");
        const mobileMenu = document.getElementById("mobile-menu");
        const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        const prefersReducedMotion = reducedMotionQuery.matches;

        /* Theme management */
        const applyTheme = theme => {
            const isLight = theme === "light";
            body.classList.toggle("light", isLight);
            const themeMeta = document.querySelector('meta[name="theme-color"]');
            if (themeMeta) themeMeta.setAttribute("content", isLight ? "#f4f6f8" : "#0a0a0d");

            if (themeButton) {
                themeButton.textContent = isLight ? "🌙 dark" : "☀️ light";
                themeButton.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
                themeButton.setAttribute("aria-pressed", String(!isLight));
            }

            try {
                localStorage.setItem("theme", theme);
            } catch (error) {
                // The selected theme still applies when storage is unavailable.
            }
        };

        let savedTheme = "dark";
        try {
            // New visitors start in dark mode; returning visitors keep their saved choice.
            savedTheme = localStorage.getItem("theme") || "dark";
        } catch (error) {
            // Use the dark-theme default when storage is unavailable.
        }
        applyTheme(savedTheme === "dark" ? "dark" : "light");

        window.toggleTheme = () => {
            applyTheme(body.classList.contains("light") ? "dark" : "light");
        };
        themeButton?.addEventListener("click", window.toggleTheme);

        /* Mobile navigation */
        const setMobileMenuOpen = open => {
            if (!mobileMenu || !mobileToggle) return;
            mobileMenu.classList.toggle("open", open);
            mobileToggle.setAttribute("aria-expanded", String(open));
            mobileToggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
            if (open && header) header.classList.remove("nav-hidden");
        };

        if (mobileToggle && mobileMenu) {
            mobileToggle.setAttribute("aria-controls", "mobile-menu");
            setMobileMenuOpen(false);

            mobileToggle.addEventListener("click", () => {
                setMobileMenuOpen(!mobileMenu.classList.contains("open"));
            });
            mobileMenu.addEventListener("click", event => {
                if (event.target.closest("a")) setMobileMenuOpen(false);
            });
            document.addEventListener("click", event => {
                if (
                    mobileMenu.classList.contains("open") &&
                    !mobileMenu.contains(event.target) &&
                    !mobileToggle.contains(event.target)
                ) setMobileMenuOpen(false);
            });
            document.addEventListener("keydown", event => {
                if (event.key === "Escape" && mobileMenu.classList.contains("open")) {
                    setMobileMenuOpen(false);
                    mobileToggle.focus();
                }
            });
        }

        /* Same-page navigation and smooth scrolling */
        document.querySelectorAll('nav a[href^="#"], #mobile-menu a[href^="#"]').forEach(anchor => {
            anchor.addEventListener("click", event => {
                if (
                    event.defaultPrevented || event.button !== 0 ||
                    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
                ) return;

                const targetId = anchor.getAttribute("href").slice(1);
                const target = document.getElementById(targetId);
                if (!target) return;

                event.preventDefault();
                target.scrollIntoView({
                    behavior: prefersReducedMotion ? "auto" : "smooth",
                    block: "start"
                });
                setMobileMenuOpen(false);
                if (window.history?.replaceState) {
                    window.history.replaceState(null, "", "#" + targetId);
                }
            });
        });

        /* Scroll-aware header: hide down, reveal up, always show near top. */
        if (header) {
            let lastY = window.scrollY;
            let scrollFramePending = false;
            const threshold = 8;

            const updateHeader = () => {
                const currentY = window.scrollY;
                const delta = currentY - lastY;
                const menuIsOpen = mobileMenu?.classList.contains("open");

                if (currentY <= 24 || menuIsOpen) header.classList.remove("nav-hidden");
                else if (delta > threshold) header.classList.add("nav-hidden");
                else if (delta < -threshold) header.classList.remove("nav-hidden");

                lastY = currentY;
                scrollFramePending = false;
            };

            window.addEventListener("scroll", () => {
                if (scrollFramePending) return;
                scrollFramePending = true;
                window.requestAnimationFrame(updateHeader);
            }, { passive: true });
        }

        /* Scroll reveal */
        const revealElements = document.querySelectorAll(".reveal, .reveal-left, .reveal-right, .reveal-scale");
        if (prefersReducedMotion || !("IntersectionObserver" in window)) {
            revealElements.forEach(element => element.classList.add("visible"));
        } else {
            const revealObserver = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add("visible");
                    revealObserver.unobserve(entry.target);
                });
            }, { threshold: 0.10, rootMargin: "0px 0px -35px 0px" });
            revealElements.forEach(element => revealObserver.observe(element));
        }

        /* Animate only the two numeric statistics already shown in the markup. */
        const animateCounter = (element, target, suffix = "") => {
            if (prefersReducedMotion) {
                element.textContent = target.toLocaleString() + suffix;
                return;
            }
            const duration = 1600;
            const startTime = performance.now();
            const update = now => {
                const progress = Math.min((now - startTime) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 4);
                element.textContent = Math.floor(eased * target).toLocaleString() + suffix;
                if (progress < 1) requestAnimationFrame(update);
                else element.textContent = target.toLocaleString() + suffix;
            };
            requestAnimationFrame(update);
        };

        const statsContainer = document.querySelector(".hero-stats");
        if (statsContainer) {
            const stats = statsContainer.querySelectorAll(".stat-val");
            const startStats = () => {
                if (stats[0]) animateCounter(stats[0], 5, "+");
                if (stats[1]) animateCounter(stats[1], 2000, "+");
                // Preserve the existing "L1 / L2" and "Multi-site" labels.
            };
            if ("IntersectionObserver" in window && !prefersReducedMotion) {
                const statsObserver = new IntersectionObserver(entries => {
                    entries.forEach(entry => {
                        if (!entry.isIntersecting) return;
                        startStats();
                        statsObserver.disconnect();
                    });
                }, { threshold: 0.2 });
                statsObserver.observe(statsContainer);
            } else startStats();
        }

        /* Centralised fallback for unavailable local and remote images. */
        const hideUnavailableImage = image => {
            if (!(image instanceof HTMLImageElement)) return;
            image.hidden = true;
            image.closest(".client-logo-item")?.classList.add("logo-fallback");
        };
        document.addEventListener("error", event => {
            hideUnavailableImage(event.target);
        }, true);
        // Also catch resources that failed before this end-of-page script ran.
        document.querySelectorAll("img").forEach(image => {
            if (image.complete && image.naturalWidth === 0) hideUnavailableImage(image);
        });

        /* Dynamic footer year */
        const yearElement = document.getElementById("year");
        if (yearElement) yearElement.textContent = new Date().getFullYear();

        /* Decorative hero canvas: preserve the existing teal network effect. */
        const canvas = document.getElementById("hero-canvas");
        const hero = document.getElementById("hero");
        if (!canvas || !hero || prefersReducedMotion || !window.matchMedia("(min-width: 681px)").matches) return;

        const context = canvas.getContext("2d");
        if (!context) return;

        const symbols = ["{ }", "/>", "01", "[]", "#!", "IP", "OS", "TCP", "API", "DNS", "SSD", "RAM", "LAN", "404", "SSH", "VPN"];
        const teal = "rgba(13,148,136,";
        const brightTeal = "rgba(45,212,191,";
        let width = 0;
        let height = 0;
        let nodes = [];
        let animationId = 0;
        let lastFrame = 0;
        let resizeFrame = 0;
        const frameInterval = 1000 / 30;

        const initialiseNodes = () => {
            const count = Math.floor((width * height) / 14000);
            nodes = Array.from({ length: count }, () => ({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.35,
                vy: (Math.random() - 0.5) * 0.35,
                radius: Math.random() * 2 + 1,
                label: Math.random() > 0.65 ? symbols[Math.floor(Math.random() * symbols.length)] : null,
                pulse: Math.random() * Math.PI * 2,
                pulseSpeed: 0.01 + Math.random() * 0.015,
                alpha: 0.3 + Math.random() * 0.5
            }));
        };

        const resizeCanvas = () => {
            const rect = canvas.getBoundingClientRect();
            width = rect.width;
            height = rect.height;
            if (!width || !height) return;
            const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
            canvas.width = Math.round(width * pixelRatio);
            canvas.height = Math.round(height * pixelRatio);
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            initialiseNodes();
        };

        const draw = now => {
            if (document.hidden) {
                animationId = 0;
                return;
            }
            if (now - lastFrame < frameInterval) {
                animationId = requestAnimationFrame(draw);
                return;
            }
            lastFrame = now;
            context.clearRect(0, 0, width, height);

            for (let i = 0; i < nodes.length; i++) {
                for (let j = i + 1; j < nodes.length; j++) {
                    const dx = nodes[i].x - nodes[j].x;
                    const dy = nodes[i].y - nodes[j].y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    if (distance < 160) {
                        const alpha = (1 - distance / 160) * 0.18;
                        context.beginPath();
                        context.strokeStyle = teal + alpha + ")";
                        context.lineWidth = 0.8;
                        context.moveTo(nodes[i].x, nodes[i].y);
                        context.lineTo(nodes[j].x, nodes[j].y);
                        context.stroke();
                    }
                }
            }

            nodes.forEach(node => {
                node.pulse += node.pulseSpeed;
                const pulsedRadius = node.radius + Math.sin(node.pulse) * 0.6;
                const alpha = node.alpha * (0.7 + Math.sin(node.pulse) * 0.3);
                const gradient = context.createRadialGradient(node.x, node.y, 0, node.x, node.y, pulsedRadius * 5);
                gradient.addColorStop(0, teal + alpha * 0.6 + ")");
                gradient.addColorStop(1, teal + "0)");

                context.beginPath();
                context.arc(node.x, node.y, pulsedRadius * 5, 0, Math.PI * 2);
                context.fillStyle = gradient;
                context.fill();

                context.beginPath();
                context.arc(node.x, node.y, pulsedRadius, 0, Math.PI * 2);
                context.fillStyle = brightTeal + alpha + ")";
                context.fill();

                if (node.label) {
                    context.font = "9px JetBrains Mono, monospace";
                    context.fillStyle = teal + alpha * 0.7 + ")";
                    context.fillText(node.label, node.x + pulsedRadius + 3, node.y + 3);
                }

                node.x += node.vx;
                node.y += node.vy;
                if (node.x < 0 || node.x > width) node.vx *= -1;
                if (node.y < 0 || node.y > height) node.vy *= -1;
            });
            animationId = requestAnimationFrame(draw);
        };

        const startAnimation = () => {
            if (!animationId && !document.hidden) {
                lastFrame = 0;
                animationId = requestAnimationFrame(draw);
            }
        };
        const stopAnimation = () => {
            if (animationId) cancelAnimationFrame(animationId);
            animationId = 0;
        };

        resizeCanvas();
        startAnimation();

        window.addEventListener("resize", () => {
            if (resizeFrame) cancelAnimationFrame(resizeFrame);
            resizeFrame = requestAnimationFrame(() => {
                resizeFrame = 0;
                resizeCanvas();
            });
        }, { passive: true });

        document.addEventListener("visibilitychange", () => {
            if (document.hidden) stopAnimation();
            else startAnimation();
        });

        hero.addEventListener("pointermove", event => {
            const rect = canvas.getBoundingClientRect();
            const mouseX = event.clientX - rect.left;
            const mouseY = event.clientY - rect.top;
            nodes.forEach(node => {
                const dx = mouseX - node.x;
                const dy = mouseY - node.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance < 120) {
                    node.vx += dx * 0.0003;
                    node.vy += dy * 0.0003;
                    const speed = Math.sqrt(node.vx * node.vx + node.vy * node.vy);
                    if (speed > 1.5) {
                        node.vx = (node.vx / speed) * 1.5;
                        node.vy = (node.vy / speed) * 1.5;
                    }
                }
            });
        }, { passive: true });
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialise, { once: true });
    } else {
        initialise();
    }
})();
