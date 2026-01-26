window.addEventListener("DOMContentLoaded", () => {
  // ===== 必須要素（ホーム）=====
  const viewport = document.getElementById("viewport");
  const stage = document.getElementById("stage");
  const stickers = Array.from(document.querySelectorAll(".sticker"));
  const scroller = document.getElementById("scroller");

  // ✅ TDZ回避のため先に宣言
  let updateBg = null;

  // ===== ABOUT：トグルが開いた時だけ中スクロールを許可 =====
  const about = document.getElementById("about");
  if (about) {
    const toggles = Array.from(about.querySelectorAll(".about-toggle"));

    const updateAboutScroll = () => {
      const anyOpen = toggles.some((d) => d.open);
      about.classList.toggle("is-scrollable", anyOpen);
    };

    toggles.forEach((d) => d.addEventListener("toggle", updateAboutScroll));
    updateAboutScroll();
  }

  if (!viewport || !stage) {
    console.warn("viewport or stage not found. Check index.html ids.");
    return;
  }

  // ===== 編集モード =====
  const params = new URLSearchParams(location.search);
  const editMode = params.get("edit") === "1";
  if (editMode) viewport.classList.add("edit");

  const num = (v) => Number(v || 0);

  function applyStickerStyles() {
    stickers.forEach((a) => {
      a.style.left = a.dataset.x + "px";
      a.style.top = a.dataset.y + "px";
      a.style.width = a.dataset.w + "px";
      a.style.height = a.dataset.h + "px";
    });
  }

  // ===== web.png の元サイズを取得 =====
  const img = new Image();

  function layout() {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (!iw || !ih) return;

    stage.style.width = iw + "px";
    stage.style.height = ih + "px";

    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;

    const fit = stage.dataset.fit || "cover";
    const sx = vw / iw;
    const sy = vh / ih;
    const scale = fit === "contain" ? Math.min(sx, sy) : Math.max(sx, sy);

    window.__stageScale = scale;

    const offsetX = (vw - iw * scale) / 2;
    const offsetY = (vh - ih * scale) / 2;

    stage.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;

    applyStickerStyles();
  }

  img.addEventListener("load", () => {
    layout();
    requestAnimationFrame(layout);
  });
  img.src = "public/assets/web.png";

  if (img.complete) {
    layout();
    requestAnimationFrame(layout);
  }

  window.addEventListener("resize", () => {
    layout();
    if (typeof updateBg === "function") updateBg();
  });

  // ===== spotlight（通常モードのみ）=====
  if (!editMode) {
    stickers.forEach((a) => {
      a.addEventListener("mouseenter", () => {
        viewport.classList.add("spotlight");
        a.classList.add("active");
      });
      a.addEventListener("mouseleave", () => {
        viewport.classList.remove("spotlight");
        a.classList.remove("active");
      });
    });
  }

  // ===== ステッカークリックでスクロール（Home→About/Hobby）=====
  const aboutSection = document.getElementById("about");
  const hobbySection = document.getElementById("hobby");

  const aboutSticker =
    document.querySelector('.sticker[href="/about"]') ||
    document.querySelector('.sticker[href="#about"]');

  const hobbySticker =
    document.querySelector('.sticker[href="/hobby"]') ||
    document.querySelector('.sticker[href="#hobby"]');

  const ABOUT_EXTRA_DOWN = 40;

  if (aboutSticker && scroller && aboutSection) {
    aboutSticker.addEventListener("click", (e) => {
      if (editMode) return;
      e.preventDefault();

      viewport.classList.remove("spotlight");
      aboutSticker.classList.remove("active");

      scroller.scrollTo({
        top: aboutSection.offsetTop + ABOUT_EXTRA_DOWN,
        behavior: "smooth",
      });
    });
  }

  if (hobbySticker && scroller && hobbySection) {
    hobbySticker.addEventListener("click", (e) => {
      if (editMode) return;
      e.preventDefault();

      viewport.classList.remove("spotlight");
      hobbySticker.classList.remove("active");

      scroller.scrollTo({
        top: hobbySection.offsetTop,
        behavior: "smooth",
      });
    });
  }

  // ===== 調整モード：ドラッグ＆リサイズ =====
  if (editMode) {
    stickers.forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));

    let target = null;
    let startX = 0, startY = 0;
    let baseX = 0, baseY = 0, baseW = 0, baseH = 0;
    let resizing = false;

    function printAll() {
      console.log("=== UPDATED POSITIONS ===");
      stickers.forEach((a) => {
        const name =
          a.getAttribute("href")?.replace("/", "") ||
          a.querySelector("img")?.alt ||
          "sticker";
        console.log(
          `${name}: x:${num(a.dataset.x).toFixed(3)} y:${num(a.dataset.y).toFixed(3)} w:${num(a.dataset.w).toFixed(3)} h:${num(a.dataset.h).toFixed(3)}`
        );
      });
      console.log("Copy these into your index.html data-x/y/w/h.");
    }

    stickers.forEach((a) => {
      a.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        target = a;
        target.setPointerCapture(e.pointerId);

        resizing = e.shiftKey;
        startX = e.clientX;
        startY = e.clientY;

        baseX = num(target.dataset.x);
        baseY = num(target.dataset.y);
        baseW = num(target.dataset.w);
        baseH = num(target.dataset.h);
      });

      a.addEventListener("pointermove", (e) => {
        if (!target) return;

        const m = stage.style.transform.match(/scale\(([^)]+)\)/);
        const scale = m ? Number(m[1]) : 1;

        const dx = (e.clientX - startX) / scale;
        const dy = (e.clientY - startY) / scale;

        if (resizing) {
          target.dataset.w = String(Math.max(10, baseW + dx));
          target.dataset.h = String(Math.max(10, baseH + dy));
        } else {
          target.dataset.x = String(baseX + dx);
          target.dataset.y = String(baseY + dy);
        }

        target.style.left = target.dataset.x + "px";
        target.style.top = target.dataset.y + "px";
        target.style.width = target.dataset.w + "px";
        target.style.height = target.dataset.h + "px";
      });

      a.addEventListener("pointerup", (e) => {
        if (!target) return;
        target.releasePointerCapture(e.pointerId);
        target = null;
        resizing = false;
        printAll();
      });
    });

    console.log("EDIT MODE: drag to move, Shift+drag to resize.");
  }

  // ===== Exportボタン（edit=1 のときだけ表示）=====
  const exportBtn = document.getElementById("exportBtn");
  if (editMode && exportBtn) exportBtn.style.display = "block";

  function exportLayout() {
    const scale = window.__stageScale || 1;
    const data = stickers.map((el) => ({
      href: el.getAttribute("href"),
      x: +(num(el.style.left) / scale).toFixed(4),
      y: +(num(el.style.top) / scale).toFixed(4),
      w: +(num(el.style.width) / scale).toFixed(4),
      h: +(num(el.style.height) / scale).toFixed(4),
    }));

    const text = JSON.stringify(data, null, 2);
    navigator.clipboard.writeText(text).then(() => {
      alert("Copied! クリップボードに座標をコピーしました。index.htmlに貼って確定してください。");
      console.log(text);
    });
  }

  if (exportBtn) exportBtn.addEventListener("click", exportLayout);

  document.addEventListener("keydown", (e) => {
    if (!editMode) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      exportLayout();
    }
  });

  // ===== 背景グラデ（スクロールで補間）=====
  const bgGradient = document.getElementById("bgGradient");

  if (scroller && bgGradient) {
    const screens = Array.from(document.querySelectorAll(".screen"));

    const hexToRgb = (hex) => {
      const h = (hex || "").replace("#", "").trim();
      if (h.length === 3) {
        return {
          r: parseInt(h[0] + h[0], 16),
          g: parseInt(h[1] + h[1], 16),
          b: parseInt(h[2] + h[2], 16),
        };
      }
      if (h.length === 6) {
        return {
          r: parseInt(h.slice(0, 2), 16),
          g: parseInt(h.slice(2, 4), 16),
          b: parseInt(h.slice(4, 6), 16),
        };
      }
      return { r: 0x89, g: 0x7d, b: 0xb2 };
    };

    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const lerp = (a, b, t) => Math.round(a + (b - a) * t);
    const mix = (c1, c2, t) => ({
      r: lerp(c1.r, c2.r, t),
      g: lerp(c1.g, c2.g, t),
      b: lerp(c1.b, c2.b, t),
    });
    const rgb = (c) => `rgb(${c.r}, ${c.g}, ${c.b})`;
    const easeInOut = (x) =>
      x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;

    function getGrad(screen) {
      const startHex = screen?.dataset?.gradStart || "#897DB2";
      const endHex = screen?.dataset?.gradEnd || "#93C4DE";
      return { top: hexToRgb(startHex), bottom: hexToRgb(endHex) };
    }

    updateBg = function () {
      const top = scroller.scrollTop;
      const sorted = screens.slice().sort((a, b) => a.offsetTop - b.offsetTop);

      let i = 0;
      for (let k = 0; k < sorted.length; k++) {
        if (top >= sorted[k].offsetTop) i = k;
      }

      const curr = sorted[i];
      const next = sorted[Math.min(i + 1, sorted.length - 1)];

      const a = getGrad(curr);
      const b = getGrad(next);

      const denom = (next.offsetTop - curr.offsetTop) || window.innerHeight;
      const raw = (top - curr.offsetTop) / denom;
      const t = easeInOut(clamp01(raw));

      const topColor = mix(a.top, b.top, t);
      const bottomColor = mix(a.bottom, b.bottom, t);

      bgGradient.style.background =
        `linear-gradient(180deg, ${rgb(topColor)} 0%, ${rgb(bottomColor)} 100%)`;
    };

    scroller.addEventListener("scroll", () => requestAnimationFrame(updateBg), { passive: true });
    window.addEventListener("resize", updateBg);
    updateBg();
  }

  // ===== HOBBY: 3枚フィルム（hover遅延 + シャッ→フラッシュ→遷移）=====
