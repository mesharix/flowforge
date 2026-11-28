// 4-step product tour for new users. Fires once after onboarding,
// driven by a localStorage flag. Can be re-invoked any time via FF.tour.start().

(function () {
  const KEY = "flowforge-tour-done";

  const STEPS = (lang) => (lang === "ar" ? [
    {
      target: ".sidebar .side-block:nth-of-type(2)",
      title: "هذه قائمة التنقّل",
      body: "الاستوديو لإنشاء الأتمتات، النشاط لمراقبتها، القوالب لتبدأ بسرعة.",
      placement: "right",
    },
    {
      target: "#composer",
      title: "هنا تصف ما تريد",
      body: "اكتب بلغتك الطبيعية: «أرسل لي ملخص بريدي كل صباح على تيليجرام». وكيلنا يبني الباقي.",
      placement: "top",
    },
    {
      target: "#myFlows, .side-block:nth-of-type(3)",
      title: "أتمتاتك تظهر هنا",
      body: "اضغط على أي أتمتة لرؤية خطواتها، تفعيلها، أو إعادة تسميتها — بدون مغادرة التطبيق.",
      placement: "right",
    },
    {
      target: "#cmdkHint",
      title: "اضغط ⌘K للبحث السريع",
      body: "ابحث عن أتمتاتك، القوالب، الإعدادات — أي شيء — في ثانية واحدة.",
      placement: "bottom",
    },
  ] : [
    {
      target: ".sidebar .side-block:nth-of-type(2)",
      title: "Your navigation",
      body: "Studio to build, Activity to monitor, Templates to start fast.",
      placement: "right",
    },
    {
      target: "#composer",
      title: "Describe what you want, right here",
      body: "Type in plain language: \"Email me a digest every morning on Telegram.\" Our agent builds the rest.",
      placement: "top",
    },
    {
      target: "#myFlows, .side-block:nth-of-type(3)",
      title: "Your automations live here",
      body: "Click any automation to see its steps, turn it on, or rename — without leaving the app.",
      placement: "right",
    },
    {
      target: "#cmdkHint",
      title: "Press ⌘K for instant search",
      body: "Find automations, templates, settings — anything — in one second.",
      placement: "bottom",
    },
  ]);

  function box(sel) {
    const el = document.querySelector(sel.split(",")[0]);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { el, top: r.top, left: r.left, width: r.width, height: r.height };
  }

  function start(force) {
    if (!force && localStorage.getItem(KEY) === "done") return;
    const steps = STEPS(window.FF?.lang || "en");
    let i = 0;

    const back = document.createElement("div");
    back.className = "ff-tour-back";
    back.innerHTML = `
      <div class="ff-tour-highlight" id="ffTourHl"></div>
      <div class="ff-tour-card" id="ffTourCard">
        <div class="ff-tour-step" id="ffTourStep"></div>
        <h3 class="ff-tour-title" id="ffTourTitle"></h3>
        <p class="ff-tour-body" id="ffTourBody"></p>
        <div class="ff-tour-actions">
          <button class="ff-tour-skip" id="ffTourSkip"></button>
          <div class="ff-tour-dots" id="ffTourDots"></div>
          <button class="ff-tour-next" id="ffTourNext"></button>
        </div>
      </div>`;
    document.body.appendChild(back);

    const T = (window.FF?.lang === "ar")
      ? { skip: "تخطّي الجولة", next: "التالي", done: "ابدأ" }
      : { skip: "Skip tour", next: "Next", done: "Done" };

    function paint() {
      const s = steps[i];
      const b = box(s.target);
      const hl = document.getElementById("ffTourHl");
      const card = document.getElementById("ffTourCard");
      const dots = document.getElementById("ffTourDots");

      if (b) {
        const PAD = 8;
        hl.style.top = (b.top - PAD) + "px";
        hl.style.left = (b.left - PAD) + "px";
        hl.style.width = (b.width + PAD * 2) + "px";
        hl.style.height = (b.height + PAD * 2) + "px";
        hl.hidden = false;

        // Position card near target. Default below or to the right.
        const place = s.placement || "bottom";
        const CARD_W = 320, CARD_H = 200, OFF = 14;
        let top, left;
        if (place === "right") {
          top = Math.max(16, b.top);
          left = Math.min(window.innerWidth - CARD_W - 16, b.left + b.width + OFF);
        } else if (place === "top") {
          top = Math.max(16, b.top - CARD_H - OFF);
          left = Math.max(16, Math.min(window.innerWidth - CARD_W - 16, b.left));
        } else {
          top = Math.min(window.innerHeight - CARD_H - 16, b.top + b.height + OFF);
          left = Math.max(16, Math.min(window.innerWidth - CARD_W - 16, b.left));
        }
        card.style.top = top + "px";
        card.style.left = left + "px";
        b.el.scrollIntoView({ block: "center", behavior: "smooth" });
      } else {
        // Fallback: center the card if target isn't on this page.
        hl.hidden = true;
        card.style.top = "calc(50vh - 100px)";
        card.style.left = "calc(50vw - 160px)";
      }

      document.getElementById("ffTourStep").textContent = `${i + 1} / ${steps.length}`;
      document.getElementById("ffTourTitle").textContent = s.title;
      document.getElementById("ffTourBody").textContent = s.body;
      document.getElementById("ffTourSkip").textContent = T.skip;
      document.getElementById("ffTourNext").textContent = (i === steps.length - 1) ? T.done : T.next;
      dots.innerHTML = steps.map((_, j) => `<span class="ff-tour-dot ${j === i ? "active" : ""}"></span>`).join("");
    }

    function close(complete) {
      back.remove();
      window.removeEventListener("resize", paint);
      window.removeEventListener("scroll", paint, true);
      if (complete !== false) localStorage.setItem(KEY, "done");
    }

    document.getElementById("ffTourSkip").addEventListener("click", () => close(true));
    document.getElementById("ffTourNext").addEventListener("click", () => {
      if (i === steps.length - 1) { close(true); return; }
      i++; paint();
    });

    window.addEventListener("resize", paint);
    window.addEventListener("scroll", paint, true);
    paint();
  }

  function reset() { localStorage.removeItem(KEY); }

  if (!window.FF) window.FF = {};
  window.FF.tour = { start, reset };
})();
