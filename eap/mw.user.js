// ==UserScript==
// @name         민원24 확인검사 도우미
// @namespace    elevator-auto-pro-minwon
// @version      1.5
// @description  조건부합격(보완) 확인검사 신청 화면에서 승강기번호·사진·조치결과 입력을 도와줌 (휴대폰 인증·[신청]은 사람이 직접)
// @match        https://minwon.koelsa.or.kr/*
// @match        https://serfroste.github.io/Work/*
// @run-at       document-start
// @inject-into  page
// @noframes
// @grant        none
// @updateURL    https://serfroste.github.io/Work/eap/mw.user.js
// @downloadURL  https://serfroste.github.io/Work/eap/mw.user.js
// ==/UserScript==
/*
 * 웹앱 [검사] → [민원24 제출] 이 주소에 &eapcf=승강기번호 를 붙여 엶
 *   첫 화면: 승강기번호를 넣고 검색 → 결과가 한 건이면 다음 화면으로 (여러 건이면 사람이 고름)
 *   신청 화면: 그 승강기만 고름 · 유지관리업체·업체명 넣음 · 빈 조치결과에 '조치완료' 미리 넣음 · 사진 여러 장을 한 번에 (줄이고, 5칸을 넘으면 한 장에 모음) · 남은 일 안내
 *   '보완조치가 완료되었습니다' 도 처음 한 번 미리 체크 (사용자 결정). 웹앱에서 고른 승강기가 맞을 때만 하고, 사람이 풀면 다시 체크하지 않음
 * 하지 않는 일: 휴대폰 인증 · [신청] 누르기. 사진과 적은 내용은 민원24 말고 어디로도 보내지 않음
 * 접수된 뒤: 신청한 승강기번호와 표시표(웹앱이 준 3시간짜리 무작위 글자)만 웹앱 서버로 보내 '조치완료' 로 바꿈. 실패하면 웹앱 버튼을 손으로
 * 저장하는 것: 승강기번호만 (이 탭에서 30분). 이름·전화번호는 저장하지 않음
 */
