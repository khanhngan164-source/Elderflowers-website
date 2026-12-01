/*
 * Trình chỉnh sửa trực quan cho trang Greenwood Homestead.
 *
 * Mở trang với đuôi  #edit  (ví dụ: index.html#edit) hoặc bấm Ctrl+Shift+E.
 *  - Bấm vào chữ bất kỳ để sửa (tiêu đề, đoạn văn, bảng, chú thích ảnh, mục lục...).
 *  - Bấm vào ảnh để thay ảnh (chọn file từ máy hoặc dán đường dẫn) và sửa mô tả ảnh.
 *  - "Lưu" ghi đè index.html và chép ảnh mới vào thư mục images/ (Chrome / Edge),
 *    hoặc tải file về (trình duyệt khác).
 *
 * Mọi phần tử giao diện của trình chỉnh sửa mang thuộc tính data-ed và bị gỡ bỏ khi lưu,
 * nên file index.html được lưu ra luôn sạch.
 */
(function () {
  'use strict';

  var EDITABLE = 'nav.toc .wrap, header.hero, body > section, footer';
  // Các khối có thể nhân đôi / xóa, xét từ trong ra ngoài (khối gần con trỏ nhất được chọn).
  var BLOCKS = '.stat, .kpi, .qr, .seg, .usp, .pillar, .tagline, .cbar, .card, .alert, .chart-box, figure, tr, li, p, h3, h4';

  var on = false;
  var dirty = false;
  var pending = {};      // tên file -> File, ảnh mới chưa ghi ra đĩa
  var dirHandle = null;  // thư mục đã chọn khi lưu (Chrome / Edge)
  var bar, panel, statusEl, currentImg;

  /* ---------- giao diện ---------- */

  var CSS = [
    '.ed-on [contenteditable]{outline:none}',
    '.ed-on [contenteditable] :is(p,li,td,th,h1,h2,h3,h4,h5,figcaption,.stat,.kpi,.who,.tag,.big,.t,.w,.sec-num):hover{box-shadow:0 0 0 1px rgba(169,126,47,.5);border-radius:3px}',
    '.ed-on img{cursor:pointer;transition:filter .15s}',
    '.ed-on img:hover{filter:brightness(.82);outline:3px solid #a97e2f;outline-offset:-3px}',
    '.ed-on body{padding-bottom:84px}',
    '.ed-flash{box-shadow:0 0 0 3px #a97e2f !important;border-radius:6px}',
    '.ed-bar{position:fixed;left:12px;right:12px;bottom:14px;margin:0 auto;width:max-content;z-index:9999;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;',
    'max-width:calc(100vw - 24px);background:#1c2420;color:#fff;padding:8px 10px;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);font:600 13px/1.2 "Be Vietnam Pro",system-ui,sans-serif}',
    '.ed-bar button,.ed-panel button{font:inherit;min-height:34px;padding:6px 11px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;cursor:pointer;white-space:nowrap}',
    '.ed-bar button:hover{background:rgba(255,255,255,.18)}',
    '.ed-bar .ed-primary,.ed-panel .ed-primary{background:#a97e2f;border-color:#a97e2f;color:#fff}',
    '.ed-bar .ed-sep{width:1px;align-self:stretch;background:rgba(255,255,255,.18);margin:0 2px}',
    '.ed-bar .ed-status{font-weight:500;opacity:.8;padding:0 4px}',
    '.ed-bar .ed-status.dirty{color:#f0c66b;opacity:1}',
    '.ed-panel{position:fixed;inset:0;z-index:10000;background:rgba(20,26,23,.55);display:flex;align-items:center;justify-content:center;padding:16px;font:14px/1.5 "Be Vietnam Pro",system-ui,sans-serif}',
    '.ed-panel .ed-box{background:#fff;color:#1c2420;border-radius:14px;padding:20px;width:min(520px,100%);max-height:calc(100vh - 32px);overflow:auto;box-shadow:0 20px 50px rgba(0,0,0,.35)}',
    '.ed-panel h3{margin:0 0 12px;font:800 17px/1.3 Montserrat,sans-serif}',
    '.ed-panel img{width:100%;height:200px;object-fit:cover;border-radius:10px;background:#eef1ea;margin-bottom:12px;cursor:default;filter:none !important;outline:none !important}',
    '.ed-panel label{display:block;font-weight:600;font-size:13px;margin:12px 0 4px;color:#46534a}',
    '.ed-panel input[type=text]{width:100%;padding:9px 11px;border:1px solid #d9ded2;border-radius:9px;font:inherit}',
    '.ed-panel .ed-hint{font-size:12px;color:#6d7a70;margin:4px 0 0}',
    '.ed-panel .ed-row{display:flex;gap:8px;justify-content:flex-end;margin-top:18px;flex-wrap:wrap}',
    '.ed-panel button{color:#1c2420;border-color:#d9ded2;background:#fff}',
    '.ed-panel .ed-pick{width:100%;border-style:dashed;padding:12px;background:#f7f6f2}'
  ].join('\n');

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    n.setAttribute('data-ed', '');
    for (var k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  function button(label, title, fn, cls) {
    var b = el('button', { type: 'button', title: title }, label);
    if (cls) b.className = cls;
    // giữ vùng chọn văn bản khi bấm nút trên thanh công cụ
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', fn);
    return b;
  }

  function buildBar() {
    bar = el('div', { class: 'ed-bar', role: 'toolbar', 'aria-label': 'Công cụ chỉnh sửa' });
    bar.appendChild(button('B', 'In đậm (Ctrl+B)', function () { exec('bold'); }));
    bar.appendChild(button('I', 'In nghiêng (Ctrl+I)', function () { exec('italic'); }));
    bar.appendChild(button('🔗 Liên kết', 'Gắn hoặc sửa liên kết cho chữ đang chọn', editLink));
    bar.appendChild(el('span', { class: 'ed-sep' }));
    var dup = button('⧉ Nhân đôi', 'Nhân đôi khối đang đặt con trỏ (thẻ, dòng bảng, mục danh sách...)', duplicateBlock);
    var del = button('🗑 Xóa khối', 'Xóa khối đang đặt con trỏ', deleteBlock);
    [dup, del].forEach(function (b) {
      b.addEventListener('mouseenter', function () { flash(currentBlock(), true); });
      b.addEventListener('mouseleave', function () { flash(null); });
    });
    bar.appendChild(dup);
    bar.appendChild(del);
    bar.appendChild(button('↶', 'Hoàn tác (Ctrl+Z)', function () { exec('undo'); }));
    bar.appendChild(el('span', { class: 'ed-sep' }));
    statusEl = el('span', { class: 'ed-status' }, 'Chưa có thay đổi');
    bar.appendChild(statusEl);
    bar.appendChild(button('💾 Lưu', 'Lưu thay đổi (Ctrl+S)', save, 'ed-primary'));
    bar.appendChild(button('Xem trước', 'Tắt chế độ chỉnh sửa (Ctrl+Shift+E)', function () { toggle(false); }));
    document.body.appendChild(bar);
  }

  /* ---------- bật / tắt ---------- */

  function toggle(state) {
    on = state == null ? !on : state;
    document.documentElement.classList.toggle('ed-on', on);
    document.querySelectorAll(EDITABLE).forEach(function (n) {
      if (on) { n.setAttribute('contenteditable', 'true'); n.setAttribute('spellcheck', 'false'); }
      else { n.removeAttribute('contenteditable'); n.removeAttribute('spellcheck'); }
    });
    if (on) {
      if (!document.getElementById('ed-style')) {
        var st = el('style', { id: 'ed-style' }); st.textContent = CSS; document.head.appendChild(st);
      }
      if (!bar) buildBar();
      bar.style.display = '';
      try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) {}
    } else if (bar) {
      bar.style.display = 'none';
    }
  }

  function setDirty(v) {
    dirty = v;
    if (!statusEl) return;
    statusEl.textContent = v ? '● Chưa lưu' : 'Đã lưu';
    statusEl.classList.toggle('dirty', v);
  }

  function exec(cmd, val) {
    document.execCommand(cmd, false, val);
    setDirty(true);
  }

  /* ---------- chữ & liên kết ---------- */

  function editLink() {
    var sel = window.getSelection();
    var node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    var a = node && node.closest('a');
    var url = prompt('Địa chỉ liên kết (để trống để bỏ liên kết):', a ? a.getAttribute('href') : 'https://');
    if (url === null) return;
    url = url.trim();
    if (a) {
      if (url) a.setAttribute('href', url);
      else a.replaceWith.apply(a, Array.prototype.slice.call(a.childNodes));
      setDirty(true);
    } else if (url) {
      if (sel.isCollapsed) { alert('Hãy bôi đen đoạn chữ cần gắn liên kết trước.'); return; }
      exec('createLink', url);
    }
  }

  /* ---------- khối ---------- */

  var lastRange = null;
  document.addEventListener('selectionchange', function () {
    if (!on) return;
    var sel = window.getSelection();
    if (sel.rangeCount && !(bar && bar.contains(sel.anchorNode))) lastRange = sel.getRangeAt(0);
  });

  function currentBlock() {
    if (!lastRange) return null;
    var n = lastRange.startContainer;
    if (n.nodeType !== 1) n = n.parentElement;
    var b = n && n.closest(BLOCKS);
    return b && b.closest('[contenteditable]') ? b : null;
  }

  var flashed = null;
  function flash(n) {
    if (flashed) flashed.classList.remove('ed-flash');
    flashed = n;
    if (n) n.classList.add('ed-flash');
  }

  function duplicateBlock() {
    var b = currentBlock();
    if (!b) { alert('Hãy bấm vào bên trong khối cần nhân đôi trước.'); return; }
    flash(null);
    var copy = b.cloneNode(true);
    b.after(copy);
    setDirty(true);
    copy.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function deleteBlock() {
    var b = currentBlock();
    if (!b) { alert('Hãy bấm vào bên trong khối cần xóa trước.'); return; }
    flash(b);
    if (confirm('Xóa khối đang được viền vàng?\n(Nếu xóa nhầm: tải lại trang khi chưa lưu để khôi phục.)')) {
      b.remove();
      lastRange = null;
      setDirty(true);
    }
    flash(null);
  }

  /* ---------- ảnh ---------- */

  function slug(name) {
    var dot = name.lastIndexOf('.');
    var ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : 'jpg';
    var base = (dot > 0 ? name.slice(0, dot) : name)
      .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'anh';
    return base + '.' + ext;
  }

  function openImage(img) {
    currentImg = img;
    var chosen = null;
    panel = el('div', { class: 'ed-panel', role: 'dialog', 'aria-modal': 'true' });
    var box = el('div', { class: 'ed-box' });
    box.appendChild(el('h3', {}, 'Thay ảnh'));
    var prev = el('img', { alt: '' });
    prev.src = img.src;
    box.appendChild(prev);

    var file = el('input', { type: 'file', accept: 'image/*', hidden: '' });
    var pick = button('📁 Chọn ảnh từ máy…', '', function () { file.click(); }, 'ed-pick');
    box.appendChild(pick);
    box.appendChild(file);
    box.appendChild(el('p', { class: 'ed-hint' }, 'Nên dùng ảnh ngang, rộng khoảng 2000px, dưới 500 KB (định dạng .webp hoặc .jpg).'));

    box.appendChild(el('label', {}, 'Hoặc đường dẫn ảnh'));
    var path = el('input', { type: 'text', placeholder: 'images/ten-anh.jpg hoặc https://...' });
    path.value = img.getAttribute('data-ed-file') || img.getAttribute('src');
    box.appendChild(path);

    box.appendChild(el('label', {}, 'Mô tả ảnh (alt, cho người khiếm thị và SEO)'));
    var alt = el('input', { type: 'text' });
    alt.value = img.getAttribute('alt') || '';
    box.appendChild(alt);

    file.addEventListener('change', function () {
      var f = file.files[0];
      if (!f) return;
      chosen = f;
      prev.src = URL.createObjectURL(f);
      path.value = 'images/' + slug(f.name);
      if (f.size > 800 * 1024) {
        box.querySelector('.ed-hint').textContent = 'Lưu ý: ảnh nặng ' + Math.round(f.size / 1024) + ' KB, trang sẽ tải chậm. Nên nén ảnh (vd. squoosh.app) trước khi dùng.';
      }
    });

    var row = el('div', { class: 'ed-row' });
    row.appendChild(button('Hủy', '', closePanel));
    row.appendChild(button('Áp dụng', '', function () {
      var p = path.value.trim();
      if (chosen) {
        var name = p.replace(/^images\//, '');
        pending[name] = chosen;
        img.src = prev.src;
        img.setAttribute('data-ed-file', 'images/' + name);
      } else if (p && p !== (img.getAttribute('data-ed-file') || img.getAttribute('src'))) {
        img.removeAttribute('data-ed-file');
        img.setAttribute('src', p);
      }
      img.setAttribute('alt', alt.value.trim());
      setDirty(true);
      closePanel();
    }, 'ed-primary'));
    box.appendChild(row);

    panel.appendChild(box);
    panel.addEventListener('click', function (e) { if (e.target === panel) closePanel(); });
    document.body.appendChild(panel);
    pick.focus();
  }

  function closePanel() {
    if (panel) panel.remove();
    panel = null;
    currentImg = null;
  }

  /* ---------- lưu ---------- */

  function cleanHTML() {
    var root = document.documentElement.cloneNode(true);
    root.querySelectorAll('[data-ed]').forEach(function (n) { n.remove(); });
    root.querySelectorAll('[contenteditable]').forEach(function (n) {
      n.removeAttribute('contenteditable'); n.removeAttribute('spellcheck');
    });
    root.querySelectorAll('img[data-ed-file]').forEach(function (n) {
      n.setAttribute('src', n.getAttribute('data-ed-file')); n.removeAttribute('data-ed-file');
    });
    root.classList.remove('ed-on');
    root.querySelectorAll('.ed-flash, nav.toc a.active').forEach(function (n) { n.classList.remove('ed-flash', 'active'); });
    ['progress', 'toTop'].forEach(function (id) { var n = root.querySelector('#' + id); if (n) n.removeAttribute('style'); });
    // đưa các tab về trạng thái mặc định (tab đầu tiên mở)
    root.querySelectorAll('.tabs [role="tab"]').forEach(function (t, i) { t.setAttribute('aria-selected', i === 0 ? 'true' : 'false'); });
    root.querySelectorAll('.tab-panel').forEach(function (p, i) { p.classList.toggle('on', i === 0); });
    [root].concat(Array.prototype.slice.call(root.querySelectorAll('[class], [style]'))).forEach(function (n) {
      if (n.getAttribute('class') === '') n.removeAttribute('class');
      if (n.getAttribute('style') === '') n.removeAttribute('style');
    });
    return '<!doctype html>\n' + root.outerHTML + '\n';
  }

  async function save() {
    var html = cleanHTML();
    if (window.showDirectoryPicker) {
      try {
        if (!dirHandle) {
          alert('Chọn thư mục "greenwood-homestead" (thư mục chứa file index.html) để lưu đè.');
          dirHandle = await window.showDirectoryPicker({ id: 'greenwood-homestead', mode: 'readwrite' });
          try { await dirHandle.getFileHandle('index.html'); }
          catch (e) {
            if (!confirm('Thư mục này không có index.html. Vẫn lưu vào đây?')) { dirHandle = null; return; }
          }
        }
        var names = Object.keys(pending);
        if (names.length) {
          var imgDir = await dirHandle.getDirectoryHandle('images', { create: true });
          for (var i = 0; i < names.length; i++) await writeFile(imgDir, names[i], pending[names[i]]);
        }
        await writeFile(dirHandle, 'index.html', new Blob([html], { type: 'text/html' }));
        pending = {};
        setDirty(false);
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
        dirHandle = null;
        alert('Không ghi được vào thư mục (' + (e && e.message) + '). Sẽ tải file về thay thế.');
      }
    }
    download('index.html', new Blob([html], { type: 'text/html' }));
    var names2 = Object.keys(pending);
    names2.forEach(function (n) { download(n, pending[n]); });
    alert('Đã tải về index.html' + (names2.length ? ' và ' + names2.length + ' ảnh mới' : '') +
      '.\nChép index.html đè lên file cũ' + (names2.length ? ', và chép các ảnh vào thư mục images/' : '') + '.');
    pending = {};
    setDirty(false);
  }

  async function writeFile(dir, name, blob) {
    var fh = await dir.getFileHandle(name, { create: true });
    var w = await fh.createWritable();
    await w.write(blob);
    await w.close();
  }

  function download(name, blob) {
    var a = el('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ---------- sự kiện ---------- */

  document.addEventListener('click', function (e) {
    if (!on || panel) return;
    var img = e.target.closest && e.target.closest('img');
    if (img && !img.closest('[data-ed]')) { e.preventDefault(); openImage(img); return; }
    // không cho bấm link điều hướng khi đang sửa (trừ mục lục và nút tab)
    var a = e.target.closest && e.target.closest('a[href]');
    if (a && !a.closest('nav.toc, [data-ed]') && a.getAttribute('href').charAt(0) !== '#') e.preventDefault();
  }, true);

  // dán chữ thuần, tránh mang định dạng rác từ Word / web vào trang
  document.addEventListener('paste', function (e) {
    if (!on || !e.target.closest || !e.target.closest('[contenteditable]')) return;
    e.preventDefault();
    var text = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, text);
  });

  document.addEventListener('input', function (e) {
    if (on && e.target.closest && e.target.closest('[contenteditable]')) setDirty(true);
  });

  document.addEventListener('keydown', function (e) {
    var mod = e.ctrlKey || e.metaKey;
    if (mod && e.shiftKey && (e.key === 'E' || e.key === 'e')) { e.preventDefault(); toggle(); }
    else if (on && mod && (e.key === 's' || e.key === 'S')) { e.preventDefault(); save(); }
    else if (panel && e.key === 'Escape') closePanel();
  });

  window.addEventListener('beforeunload', function (e) {
    if (dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  if (/(^|[#&?])edit\b/.test(location.hash + '&' + location.search)) toggle(true);
})();
