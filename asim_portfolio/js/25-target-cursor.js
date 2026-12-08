/* Target cursor: vanilla JS port of React Bits <TargetCursor />.
   Edit the options at the bottom of this file. */
(function () {
  'use strict';

  var CORNER_ANGLES = [0, 90, 180, 270];
  var QUARTER = Math.PI / 2;

  function spring(state, goal, stiffness, damping, dt) {
    // Sub-step so the spring stays stable even when a frame is slow (heavy pages).
    var steps = Math.max(2, Math.ceil(dt * 240)), h = dt / steps;
    for (var i = 0; i < steps; i++) {
      state.v += (stiffness * (goal - state.x) - damping * state.v) * h;
      state.x += state.v * h;
    }
  }

  function TargetCursor(userOptions) {
    var defaults = {
      targetSelector: '.cursor-target',  // interactive things: boxed as a whole
      textSelector: '',                  // text: boxed around the actual text only
      blockSelector: '',                 // cards / animations / images: boxed as a whole
      autoLabels: [],                    // [[selector, 'Label'], ...] used when no data-cursor-label
      cursorColor: '#ffffff',
      cursorColorOnTarget: null,
      spinDuration: 2,
      hoverDuration: 0.2,
      parallaxOn: true,
      hideDefaultCursor: true,
      size: 20,
      cornerSize: 7,
      thickness: 2,
      padding: 4,
      matchRadius: true,
      dotSize: 3,
      dotSizeOnTarget: 3,
      blendMode: 'difference',
      showLabel: true,
      clickEffect: true,
      container: null // an element, or null for the whole page
    };
    var s = {};
    function setOptions(o) {
      var m = {};
      for (var k in defaults) m[k] = (o && k in o) ? o[k] : (k in s ? s[k] : defaults[k]);
      m.hoverDuration = Math.max(0.05, m.hoverDuration);
      m.size = Math.max(4, m.size);
      m.cornerSize = Math.max(2, m.cornerSize);
      m.thickness = Math.max(0.5, m.thickness);
      m.dotSize = Math.max(0, m.dotSize);
      m.dotSizeOnTarget = Math.max(0, m.dotSizeOnTarget);
      s = m;
    }
    setOptions(userOptions);

    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var teardown = null;
    var wakeFn = null;

    function mount() {
      var root = document.createElement('div');
      root.className = 'target-cursor';
      root.setAttribute('aria-hidden', 'true');
      root.style.opacity = '0';
      root.style.mixBlendMode = s.blendMode;
      var corners = CORNER_ANGLES.map(function () {
        var c = document.createElement('span');
        c.className = 'target-cursor__corner';
        root.appendChild(c);
        return c;
      });
      var dot = document.createElement('span');
      dot.className = 'target-cursor__dot';
      root.appendChild(dot);
      var label = document.createElement('span');
      label.className = 'target-cursor__label';
      root.appendChild(label);
      document.body.appendChild(root);

      var style = document.createElement('style');
      document.head.appendChild(style);

      var pointer = { x: 0, y: 0, inside: false, seen: false, pressed: false };
      var centerX = { x: 0, v: 0 }, centerY = { x: 0, v: 0 };
      var halfW = { x: 0, v: 0 }, halfH = { x: 0, v: 0 };
      var radius = { x: 0, v: 0 }, turn = { x: 0, v: 0 };
      var lock = { x: 0, v: 0 }, press = { x: 0, v: 0 }, presence = { x: 0, v: 0 };
      var target = null, targetText = false, targetRadius = 0, quarter = 0, spinSpeed = 0;
      var raf = 0, last = 0, lastLabel = '', lastColor = '', lastScope = null;

      function scopeOf() { return s.container || null; }

      function hideCursor() {
        var scope = scopeOf();
        if (scope !== lastScope) {
          if (lastScope) lastScope.removeAttribute('data-target-cursor-scope');
          if (scope) scope.setAttribute('data-target-cursor-scope', '');
          lastScope = scope;
        }
        var selector = scope ? '[data-target-cursor-scope]' : 'html';
        var rule = s.hideDefaultCursor && pointer.inside
          ? selector + ', ' + selector + ' * { cursor: none !important; }' : '';
        if (style.textContent !== rule) style.textContent = rule;
      }

      function findTarget(x, y, element) {
        var node = element || document.elementFromPoint(x, y);
        if (!node || !node.closest) return null;
        var scope = scopeOf();
        var found = null, isText = false;
        if (s.targetSelector) found = node.closest(s.targetSelector);
        if (!found && s.textSelector) {
          found = node.closest(s.textSelector);
          isText = !!found;
          // Only lock onto text when the pointer is actually near the words (not the empty part of a wide block)
          if (found) {
            var tr = rectOf(found, true), m = 10;
            if (x < tr.left - m || x > tr.right + m || y < tr.top - m || y > tr.bottom + m) { found = null; isText = false; }
          }
        }
        if (!found && s.blockSelector) found = node.closest(s.blockSelector);
        if (!found) return null;
        if (scope && !scope.contains(found)) return null;
        return { el: found, text: isText };
      }

      // Box for a target. Text is measured around the real text, not the full-width block.
      function rectOf(el, isText) {
        var r = null;
        if (isText) {
          var range = document.createRange();
          range.selectNodeContents(el);
          r = range.getBoundingClientRect();
        }
        if (!r || r.width < 2 || r.height < 2) r = el.getBoundingClientRect();
        return r;
      }

      function labelOf(el) {
        var own = el.getAttribute('data-cursor-label');
        if (own) return own;
        for (var i = 0; i < s.autoLabels.length; i++) {
          if (el.matches(s.autoLabels[i][0])) return s.autoLabels[i][1];
        }
        return '';
      }

      function lockOn(next) {
        var el = next ? next.el : null;
        var isText = next ? next.text : false;
        if (el === target && isText === targetText) return;
        target = el;
        targetText = isText;
        if (target) {
          quarter = Math.round(turn.x / QUARTER);
          targetRadius = isText ? 0 : (parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0);
          spinSpeed = 0;
        }
      }

      function frame(now) {
        raf = 0;
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now;

        if (target && !target.isConnected) lockOn(null);
        var rect = target ? rectOf(target, targetText) : null;
        var locked = !!rect && rect.width >= 2 && rect.height >= 2 && pointer.inside;
        var snapW = 4.6 / s.hoverDuration;
        var snapK = snapW * snapW;
        var snapC = 2 * 0.62 * snapW;

        spring(presence, pointer.inside ? 1 : 0, 260, 32, dt);
        spring(lock, locked ? 1 : 0, snapK, 2 * snapW, dt);
        spring(press, pointer.pressed && s.clickEffect ? 1 : 0, 900, 40, dt);

        var goalX = pointer.x, goalY = pointer.y;
        var goalW = s.size / 2, goalH = s.size / 2;
        var goalR = Math.min(2, s.cornerSize / 4);
        if (locked) {
          var cx = rect.left + rect.width / 2;
          var cy = rect.top + rect.height / 2;
          var lean = s.parallaxOn ? 0.08 : 0;  // low = weaker magnetic pull
          goalX = cx + (pointer.x - cx) * lean;
          goalY = cy + (pointer.y - cy) * lean;
          var odd = Math.abs(quarter) % 2 === 1;
          var tw = rect.width / 2 + s.padding;
          var th = rect.height / 2 + s.padding;
          goalW = odd ? th : tw;
          goalH = odd ? tw : th;
          goalR = s.matchRadius ? Math.min(targetRadius + Math.max(0, s.padding), s.cornerSize) : 0;
        }

        if (!pointer.inside && presence.x < 0.01) pointer.seen = false;
        if (!pointer.seen) {
          centerX.x = goalX; centerY.x = goalY;
          halfW.x = goalW; halfH.x = goalH;
          pointer.seen = pointer.inside;
        }

        var follow = locked ? snapK : 2200;
        var followC = locked ? snapC : 2 * Math.sqrt(2200);
        spring(centerX, goalX, follow, followC, dt);
        spring(centerY, goalY, follow, followC, dt);
        spring(halfW, goalW, snapK, snapC, dt);
        spring(halfH, goalH, snapK, snapC, dt);
        spring(radius, goalR, snapK, 2 * snapW, dt);

        if (locked) {
          spring(turn, quarter * QUARTER, snapK, snapC, dt);
        } else {
          var speed = s.spinDuration > 0 && !reduceMotion.matches ? (Math.PI * 2) / s.spinDuration : 0;
          spinSpeed += (speed - spinSpeed) * (1 - Math.exp(-dt * 3));
          turn.v = spinSpeed;
          turn.x += spinSpeed * dt;
        }

        var squeeze = 1 - press.x * 0.14;
        var cos = Math.cos(turn.x), sin = Math.sin(turn.x);
        var w = Math.max(0, halfW.x) * squeeze;
        var h = Math.max(0, halfH.x) * squeeze;
        var local = [[-w, -h], [w, -h], [w, h], [-w, h]];
        var r = Math.max(0, Math.min(radius.x, s.cornerSize));
        var degrees = (turn.x * 180) / Math.PI;
        var left = Infinity, top = Infinity;
        corners.forEach(function (corner, i) {
          var lx = local[i][0], ly = local[i][1];
          var x = centerX.x + lx * cos - ly * sin;
          var y = centerY.x + lx * sin + ly * cos;
          left = Math.min(left, x);
          top = Math.min(top, y);
          corner.style.transform = 'translate3d(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px, 0) rotate(' + (CORNER_ANGLES[i] + degrees).toFixed(2) + 'deg)';
          corner.style.width = s.cornerSize + 'px';
          corner.style.height = s.cornerSize + 'px';
          corner.style.borderWidth = s.thickness + 'px 0 0 ' + s.thickness + 'px';
          corner.style.borderTopLeftRadius = r.toFixed(2) + 'px';
        });

        var dotScale = 1 - press.x * 0.35;
        dot.style.transform = 'translate3d(' + pointer.x + 'px, ' + pointer.y + 'px, 0) translate(-50%, -50%) scale(' + dotScale.toFixed(3) + ')';
        var dotPx = s.dotSize + (s.dotSizeOnTarget - s.dotSize) * Math.max(0, Math.min(1, lock.x));
        dot.style.width = dotPx.toFixed(2) + 'px';
        dot.style.height = dotPx.toFixed(2) + 'px';

        var text = s.showLabel && target ? labelOf(target) : '';
        if (text && text !== lastLabel) label.textContent = text;
        if (text) lastLabel = text;
        var shown = text ? Math.max(0, Math.min(1, lock.x)) : 0;
        label.style.transform = 'translate3d(' + left.toFixed(2) + 'px, ' + (top - 8).toFixed(2) + 'px, 0) translateY(-100%) translateY(' + ((1 - shown) * 4).toFixed(2) + 'px)';
        label.style.opacity = shown.toFixed(3);

        var mix = s.cursorColorOnTarget ? Math.round(Math.max(0, Math.min(1, lock.x)) * 100) : 0;
        var color = mix ? 'color-mix(in oklab, ' + s.cursorColorOnTarget + ' ' + mix + '%, ' + s.cursorColor + ')' : s.cursorColor;
        if (color !== lastColor) { root.style.setProperty('--target-cursor-color', color); lastColor = color; }
        root.style.opacity = Math.max(0, Math.min(1, presence.x)).toFixed(3);

        var resting = !pointer.inside && presence.x < 0.002 && Math.abs(presence.v) < 0.002 &&
          Math.abs(lock.x) < 0.002 && Math.abs(press.x) < 0.002;
        var spinning = pointer.inside && !locked && spinSpeed > 0.0001;
        var moving =
          Math.abs(centerX.v) + Math.abs(centerY.v) + Math.abs(halfW.v) + Math.abs(halfH.v) + Math.abs(turn.v) > 0.01 ||
          Math.abs(goalX - centerX.x) + Math.abs(goalY - centerY.x) > 0.05 ||
          Math.abs(lock.v) + Math.abs(press.v) + Math.abs(presence.v) > 0.001;
        if (!resting && (spinning || moving || locked)) raf = requestAnimationFrame(frame);
        else last = 0;
      }

      function wake() { if (!raf) raf = requestAnimationFrame(frame); }
      wakeFn = function () {
        root.style.mixBlendMode = s.blendMode;
        hideCursor();
        wake();
      };

      function insideScope(x, y, element) {
        var scope = scopeOf();
        if (!scope) return true;
        if (element && scope.contains(element)) return true;
        var box = scope.getBoundingClientRect();
        return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
      }

      // Modal <dialog> elements live in the browser's top layer, above everything.
      // While one is open, move the cursor inside it so it stays visible.
      function syncDialog() {
        var open = document.querySelector('dialog[open]');
        var parent = open || document.body;
        if (root.parentNode !== parent) parent.appendChild(root);
      }
      var dialogObserver = new MutationObserver(syncDialog);
      dialogObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

      function onPointerMove(e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        var inside = insideScope(pointer.x, pointer.y, e.target);
        if (inside !== pointer.inside) { pointer.inside = inside; hideCursor(); }
        lockOn(inside ? findTarget(pointer.x, pointer.y, e.target) : null);
        wake();
      }
      function onPointerDown(e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        pointer.pressed = true; wake();
      }
      function onPointerUp() { pointer.pressed = false; wake(); }
      function onLeave() {
        pointer.inside = false; pointer.pressed = false;
        lockOn(null); hideCursor(); wake();
      }
      function onScroll() {
        if (!pointer.inside) return;
        lockOn(findTarget(pointer.x, pointer.y));
        wake();
      }

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
      window.addEventListener('pointerup', onPointerUp, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true, capture: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
      window.addEventListener('blur', onLeave);

      teardown = function () {
        cancelAnimationFrame(raf);
        wakeFn = null;
        dialogObserver.disconnect();
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('scroll', onScroll, { capture: true });
        document.documentElement.removeEventListener('pointerleave', onLeave);
        window.removeEventListener('blur', onLeave);
        if (lastScope) lastScope.removeAttribute('data-target-cursor-scope');
        style.remove();
        root.remove();
        teardown = null;
      };
    }

    function sync() {
      if (finePointer.matches && !teardown) mount();
      else if (!finePointer.matches && teardown) teardown();
    }
    finePointer.addEventListener('change', sync);
    sync();

    return {
      update: function (o) { setOptions(o); if (wakeFn) wakeFn(); },
      destroy: function () {
        finePointer.removeEventListener('change', sync);
        if (teardown) teardown();
      }
    };
  }

  window.TargetCursor = TargetCursor;

  function start() {
    window.targetCursor = TargetCursor({
      // Everything matching this selector gets locked onto. Add more classes here
      // (or add class="cursor-target" in index.html) to include more elements.
      // 1) Interactive things: the brackets wrap the whole element.
      targetSelector: [
        '.cursor-target', 'a', 'button', 'input', 'textarea', 'select', 'summary', 'label',
        '[role="button"]', '.theme-toggle', '.menu-toggle', '.call-cta', '.button'
      ].join(','),
      // 2) Text: the brackets wrap only the text itself.
      textSelector: [
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'li', 'small', 'blockquote',
        '.eyebrow', '.large-copy', '.shuffle-text', '.cover-kicker', '.cover-subtitle',
        '.project-category', '.project-tags span', '.skill-chips span', '.footer span',
        '.role-number', '.hold-cue', '.skill-hint'
      ].join(','),
      // 3) Cards, images, canvases and animations: the brackets wrap the whole block.
      blockSelector: [
        '.project-card', '.role-card', '.skill-flip', '.flip-card', '.exp-item', '.hobby-note',
        '.contact-block', '.halftone-reveal-frame',
        '.hero-shuffle-text', '.work-carousel', '.flex-carousel', '#milestoneCarousel',
        '.logo-loop', 'img', 'canvas', 'svg', 'figure'
      ].join(','),
      // Small label shown above the brackets (a data-cursor-label attribute wins over these).
      autoLabels: [
        ['.project-card', 'View'],
        ['.skill-flip, .flip-card', 'Flip'],
        ['.flex-carousel, .work-carousel, #milestoneCarousel', 'Drag'],
        ['.halftone-reveal-frame', 'Hold'],
        ['a[href^="mailto:"]', 'Email'],
        ['a[href^="tel:"], .call-cta', 'Call'],
        ['.theme-toggle', 'Theme'],
        ['.menu-toggle', 'Menu'],
        ['.case-study-trigger', 'Open'],
        ['.dialog-close', 'Close']
      ],
      cursorColor: '#ffffff',
      cursorColorOnTarget: '#ff3b3b', // set to null to disable the color change
      spinDuration: 2,
      hoverDuration: 0.2,
      size: 20,
      cornerSize: 7,
      thickness: 2,
      padding: 4,
      dotSize: 3,
      dotSizeOnTarget: 12, // dot grows to this size when the brackets lock onto something
      blendMode: 'difference',
      parallaxOn: true,
      matchRadius: true,
      showLabel: true,
      clickEffect: true,
      hideDefaultCursor: true
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