(function () {
    'use strict';
    if (location.hostname !== 'minwon.koelsa.or.kr' && location.hostname !== 'serfroste.github.io') return;   // 합친 파일에서는 정보센터 화면에도 실림
    if (window.top !== window || window.__EAP_MW__) return;   // 틀 안에서는 안 함 · 따로 깔린 것과 합친 것이 같이 있어도 한 번만
    window.__EAP_MW__ = 1;
    var EXEC = 'https://script.google.com/macros/s/AKfycbwjPx44uU-6BuhVuNfHBXnQRA2SEkz-ePhrXpbUORJK-MNlKiF8UC6MKGrLXP-Q4v6G/exec';   // 폰 웹앱 서버 (공개 주소 — 키 아님 · shim.js 와 같음)
    var VER = '1.5', KEY = 'EAP_CF', DONE = 'EAP_CF_DONE', COMPANY = '도버엔지니어링', OK_TEXT = '조치완료', KEEP_MS = 30 * 60 * 1000;
    var MAX_FILES = 5, MAX_PER = 4;   // 민원24 첨부 칸 수 · 한 장에 모을 사진 수

    if (location.hostname === 'serfroste.github.io') {   // 웹앱·설치 화면: 깔려 있다는 표시만
        var mark = function () { var d = document.documentElement; if (!d) return false; d.setAttribute('data-eap-mw', VER); return true; };
        if (!mark()) { var mo = new MutationObserver(function () { if (mark()) mo.disconnect(); }); mo.observe(document, { childList: true }); }
        return;
    }

    function get(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }
    function set(k, v) { try { if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k); } catch (e) {} }
    // 웹앱이 주소에 붙여 준 승강기번호를 맨 먼저 담아 둠. 로그인 전이면 사이트가 곧바로 로그인 화면으로 넘기며 번호를 떼어 냄
    // → 도우미가 늦게 켜져 그 순간을 놓쳤으면 로그인 화면에서 '바로 앞 주소'(같은 사이트)로 되찾음
    var RE = /[?#&]eapcf=(\d{7})(?=[&#]|$)/, TOK = /[?&]eapt=([A-Za-z0-9]{16,64})(?=[&#]|$)/, from = location.href, h = RE.exec(location.search) || RE.exec(location.hash);
    if (h) {
        try { history.replaceState(history.state, '', location.pathname + location.search.replace(/&eapcf=\d{7}/, '').replace(/&eapt=[A-Za-z0-9]+/, '') + location.hash.replace(/#eapcf=\d{7}/, '')); } catch (e) {}   // 뒤로 왔을 때 또 자동으로 넘어가지 않게
    } else if (location.pathname === '/portal/login.do' && document.referrer.indexOf(location.origin + '/portal/CfApp.do') === 0) { from = document.referrer; h = RE.exec(from); }
    if (h) { set(KEY, { id: h[1], tok: (TOK.exec(from) || [])[1] || '', at: Date.now() }); set(DONE, null); }
    var want = get(KEY);
    if (want && Date.now() - want.at > KEEP_MS) { set(KEY, null); want = null; }

    function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
    function $(id) { return document.getElementById(id); }
    function wait(test, ms) {
        return new Promise(function (ok) {
            var t0 = Date.now();
            (function again() { var v = test(); if (v || Date.now() - t0 > ms) ok(v || null); else setTimeout(again, 200); })();
        });
    }
    function put(e, v) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
    function shown(e) { return !!(e && e.offsetParent); }
    function make(tag, text, css) { var e = document.createElement(tag); if (text) e.textContent = text; if (css) e.style.cssText = css; return e; }

    // ---- 아래쪽 막대 (사이트 모양과 안 섞이게 shadow DOM) ----
    var ui = null;
    function bar() {
        if (ui) return ui;
        var host = make('div', '', 'position:fixed;left:0;right:0;bottom:0;z-index:2147483000'), root = host.attachShadow({ mode: 'open' });
        var st = make('style');
        st.textContent = '.b{font:15px/1.45 -apple-system,"Noto Sans KR",sans-serif;background:#fff;color:#111827;border-top:2px solid #2563eb;box-shadow:0 -4px 16px rgba(0,0,0,.18);padding:10px 12px calc(10px + env(safe-area-inset-bottom))}' +
            '.r{display:flex;gap:8px;margin-top:8px}.r button{flex:1}button{font:700 15px sans-serif;min-height:44px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#111827;padding:0 10px}' +
            'button.p{background:#2563eb;color:#fff;border-color:#2563eb}button.x{flex:0 0 52px;white-space:nowrap;padding:0;min-height:30px;border:0;color:#6b7280}.t{display:flex;align-items:center;justify-content:space-between;font-weight:700}' +
            '.ph{display:flex;gap:6px;overflow-x:auto;margin-top:8px}.ph div{position:relative;flex:0 0 58px}.ph img{width:58px;height:58px;object-fit:cover;border-radius:8px;display:block}' +
            '.ph button{position:absolute;right:0;top:0;min-height:24px;width:24px;padding:0;border:0;border-radius:0 8px 0 8px;background:rgba(0,0,0,.65);color:#fff}.s{font-size:13px;color:#6b7280}.w{color:#b45309;font-size:13px}[hidden]{display:none!important}';
        var box = make('div'); box.className = 'b';
        root.appendChild(st); root.appendChild(box);
        document.documentElement.appendChild(host);
        document.body.style.paddingBottom = '220px';   // 막대에 신청 버튼이 가리지 않게
        ui = { host: host, root: root, box: box };
        return ui;
    }
    function note(msg) { var b = bar().box; b.textContent = ''; b.appendChild(make('div', msg, 'font-weight:700')); }

    // ---- 첫 화면: 번호 넣고 검색 ----
    async function searchPage() {
        if (!want || want.searched) return;   // 뒤로 돌아왔을 때 다시 넘어가지 않게 한 번만
        want.searched = true; set(KEY, want);
        var tab = document.querySelector('.subtab.inpage-tab a[href="#tabcon2"]');
        if (tab) tab.click();
        put($('searchNo2'), want.id);
        $('searchBtn2').click();
        var rows = await wait(function () { var l = document.querySelectorAll('#tblgudlist tbody button'); return l.length ? l : null; }, 15000);
        if (rows && rows.length === 1 && !rows[0].disabled && /신청하기/.test(rows[0].textContent)) rows[0].click();   // 다음 화면을 여는 버튼 (접수 아님)
        else if (rows && rows.length === 1) note('지금은 신청할 수 없는 상태예요 (목록 확인)');
        else if (rows) note('신청할 건을 골라 [신청하기]를 눌러 주세요');
    }

    // ---- 사진 ----
    var photos = [];   // { file, url }
    function loadImg(url) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error('열 수 없는 사진')); }; i.src = url; }); }
    // 사진 1~4장 → JPEG 한 장 (줄이면서 찍은 위치 정보도 빠짐)
    async function toFile(list, name) {
        var imgs = await Promise.all(list.map(function (p) { return loadImg(p.url); }));
        var cols = imgs.length > 1 ? 2 : 1, rows = Math.ceil(imgs.length / cols), cell = cols > 1 ? 1300 : 2000, gap = cols > 1 ? 12 : 0;
        var c = document.createElement('canvas'), g = c.getContext('2d');
        if (cols === 1) {
            var k = Math.min(1, cell / Math.max(imgs[0].naturalWidth, imgs[0].naturalHeight));
            c.width = Math.round(imgs[0].naturalWidth * k); c.height = Math.round(imgs[0].naturalHeight * k);
            g.drawImage(imgs[0], 0, 0, c.width, c.height);
        } else {
            c.width = cell * cols + gap; c.height = cell * rows + gap * (rows - 1);
            g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
            imgs.forEach(function (im, i) {
                var s = Math.min(cell / im.naturalWidth, cell / im.naturalHeight), w = im.naturalWidth * s, hh = im.naturalHeight * s;
                g.drawImage(im, (i % 2) * (cell + gap) + (cell - w) / 2, Math.floor(i / 2) * (cell + gap) + (cell - hh) / 2, w, hh);
            });
        }
        var blob = await new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', 0.85); });
        if (!blob) throw new Error('사진을 줄이지 못함');
        return new File([blob], name, { type: 'image/jpeg' });
    }
    function fileInputs() { return Array.prototype.slice.call(document.querySelectorAll('[data-file-area] input[type=file]')); }
    function ownFiles() { return fileInputs().filter(function (e) { return e.files.length && e.dataset.eap !== '1'; }).length; }   // 사람이 직접 고른 파일은 건드리지 않음
    function room() { return (MAX_FILES - ownFiles()) * MAX_PER; }
    var laying = Promise.resolve();
    function layPhotos() { laying = laying.then(layNow, layNow); return laying; }
    async function layNow() {
        fileInputs().forEach(function (e) { if (e.dataset.eap === '1') { e.value = ''; delete e.dataset.eap; } });
        var slots = MAX_FILES - ownFiles(), n = photos.length;
        if (!n || slots < 1) return;
        // 되도록 한 장씩, 칸이 모자라면 앞에서부터 고르게 모음
        var count = Math.min(slots, n), groups = [], at = 0;
        for (var i = 0; i < count; i++) { var take = Math.ceil((n - at) / (count - i)); groups.push(photos.slice(at, at + take)); at += take; }
        for (var j = 0; j < groups.length; j++) {
            var f = await toFile(groups[j], ((want && want.id) || 'photo') + '_' + (j + 1) + '.jpg');
            var empty = fileInputs().find(function (e) { return !e.files.length; });
            if (!empty) {
                var add = document.querySelector('[data-file-add-btn]');
                if (add) add.click();
                empty = fileInputs().find(function (e) { return !e.files.length; });
            }
            if (!empty) throw new Error('첨부 칸을 더 만들지 못함');
            var dt = new DataTransfer(); dt.items.add(f);
            empty.files = dt.files; empty.dataset.eap = '1';
            empty.dispatchEvent(new Event('change', { bubbles: true }));   // 사이트의 용량·종류 확인도 그대로 거침
            if (!empty.files.length) throw new Error('민원24가 사진을 받지 않음');
        }
    }

    // ---- 신청 화면 ----
    async function applyPage() {
        var hp = $('reqst_hp'), code = $('cell_confirm');
        if (hp) { hp.setAttribute('autocomplete', 'tel'); hp.setAttribute('inputmode', 'numeric'); }   // 폰 자동 입력이 알아보게 (값은 읽지 않음)
        if (code) { code.setAttribute('autocomplete', 'one-time-code'); code.setAttribute('inputmode', 'numeric'); }
        var rel = $('elvtr_relate_03'), co = $('elvtr_relate_etc');

        // 사이트는 같은 접수의 승강기를 모두 체크해 둠 → 웹앱에서 고른 승강기만 남김 (조치 안 한 호기까지 신청되지 않게)
        var boxes = function () { return Array.prototype.slice.call(document.querySelectorAll('input[name=elvtrUniqueNo]')); };
        await wait(function () { return boxes().length; }, 15000);
        // 사이트 준비가 끝난 뒤에 골라야 업체명 칸이 풀림 (승강기 목록이 떴으면 준비가 끝난 것)
        if (rel && !document.querySelector('input[name=elvtr_relate]:checked')) {
            rel.click();
            if (co && !co.value.trim()) put(co, COMPANY);
        }
        var others = 0, mine = want && $('chk_' + want.id), gone = !!want && (!mine || mine.disabled);   // gone: 이미 신청했거나 목록에 없음 → 옆 호기가 대신 신청되지 않게 모두 뺌
        if (want) boxes().forEach(function (b) { if (b !== mine && b.checked && !b.disabled) { b.click(); others++; } });
        if (!gone) await wait(function () { return document.querySelector('#faillist .elvtrinfo'); }, 15000);

        // 신청이 받아들여졌을 때만(사이트가 전화번호를 넘기며 다음 화면으로 감) 끝났다고 기억
        var jq = window.jQuery;
        if (jq) jq('#sform').on('submit', function () { if ($('h_phone_num') && $('h_phone_num').value) {
            var ids = boxes().filter(function (x) { return x.checked && !x.disabled; }).map(function (x) { return x.value; });   // 실제로 신청한 승강기
            set(DONE, { ids: ids, tok: (want && want.tok) || '', at: Date.now() }); set(KEY, null);
        } });

        var b = bar().box; b.textContent = '';
        var top = make('div'); top.className = 't';
        var next = make('span'), hide = make('button', '접기'); hide.className = 'x';
        top.appendChild(next); top.appendChild(hide);
        var body = make('div'), thumbs = make('div'), msg = make('div'), row = make('div'), row2 = make('div');
        thumbs.className = 'ph'; msg.className = 's'; row.className = 'r'; row2.className = 'r';
        var pick = make('input');
        pick.type = 'file'; pick.accept = 'image/*'; pick.hidden = true; pick.multiple = true;
        var bPick = make('button', '사진 고르기 (여러 장)'), bFill = make('button', '조치완료 확인 체크'), bGo = make('button', '남은 곳으로');
        row.appendChild(bPick); row2.appendChild(bFill); row2.appendChild(bGo);
        [thumbs, msg, row, row2, pick].forEach(function (e) { body.appendChild(e); });
        b.appendChild(top); b.appendChild(body);
        hide.onclick = function () { body.hidden = !body.hidden; hide.textContent = body.hidden ? '펴기' : '접기'; };
        bPick.onclick = function () { pick.click(); };

        var err = '', busy = 0;
        function draw() {
            thumbs.textContent = '';
            photos.forEach(function (p, i) {
                var d = make('div'), im = make('img'), x = make('button', '×');
                im.src = p.url; x.setAttribute('aria-label', '사진 빼기');
                x.onclick = function () { photos.splice(i, 1); URL.revokeObjectURL(p.url); update(); };
                d.appendChild(im); d.appendChild(x); thumbs.appendChild(d);
            });
            tick();
        }
        async function update() {
            err = ''; busy++; draw();
            try { await layPhotos(); } catch (e) { err = '사진을 넣지 못했어요: ' + (e && e.message || e) + ' — 아래 첨부파일 칸에서 직접 골라 주세요'; }
            busy--; tick();
        }
        async function addFiles(list) {
            var bad = 0, over = 0;
            for (var i = 0; i < list.length; i++) {
                if (photos.length >= room()) { over++; continue; }
                var p = { file: list[i], url: URL.createObjectURL(list[i]) };
                try { await loadImg(p.url); photos.push(p); } catch (e) { bad++; URL.revokeObjectURL(p.url); }
            }
            await update();
            if (bad || over) { err = (bad ? '열 수 없는 사진 ' + bad + '장은 뺐어요. ' : '') + (over ? '한 번에 ' + room() + '장까지예요 (' + over + '장 뺌)' : ''); tick(); }
        }
        pick.onchange = function () { var l = Array.prototype.slice.call(pick.files); pick.value = ''; if (l.length) addFiles(l); };

        function blanks() { return Array.prototype.filter.call(document.querySelectorAll('#faillist input[type=text]'), function (e) { return shown(e) && !e.value.trim(); }); }
        // 처음 보이는 빈 칸에만 한 번 '조치완료' 를 미리 넣음 — 사람이 적은 글은 덮지 않고, 지운 칸도 다시 채우지 않음
        function prefill() {
            blanks().forEach(function (e) { if (!e.dataset.eapSeen) put(e, OK_TEXT); });
            Array.prototype.forEach.call(document.querySelectorAll('#faillist input[type=text]'), function (e) { if (shown(e)) e.dataset.eapSeen = '1'; });
        }
        // 완료 확인도 화면이 열릴 때 한 번 미리 체크 — 웹앱에서 고른 승강기만 남았을 때만 (직접 연 화면은 여러 대가 한꺼번에 체크돼 있을 수 있음)
        var preChecked = false;
        if (want && !gone && mine.checked && document.querySelector('#faillist .elvtrinfo')) {
            var c0 = $('checkconfirm');
            if (c0 && !c0.checked) { c0.click(); preChecked = c0.checked; }
        }
        bFill.onclick = function () {
            blanks().forEach(function (e) { put(e, OK_TEXT); });
            var c = $('checkconfirm'); if (c && !c.checked) c.click();
            tick();
        };
        // 남은 일: [글, 갈 곳]
        function left() {
            var l = [], on = boxes().filter(function (x) { return x.checked && !x.disabled; });
            if (gone) l.push(['승강기 ' + want.id + ' 확인 (이미 신청했거나 목록에 없어요)', document.querySelector('#tblmainelvtrlistnew')]);
            else if (!on.length) l.push(['승강기 고르기', document.querySelector('#tblmainelvtrlistnew')]);
            if (!fileInputs().some(function (e) { return e.files.length; })) l.push(['사진', null]);
            if (blanks().length) l.push(['조치결과 ' + blanks().length + '칸', blanks()[0]]);
            if (!document.querySelector('input[name=elvtr_relate]:checked')) l.push(['승강기와의 관계', rel]);
            else if (rel && rel.checked && co && !co.value.trim()) l.push(['업체명', co]);
            if (!(jq && jq('#reqst_hp').data('authed'))) l.push(['휴대폰 인증', hp]);
            if ($('checkconfirm') && !$('checkconfirm').checked) l.push(['완료 확인 체크', $('checkconfirm')]);
            return l;
        }
        function tick() {
            if (!gone) prefill();
            var l = left(), used = fileInputs().filter(function (e) { return e.dataset.eap === '1'; }).length;
            next.textContent = busy ? '사진 넣는 중...' : l.length ? '남은 것: ' + l.map(function (x) { return x[0]; }).join(' · ') : '준비 끝 — [신청하기]를 직접 눌러 주세요';
            // 지금 할 일의 단추만 파란색 — 사진·확인 체크는 그 단추가 바로 하고, 나머지는 있는 곳으로 데려감
            var now = l.length ? l[0][0] : '';
            bFill.hidden = gone || !(blanks().length || ($('checkconfirm') && !$('checkconfirm').checked));
            var doPick = now === '사진', doFill = !bFill.hidden && /^(조치결과|완료 확인 체크)/.test(now);
            bGo.hidden = doPick || doFill;
            bGo.textContent = now ? now.replace(/ \(.*/, '') + ' 칸으로' : '[신청하기] 있는 곳으로';
            bPick.className = doPick ? 'p' : ''; bFill.className = doFill ? 'p' : ''; bGo.className = 'p';
            bFill.textContent = blanks().length ? "빈칸 '조치완료' + 확인 체크" : '조치완료 확인 체크';
            msg.className = err ? 'w' : 's';
            msg.textContent = err || (photos.length ? '사진 ' + photos.length + '장' + (photos.length > used ? ' → 첨부 ' + used + '개로 모음' : '') : '') ||
                [preChecked && $('checkconfirm').checked ? '조치 완료 확인까지 미리 체크했어요' : '', others ? '같은 접수의 다른 승강기 ' + others + '대는 뺐어요. 같이 하려면 목록에서 체크' : ''].filter(Boolean).join(' · ');
        }
        bGo.onclick = function () {
            var l = left();
            var to = l.length ? l[0][1] : $('submit_btn');
            if (to) { to.scrollIntoView({ block: 'center' }); if (/INPUT/.test(to.tagName) && to.type === 'text' && !to.readOnly) to.focus({ preventScroll: true }); }
        };
        draw();
        setInterval(function () { if (!document.hidden) tick(); }, 800);
    }

    // ---- 접수된 뒤: 웹앱 목록에서도 '조치완료' 로 (서버가 됐다고 답했을 때만 됐다고 말함) ----
    async function tellApp(d) {
        var hand = '신청이 접수됐어요. 웹앱으로 돌아가 [신청까지 끝나면 누르기]를 두 번 눌러 주세요';
        if (!d.tok || !d.ids || !d.ids.length) { set(DONE, null); note(hand); return; }
        note('신청이 접수됐어요. 웹앱에 표시하는 중...');
        for (var i = 0; i < 3; i++) {
            if (i) await new Promise(function (ok) { setTimeout(ok, 2500); });
            try {
                var r = await (await fetch(EXEC, { method: 'POST', redirect: 'follow', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: '__eapMwDone', args: [d.tok, d.ids] }) })).json();
                if (r && r.ok && r.data) {
                    set(DONE, null);
                    var miss = r.data.missing || [];
                    note(!miss.length ? '✓ 신청이 접수됐고 웹앱에도 조치완료로 표시했어요. 이 창은 닫아도 돼요'
                        : '신청이 접수됐어요. ' + miss.join(', ') + ' 는 웹앱 목록에 없어 표시하지 못했어요 (다른 조인지 확인)');
                    return;
                }
                if (r && /표시표/.test(r.error || '')) break;
            } catch (e) { /* 통신이 끊김 → 다시 */ }
        }
        note(hand);
    }

    ready(function () {
        // 전에 쓰던 '화면 구조 복사' 단추가 깔려 있으면 숨김
        setTimeout(function () { Array.prototype.forEach.call(document.documentElement.children, function (e) { if (e.shadowRoot && /화면 구조 복사|개 담음/.test(e.shadowRoot.textContent)) e.remove(); }); }, 1500);
        if ($('Cf_App_Form')) { applyPage(); return; }
        var d = get(DONE);
        if (d && Date.now() - d.at < 10 * 60 * 1000) { tellApp(d); return; }
        // 로그인 화면이 나왔으면 하던 일을 처음부터 다시 하도록 기억 → 로그인 뒤 어느 화면(첫 화면 등)에 도착하든 신청 화면으로 이어 감
        var path = location.pathname;
        if (want && (/^\/portal\/(login\.do|orgLogin\.do|user\/)/.test(path) || /[?&]tx=/.test(location.search))) { want.seen = 1; want.searched = false; want.at = Date.now(); set(KEY, want); return; }
        var popup = false; try { popup = !!window.opener && window.opener.location.origin === location.origin; } catch (e) {}   // 이 사이트가 연 본인인증 창에서는 옮기지 않음
        if (want && !want.searched && !popup && !/^\/(portal\/CfApp\.do|NICE\/|loginProcess|oidc\/)/i.test(path) && (want.back || 0) < 2 &&
            (want.seen || document.querySelector('[onclick*="onLogout"]'))) {
            want.back = (want.back || 0) + 1; set(KEY, want);
            note('확인검사 신청 화면으로 가는 중...');
            location.href = '/portal/CfApp.do?menuCd=0202000000';
            return;
        }
        if ($('searchNo2') && $('searchBtn2')) setTimeout(searchPage, 300);   // 사이트 준비(jQuery ready)가 끝난 뒤
    });
})();