(() => {
  const film = document.getElementById("hobbyFilm");
  if (!film) return;

  const items = Array.from(film.querySelectorAll(".film-item"));
  if (items.length < 3) return;

  // 初期中央
  const defaultId = "video";
  let centerIndex = items.findIndex((b) => b.dataset.id === defaultId);
  if (centerIndex < 0) centerIndex = 1;
  const defaultIndex = centerIndex;

  // hover感度（大きいほど鈍くなる）
  const HOVER_DELAY = 240;
  let hoverTimer = null;

  // 遷移のアニメ時間（ms）
  const TRANSITION_MS = 420;

  // ===== CONTACT: フォーム送信 =====
  const contactForm = document.getElementById("contactForm");
  const contactStatus = document.getElementById("contactStatus");

  if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const btn = contactForm.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      if (contactStatus) contactStatus.textContent = "送信中...";

      const fd = new FormData(contactForm);
      const payload = {
        name: String(fd.get("name") || "").trim(),
        email: String(fd.get("email") || "").trim(),
        message: String(fd.get("message") || "").trim(),
      };

      try {
        const r = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await r.json().catch(() => ({}));
        if (!r.ok || !data.ok) {
          throw new Error(data.error || "送信に失敗しました。");
        }

        contactForm.reset();
        if (contactStatus) contactStatus.textContent = "送信しました！ありがとうございます。";
      } catch (err) {
        if (contactStatus) contactStatus.textContent = `送信できませんでした：${err.message}`;
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }


  // ===== 位置クラスを付け直す（pos-left / center / right）=====
  function applyPositions(center) {
    const n = items.length;
    items.forEach((btn) => btn.classList.remove("pos-left", "pos-center", "pos-right"));

    const left = (center - 1 + n) % n;
    const right = (center + 1) % n;

    items[left].classList.add("pos-left");
    items[center].classList.add("pos-center");
    items[right].classList.add("pos-right");
  }

  function setCenterByButton(btn) {
    const idx = items.indexOf(btn);
    if (idx === -1) return;
    centerIndex = idx;
    applyPositions(centerIndex);
  }

  // ===== 提案2：シャッ→フラッシュ→遷移 =====
  function ensureFlashEl() {
    let el = document.querySelector(".page-flash");
    if (!el) {
      el = document.createElement("div");
      el.className = "page-flash";
      document.body.appendChild(el);
    }
    return el;
  }

  function playShutterTransition(clickedBtn, url) {
    // 動きを減らす設定なら即遷移
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      location.href = url;
      return;
    }

    // 二重クリック防止
    if (document.body.classList.contains("is-transitioning")) return;
    document.body.classList.add("is-transitioning");

    const flash = ensureFlashEl();

    // 1) クリックしたコマを少し“露光”
    clickedBtn.classList.add("is-expose");

    // 2) フィルム全体を“シャッ”演出（横に少し流して戻す）
    film.classList.add("is-shutter");

    // キーフレームをJSで一回だけ流し込む（CSSファイルに増やしたくない場合）
    // すでに入ってたら再追加しない
    if (!document.getElementById("hobbyShutterKeyframes")) {
      const style = document.createElement("style");
      style.id = "hobbyShutterKeyframes";
      style.textContent = `
        @keyframes hobbyShutterMove {
          0%   { transform: translateX(0px); filter: blur(0px); }
          45%  { transform: translateX(-24px); filter: blur(2px); }
          100% { transform: translateX(0px); filter: blur(0px); }
        }
        @keyframes hobbyFlash {
          0%   { opacity: 0; background: rgba(255,255,255,0); }
          40%  { opacity: 1; background: rgba(255,255,255,.85); }
          100% { opacity: 0; background: rgba(255,255,255,0); }
        }
      `;
      document.head.appendChild(style);
    }

    // フィルム“シャッ”開始
    film.style.animation = `hobbyShutterMove ${TRANSITION_MS}ms cubic-bezier(.2,.8,.2,1) both`;

    // 少し遅らせてフラッシュ（映写っぽさ）
    flash.style.animation = `hobbyFlash 160ms ease-out both`;
    setTimeout(() => {
      flash.style.animation = `hobbyFlash 160ms ease-out both`;
    }, 120);

    // 仕上げ：遷移
    setTimeout(() => {
      location.href = url;
    }, TRANSITION_MS);
  }

  // ===== イベント =====
  items.forEach((btn) => {
    btn.addEventListener("mouseenter", () => {
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => setCenterByButton(btn), HOVER_DELAY);
    });
    btn.addEventListener("mouseleave", () => clearTimeout(hoverTimer));

    btn.addEventListener("focus", () => setCenterByButton(btn));

    btn.addEventListener("click", () => {
      const url = btn.dataset.link;
      if (!url || url === "#") return;

      // 中央じゃなければ中央へ寄せるだけ
      const isCenter = btn.classList.contains("pos-center");
      if (!isCenter) {
        setCenterByButton(btn);
        return;
      }

      // 中央なら：シャッ→フラッシュ→遷移
      location.href = url;
    });
  });

  // 離れたらデフォルトに戻す（戻したくないなら削除OK）
  film.addEventListener("mouseleave", () => {
    centerIndex = defaultIndex;
    applyPositions(centerIndex);
  });

  // リサイズで崩れないように再適用
  window.addEventListener("resize", () => applyPositions(centerIndex));

  // 初期配置
  applyPositions(defaultIndex);
})();
  });

  function rescaleHome() {
  const stage = document.querySelector('.stage');
  const viewport = document.querySelector('.viewport');
  if (window.innerWidth <= 768) {
    const stage = document.querySelector('.stage');
    if (stage) stage.style.transform = 'none'; // 変形をリセット
    return; 
  }
  if (!stage || !viewport) return;

  // 1. デザインの基準幅（PC版で制作した時の横幅）
  // 1200pxで作っている場合は1200、1440pxなら1440に変更してください
  const baseWidth = 1200; 
  
  // 2. 現在のブラウザの横幅
  const currentWidth = window.innerWidth;
  
  // 3. 縮小率を計算（画面幅 / 基準幅）
  const scale = currentWidth / baseWidth;

  // 4. stage全体を縮小（左上を起点に）
  stage.style.transformOrigin = '0 0';
  stage.style.transform = `scale(${scale})`;

  // 5. viewport（親要素）の高さを、縮小後のstageの高さに合わせる
  // これをしないと、下に巨大な余白（紫の空間）が残ってしまいます
  // 元の背景画像の高さが800pxだと仮定しています
  const baseHeight = 800; 
  viewport.style.height = (baseHeight * scale) + 'px';
  viewport.style.width = '100vw';
  viewport.style.overflow = 'hidden';
}

// ページ読み込み時とリサイズ時に実行
window.addEventListener('load', rescaleHome);
window.addEventListener('resize', rescaleHome);

document.addEventListener('DOMContentLoaded', () => {
  // .m-sticker クラスを持つリンクをすべて取得
  const links = document.querySelectorAll('.m-sticker');

  links.forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');

      // #から始まるページ内リンクかつ、#だけのリンク（Coming soon用）でない場合
      if (href.startsWith('#') && href !== '#') {
        e.preventDefault(); // パッと切り替わるのを防ぐ
        
        const target = document.querySelector(href);
        if (target) {
          // 指定した要素までスルスルと移動
          target.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        }
      }
    });
  });
});
