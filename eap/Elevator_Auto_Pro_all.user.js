// ==UserScript==
// @name         Elevator Auto Pro 폰 등록
// @namespace    elevator-auto-pro-phone
// @version      7.9.9
// @description  두 기능이 하나로: ① 점검 등록(국가승강기정보센터 자체점검 입력) ② 민원24 제출(조건부합격 확인검사 신청 입력)
// @match        https://www.elevator.go.kr/*
// @match        https://minwon.koelsa.or.kr/*
// @match        https://serfroste.github.io/Work/*
// @run-at       document-start
// @inject-into  page
// @grant        none
// @updateURL    https://serfroste.github.io/Work/eap/Elevator_Auto_Pro_all.user.js
// @downloadURL  https://serfroste.github.io/Work/eap/Elevator_Auto_Pro_all.user.js
// ==/UserScript==

// ---- 스스로 최신으로 (폰등록\loader.js) ----
// 시작: 이 폰에 받아 둔 더 새 판이 있으면 그것을, 없으면 깔려 있는 판을 바로 돌림 (받기를 기다리지 않으므로 느려지지 않음)
// 받기: 화면이 뜬 뒤 뒤에서 github.io 의 같은 파일을 확인(10분에 한 번) → 다음 화면부터 적용. 사이트마다 저장소가 따로라 각각 받음
// 등록 창(화면 안 창·팝업)은 저장소가 아니라 연 화면과 같은 판을 씀 → 등록 도중에 판이 섞이지 않게
// 받아 둔 판이 깨졌거나 시작하다 멈추면 지우고 깔려 있는 판으로 돌림. 접속 사이트(@match)가 바뀌는 업데이트만 Tampermonkey 에서 다시 설치해야 함
(function (RUN) {
    if (window.__EAP_NEST__) { RUN(); return; }   // 받아 둔 판으로 불려 온 것 → 바로 실행
    var VER = "7.9.9", URL_ = "https://serfroste.github.io/Work/eap/Elevator_Auto_Pro_all.user.js", KEY = 'EAP_SELF_' + "all", GAP = 10 * 60 * 1000;
    function newer(a, b) {
        a = String(a).split('.'); b = String(b).split('.');
        for (var i = 0; i < Math.max(a.length, b.length); i++) { var d = (+a[i] || 0) - (+b[i] || 0); if (d) return d > 0; }
        return false;
    }
    function read(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
    function drop() { try { localStorage.removeItem(KEY); } catch (e) {} }
    function verOf(t) { return (/\/\*EAP_END ([\d.]+)\*\/\s*$/.exec(t) || [])[1] || ''; }   // 끝까지 다 받은 것만 번호가 나옴

    var host = null;
    try { var h = window.top !== window ? window.parent : window.opener; if (h && h.location.origin === location.origin && h.__EAP_CODE_VER__) host = h; } catch (e) {}
    var code = '', ver = VER;
    if (host) { if (host.__EAP_CODE__) { code = host.__EAP_CODE__; ver = host.__EAP_CODE_VER__; } }
    else { var saved = read(KEY), sv = verOf(saved); if (sv && newer(sv, VER)) { code = saved; ver = sv; } }

    var done = false;
    if (code) {
        try {
            var f = new Function(code);
            window.__EAP_CODE__ = code; window.__EAP_CODE_VER__ = ver; window.__EAP_NEST__ = 1;
            f(); done = true;
        } catch (e) { if (!host) drop(); console.warn('[폰 도우미] 받아 둔 판을 쓰지 못해 깔려 있는 판으로 돌림: ' + (e && e.message || e)); }
        window.__EAP_NEST__ = 0;
    }
    if (!done) { window.__EAP_CODE__ = ''; window.__EAP_CODE_VER__ = VER; RUN(); }

    if (window.top !== window || host || location.protocol !== 'https:') return;
    // 설치 화면이 '저절로 업데이트됨' 을 알 수 있게
    if (location.hostname === 'serfroste.github.io') {
        var mark = function () { var d = document.documentElement; if (!d) return false; d.setAttribute('data-eap-auto', '1'); return true; };
        if (!mark()) { var mo = new MutationObserver(function () { if (mark()) mo.disconnect(); }); mo.observe(document, { childList: true }); }
    }
    function refresh() {
        if (Math.abs(Date.now() - (+read(KEY + '_AT') || 0)) < GAP) return;
        fetch(URL_, { cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
            var cut = t.indexOf('// ==/UserScript=='), v = verOf(t), hv = (/^\/\/ @version\s+([\d.]+)\s*$/m.exec(t.slice(0, cut)) || [])[1];
            if (t.indexOf('// ==UserScript==') !== 0 || cut < 0 || !v || v !== hv) return;   // 도중에 끊겼거나 다른 글이면 버림
            if (!newer(v, VER)) drop();
            else if (v !== verOf(read(KEY))) { var b = t.slice(cut); new Function(b); localStorage.setItem(KEY, b); }
            localStorage.setItem(KEY + '_AT', String(Date.now()));
        }).catch(function () { /* 인터넷이 끊김·저장소가 가득 참 → 다음 화면에서 다시 */ });
    }
    setTimeout(refresh, 800);
})(function () {
/*EAP_BODY*/

// ==== 민원24 제출 (폰등록\민원24_도우미.user.js 그대로) ====
try {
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

} catch (e) { console.warn('[민원24 도우미] ' + (e && e.message || e)); }

// ==== 점검 등록 (민원24 화면에서는 돌지 않음) ====
if (location.hostname !== 'minwon.koelsa.or.kr') {

// 이 파일은 폰등록\build_userscript.py 가 만듦 — 직접 고치지 말고 확장 content.js / 폰등록\shim.js 를 고친 뒤 다시 만들기
/**
 * Elevator Auto Pro 폰 등록 — shim.js  (v7.8, 2026-12-16 새 파일)
 *
 * [하는 일] 폰(안드로이드·아이폰) 유저스크립트판에서 PC 확장의 bridge.js + background.js 역할
 *   1) 이 파일 바로 뒤에 content.js(확장과 같은 파일)가 붙어서 같은 페이지 공간에서 돎 — 대기 창·검색·등록 창 입력은 PC 와 똑같은 코드
 *   2) content.js 의 "시트 불러 줘"(eap-api-req) → 저장된 연결 코드로 시트 /exec 를 fetch → 답(eap-api-res)
 *      (Apps Script 웹앱은 다른 사이트에서 fetch 해도 답을 읽을 수 있게 열려 있음)
 *   3) [설정](eap-open-options) → 연결 코드 붙여넣기·지우기 화면 (코드는 화면에 안 보임 — 점으로 가림)
 *   4) 오류 기록(eap-log-err) → 최근 30개만 이 폰 브라우저에 (어디로도 안 보냄)
 * [왜 페이지 공간에서 바로 도나] (12-16 시험) 확장·유저스크립트 공간에서 <script> 를 끼워 넣는 방식은
 *   PC 크롬(MV3)에서 실행이 막힘 → 안드로이드 Edge 의 Tampermonkey(MV3)도 막힐 수 있음 → @grant none 으로 처음부터 페이지에서 돎
 * [안전]
 *   - 연결 코드(시트 주소+키)는 이 폰 브라우저의 이 사이트 저장소(localStorage 'EAP_PHONE_CONNS')에만 — 화면엔 안 보임
 *     (PC 확장처럼 따로 떨어진 저장소가 아니라 사이트(국가승강기정보센터)의 스크립트도 읽을 수 있는 곳 — 새로 생긴 노출)
 *     그 키로 그 조 시트 웹앱에 할 수 있는 것: 대기 목록·J열 작업 읽기 · J열 체크(done/verify) · 설정(점검자 이름·아이디) 읽기 ·
 *     검사일정·지적 대상 목록 읽기 · 검사일정·지적 결과 쓰기(POST). 시트 자체를 열거나 다른 칸을 고칠 수는 없음
 *     → 키가 샜다고 보이면 시트에서 연결 코드를 새로 만들면 예전 키는 바로 막힘
 *   - 받는 요청은 bridge.js 와 같은 것만: task · queue · done · config · conns · verify
 *   - PC 확장이 이미 깔린 화면(data-eap-bridge)이면 아무것도 안 함
 *   - 등록관리 화면에서 검사일정·지적 내용을 뒤에서 받아 웹앱 서버로 보냄 (맨 아래 '검사일정 같이 받기') — 연결 코드의 키를 본문에 실어 본인 확인
 * [v7.9 2026-12-16] 웹앱 [등록] → [전산 등록 시작] 이어 받기 (맨 아래 '웹앱에서 넘어온 요청')
 *   - 웹앱이 국가승강기정보센터를 주소 끝 #eapgo=…&m=수동/자동&d=날짜[&p=연결표] 로 엶 (키·연결 코드는 주소에 없음)
 *   - p(연결표) = 웹앱 서버가 10분 동안만 받아 주는 무작위 글자 → 웹앱 서버에 물어 그 조 연결 코드를 받아 저장 (처음 쓰는 폰도 붙여넣기 없음)
 *   - 로그인 화면 → 안내만 (지나간 것을 기억) · 로그인 뒤 도착한 어느 화면이든 → '승강기 자체점검 등록관리' 메뉴를 눌러 이동 · 등록관리 화면 → content.js 에 넘김
 *   - 웹앱·설치 안내 화면(serfroste.github.io)에서는 "깔려 있음" 표시(data-eap-phone)만 하고 끝
 * [검사일정 새로 받기] 웹앱 [검사]·[일정] → [전산에서 새로 받기] 가 주소 끝 #eapcal=1[&p=연결표] 로 엶 → 로그인되면 바로 받고 결과를 띠로 알림 (등록은 시작하지 않음)
 * [로그인 화면] 칸마다 '아이디·비밀번호·문자 인증번호' 이름표(autocomplete)만 붙임 → 폰의 비밀번호 관리자가 알아보고 채워 줌
 *   비밀번호·인증번호는 읽지도 저장하지도 보내지도 않고, [로그인]은 사람이 누름
 * [만들기] 이 파일은 build_userscript.py 가 머리말·content.js·background.js 함수(eapDecode·eapUrl·eapConnId)를 붙여 .user.js 로 만듦
 */
(function () {
    'use strict';
    // 화면 안 창(iframe)으로 연 등록 창에서만 돎 — 다른 틀(frame)에서는 아무것도 안 함
    var IN_FRAME = window.top !== window;
    if (IN_FRAME) {
        var okFrame = false;
        try { okFrame = /\/mng\/chk\/chkmng\/selfCheckConfirm\.do$/.test(location.pathname) && window.parent.__EAP_FRAME__ === 1 && window.parent.location.origin === location.origin; } catch (e) {}
        if (!okFrame) return;
        try { window.parent.__eapFrameAlive = Date.now(); } catch (e) {}   // 목록 화면이 "화면 안 창에서도 이 기능이 돈다"를 앎
        // 사이트 등록 창 코드는 팝업이라 여기고 opener(목록 화면)·close 를 씀 → 화면 안 창에서도 같게 동작하도록
        try { window.opener = window.parent; } catch (e) {}
        try { window.close = function () { try { window.parent.__eapCloseFrame && window.parent.__eapCloseFrame(); } catch (e) {} }; } catch (e) {}
    }
    var VER = "7.9.9";
    // [v7.9] 웹앱·설치 안내 화면: 이 기능이 깔려 있다는 표시만 (웹앱이 [전산 등록 시작]·설치 안내를 고를 때 봄)
    if (location.hostname === 'serfroste.github.io') {
        var mk = function () { var d = document.documentElement; if (!d) return false; d.setAttribute('data-eap-phone', VER); return true; };
        if (!mk()) { var mo0 = new MutationObserver(function () { if (mk()) mo0.disconnect(); }); mo0.observe(document, { childList: true }); }
        return;
    }
    if (location.protocol !== 'https:') return;   // http 화면은 저장소가 따로라 아무것도 안 함
    var LIST_PAGE = /\/mng\/chk\/chkmng\/SelChkElvtrTargetL\.do$/.test(location.pathname);
    var REG_PAGE = LIST_PAGE || /\/mng\/chk\/chkmng\/selfCheckConfirm\.do$/.test(location.pathname);
    var root = document.documentElement;
    if (root && root.getAttribute('data-eap-bridge') === '1') return;   // PC 확장이 있음 → 확장에 맡김

    var OPS = ['task', 'queue', 'done', 'config', 'conns', 'verify'];   // bridge.js 와 같음

    // ---- background.js 에서 그대로 가져옴 (build_userscript.py) ----
    function eapDecode(code) {
        // "EAP1." + base64url(JSON {u: 주소, k: 키, s: 시트 이름})
        var m = String(code || '').match(/EAP1\.[A-Za-z0-9_-]+/);   // 실행 로그 줄을 통째로 붙여넣어도 코드만 골라냄
        if (!m) throw new Error('연결 코드는 EAP1. 로 시작해요');
        var t = m[0];
        var b = t.slice(5).replace(/-/g, '+').replace(/_/g, '/');
        while (b.length % 4) b += '=';
        var bin = atob(b);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        var o = JSON.parse(new TextDecoder('utf-8').decode(bytes));
        if (!o || typeof o.u !== 'string' || typeof o.k !== 'string' || !o.k) throw new Error('연결 코드 안에 주소·키가 없어요');
        // 구글 Apps Script 웹앱 주소만 받음 (127.0.0.1 은 이 PC 안의 시험 서버용)
        if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/(exec|dev)$/.test(o.u) && !/^http:\/\/127\.0\.0\.1:\d+\/[A-Za-z0-9_\/-]*$/.test(o.u)) {
            throw new Error('연결 코드 안 주소가 구글 웹앱 주소가 아니에요');
        }
        return { u: o.u, k: o.k, s: String(o.s || '') };
    }
    
    function eapUrl(base, op, params, key) {
        var q = new URLSearchParams();
        if (op !== 'task') q.set('action', op);
        if (op === 'done' || op === 'verify') { q.set('row', String(params.row || '')); q.set('id', String(params.id || '')); }   // [v7.7] verify
        if (key) q.set('k', key);
        var qs = q.toString();
        return base + (qs ? '?' + qs : '');
    }
    
    function eapConnId(u) {
        var h = 0;
        for (var i = 0; i < u.length; i++) h = (h * 31 + u.charCodeAt(i)) >>> 0;
        return 'c' + h.toString(36);
    }

    // ---------- 저장소 (이 사이트 localStorage — 'EAP_PHONE_' 로 시작) ----------
    function getVal(k, d) {
        try { var v = localStorage.getItem('EAP_PHONE_' + k); return Promise.resolve(v === null ? d : v); }
        catch (e) { return Promise.resolve(d); }
    }
    function setVal(k, v) { try { localStorage.setItem('EAP_PHONE_' + k, String(v)); } catch (e) {} return Promise.resolve(); }
    function getConns() {
        return getVal('CONNS', '[]').then(function (t) {
            var l; try { l = typeof t === 'string' ? JSON.parse(t) : t; } catch (e) { l = []; }
            return Array.isArray(l) ? l.filter(function (c) { return c && c.u && c.k && c.id; }) : [];
        });
    }
    function saveConns(l) { return setVal('CONNS', JSON.stringify(l)); }
    function logErr(area, msg) {
        return getVal('LOG', '[]').then(function (t) {
            var l; try { l = JSON.parse(t); } catch (e) { l = []; }
            if (!Array.isArray(l)) l = [];
            l.push({ t: Date.now(), a: String(area || '').slice(0, 14), m: String(msg || '').slice(0, 300) });
            return setVal('LOG', JSON.stringify(l.slice(-30)));
        });
    }

    // ---------- 시트 부르기 (fetch — background.js eapFetch 와 같은 방식, 90초 넘으면 포기) ----------
    var _fetch = window.fetch.bind(window);   // 사이트가 나중에 fetch 를 바꿔도 처음 것을 씀
    function httpJson(url) {
        return new Promise(function (ok, fail) {
            var done = false;
            var tm = setTimeout(function () { if (!done) { done = true; fail(new Error('시트 답이 너무 늦어요 (90초)')); } }, 90000);
            _fetch(url, { cache: 'no-store', redirect: 'follow', credentials: 'omit' }).then(function (r) {
                return r.text().then(function (text) {
                    if (done) return;
                    done = true; clearTimeout(tm);
                    try { ok(JSON.parse(text)); } catch (e) { fail(new Error('시트 답이 이상해요 (HTTP ' + r.status + ')')); }
                });
            }).catch(function () {
                if (done) return;
                done = true; clearTimeout(tm);
                fail(new Error('시트 웹앱에 연결하지 못했어요 (인터넷 연결 확인)'));
            });
        });
    }

    async function api(op, params) {
        if (OPS.indexOf(op) === -1) return { ok: false, error: '모르는 요청이에요' };
        var conns = await getConns();
        if (op === 'conns') return { ok: true, data: conns.map(function (c) { return { id: c.id, s: c.s || '', people: c.people || '' }; }) };
        var want = params && params.conn ? String(params.conn) : '';
        var conn = want ? conns.filter(function (c) { return c.id === want; })[0] : conns[0];
        if (!conn) return { ok: false, code: 'NOCODE', error: want ? '그 시트 연결 코드가 지워졌어요 — [설정] 확인' : '연결 코드가 없어요 — [설정]에서 점검 시트의 연결 코드를 넣어 주세요' };
        try {
            var data = await httpJson(eapUrl(conn.u, op, params || {}, conn.k));
            if (data && data.ok === false) logErr('시트:' + op, (data.code ? data.code + ' ' : '') + (data.message || '실패') + (conn.s ? ' (' + conn.s + ')' : ''));
            return { ok: true, data: data };
        } catch (e) {
            var msg = String(e && e.message || e);
            logErr('시트:' + op, msg + (conn.s ? ' (' + conn.s + ')' : ''));
            return { ok: false, error: msg };
        }
    }

    // ---------- 페이지(content.js) ↔ 여기 ----------
    window.addEventListener('eap-api-req', function (ev) {
        var req;
        try { req = JSON.parse(String(ev.detail || '')); } catch (e) { return; }
        if (!req || typeof req.id !== 'string' || OPS.indexOf(req.op) === -1) return;
        var params = {};   // bridge.js 와 같은 거르기
        if ((req.op === 'done' || req.op === 'verify') && req.params) params = { row: String(req.params.row == null ? '' : req.params.row), id: String(req.params.id == null ? '' : req.params.id) };
        if (req.params && typeof req.params.conn === 'string' && /^c[0-9a-z]{1,12}$/.test(req.params.conn)) params.conn = req.params.conn;
        api(req.op, params).then(function (res) { answer(req.id, res); }, function (e) { answer(req.id, { ok: false, error: String(e && e.message || e) }); });
    });
    function answer(id, res) {
        window.dispatchEvent(new CustomEvent('eap-api-res', { detail: JSON.stringify({ id: id, res: res }) }));
    }
    window.addEventListener('eap-log-err', function (ev) {
        try { var o = JSON.parse(String(ev.detail || '')); if (o && typeof o.msg === 'string') logErr(o.area || '등록', o.msg); } catch (e) {}
    });
    window.addEventListener('eap-open-options', function () { openSettings(); });
    // [v7.8] 멈춤·끝 알림 (화면이 다른 곳일 때 content.js 가 보냄) — 브라우저 알림을 허용했을 때만 (안드로이드 크롬 계열·아이폰 사파리 탭은 브라우저가 막음)
    window.addEventListener('eap-notify', function (ev) {
        var o; try { o = JSON.parse(String(ev.detail || '')); } catch (e) { return; }
        if (!o) return;
        try { if (window.Notification && Notification.permission === 'granted') new Notification(String(o.title || ''), { body: String(o.body || '') }); } catch (e) {}   // 안드로이드 크롬 계열은 막혀 있음(무시)
    });

    // ---------- [설정] 화면 ----------
    var setHost = null;
    function openSettings() {
        if (setHost) return;
        setHost = document.createElement('div');
        setHost.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.45);display:flex;align-items:flex-start;justify-content:center;overflow:auto';
        var sr = setHost.attachShadow({ mode: 'closed' });
        sr.innerHTML = '<style>' +
            '.b{font:15px/1.45 -apple-system,"Malgun Gothic",sans-serif;background:#fff;color:#111827;margin:24px 12px;padding:16px;border-radius:14px;width:min(440px,calc(100vw - 24px));box-sizing:border-box}' +
            'h2{font-size:17px;margin:0 0 10px}.c{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border:1px solid #e5e7eb;border-radius:10px;margin:6px 0}' +
            'input{width:100%;box-sizing:border-box;font-size:16px;padding:10px;border:1px solid #cbd5e1;border-radius:10px;margin:8px 0}' +
            'button{font:inherit;border:0;border-radius:10px;padding:10px 14px;background:#e5e7eb;color:#111827}.p{background:#2563eb;color:#fff}.d{background:#fee2e2;color:#b91c1c;padding:6px 10px;font-size:13px}' +
            '.m{font-size:13px;color:#4b5563;margin:6px 0}.e{font-size:13px;color:#b91c1c}.o{font-size:13px;color:#15803d}.row{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}' +
            '.lg{font-size:12px;color:#6b7280;max-height:160px;overflow:auto;white-space:pre-wrap;margin-top:6px}' +
            '</style><div class="b"><h2>Elevator Auto Pro (폰) 설정</h2>' +
            '<div class="m">연결된 점검 시트</div><div id="list"></div>' +
            '<div class="m" style="margin-top:12px">새 시트 연결: 점검 시트 숨김 탭 \'확장연결\'의 연결 코드(EAP1.…)를 붙여넣고 [연결]</div>' +
            '<input id="code" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="연결 코드 붙여넣기">' +
            '<div id="msg" class="m"></div>' +
            '<div class="row"><button id="add" class="p">연결</button><button id="close">닫기</button></div>' +
            '<div class="m" style="margin-top:12px">등록 창(팝업): <span id="tapst"></span></div>' +
            '<div class="row" style="justify-content:flex-start;flex-wrap:wrap"><button id="tapreset">팝업 자동 열기 다시 시도</button><button id="notif">알림 켜기</button></div>' +
            '<details style="margin-top:12px"><summary class="m">최근 오류 기록</summary><div id="log" class="lg"></div></details></div>';
        var $ = function (id) { return sr.getElementById(id); };
        var changed = false;
        function showList() {
            getConns().then(function (l) {
                var box = $('list'); box.textContent = '';
                if (!l.length) { var n = document.createElement('div'); n.className = 'e'; n.textContent = '아직 없어요 — 아래에 연결 코드를 넣어 주세요'; box.appendChild(n); }
                l.forEach(function (c) {
                    var d = document.createElement('div'); d.className = 'c';
                    var t = document.createElement('span'); t.textContent = (c.s || '(이름 없음)') + (c.people ? ' · ' + c.people : '');
                    var x = document.createElement('button'); x.className = 'd'; x.textContent = '지우기';
                    x.onclick = function () { getConns().then(function (all) { return saveConns(all.filter(function (y) { return y.id !== c.id; })); }).then(function () { changed = true; showList(); }); };
                    d.appendChild(t); d.appendChild(x); box.appendChild(d);
                });
            });
            getVal('LOG', '[]').then(function (t) {
                var l; try { l = JSON.parse(t); } catch (e) { l = []; }
                $('log').textContent = (Array.isArray(l) && l.length) ? l.slice().reverse().map(function (x) {
                    var d = new Date(x.t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' [' + x.a + '] ' + x.m;
                }).join('\n') : '없음';
            });
        }
        function showTap() {
            var t = '', f = ''; try { t = localStorage.getItem('EAP_TAP_FIRST'); f = localStorage.getItem('EAP_FRAME_OFF'); } catch (e) {}
            $('tapst').textContent = f !== '1' ? '이 화면 안에서 열림 (새 탭·팝업 없음)'
                : t === '1' ? '이 폰은 화면 안 창이 안 돼서 [▶ 등록 창 열기]를 한 번씩 눌러서 엶' : '이 폰은 화면 안 창이 안 돼서 팝업으로 엶 (막히면 [▶ 등록 창 열기])';
        }
        $('tapreset').textContent = '화면 안 창 다시 시도';
        $('tapreset').onclick = function () { try { localStorage.removeItem('EAP_TAP_FIRST'); localStorage.removeItem('EAP_FRAME_OFF'); } catch (e) {} showTap(); };
        $('notif').onclick = function () {   // 브라우저 알림 허용 (사파리 탭·안드로이드 크롬 계열은 안 될 수 있음)
            var m = $('msg');
            try {
                if (!window.Notification) { m.className = 'e'; m.textContent = '이 브라우저는 탭 알림이 없어요 — 대신 진동·탭 제목으로 알려요'; return; }
                Promise.resolve(Notification.requestPermission()).then(function (p) { m.className = p === 'granted' ? 'o' : 'e'; m.textContent = p === 'granted' ? '알림 허용됨' : '알림이 허용되지 않았어요 (' + p + ')'; });
            } catch (e) { m.className = 'e'; m.textContent = '알림을 켤 수 없어요: ' + (e && e.message || e); }
        };
        showTap();
        $('add').onclick = async function () {
            var msg = $('msg'), code = $('code').value;
            msg.className = 'm'; msg.textContent = '확인하는 중...';
            var c;
            try { c = eapDecode(code); } catch (e) { msg.className = 'e'; msg.textContent = e.message; return; }
            try {
                var d = await httpJson(eapUrl(c.u, 'config', {}, c.k));
                if (!(d && d.ok && d.inspectors)) { msg.className = 'e'; msg.textContent = d && d.code === 'KEY' ? (d.message || '시트가 이 코드를 받지 않아요') : '시트가 설정을 안 줘요 — 시트 스크립트 버전 확인'; return; }
                var id = eapConnId(c.u);
                var l = (await getConns()).filter(function (x) { return x.id !== id; });
                l.push({ id: id, u: c.u, k: c.k, s: String(d.sheet || c.s || ''), people: Object.keys(d.inspectors || {}).join('·'), savedAt: Date.now() });
                await saveConns(l);
                $('code').value = '';
                changed = true;
                msg.className = 'o'; msg.textContent = (d.sheet || c.s || '시트') + ' 에 연결했어요';
                showList();
            } catch (e) { msg.className = 'e'; msg.textContent = '시트에 연결하지 못했어요: ' + (e && e.message || e); }
        };
        $('close').onclick = function () {
            setHost.remove(); setHost = null;
            if (changed) location.reload();   // 대기 창이 새 연결로 다시 받음
        };
        (document.body || document.documentElement).appendChild(setHost);
        showList();
    }

    // ---------- 준비 표시 → 이 파일 바로 뒤에 붙은 content.js 가 이걸 보고 시작 ----------
    function mark() {
        var de = document.documentElement;
        if (!de) return false;
        de.setAttribute('data-eap-bridge', '1');   // content.js 가 "연결 준비됨"으로 봄 (bridge.js 와 같음)
        de.setAttribute('data-eap-phone', VER);
        return true;
    }

    // ============================================================
    // [v7.9] 웹앱에서 넘어온 요청 (#eapgo=…) — 위 머리말 참고
    // ============================================================
    var EXEC = 'https://script.google.com/macros/s/AKfycbwjPx44uU-6BuhVuNfHBXnQRA2SEkz-ePhrXpbUORJK-MNlKiF8UC6MKGrLXP-Q4v6G/exec';   // 폰 웹앱 서버 (공개 주소 — 키 아님)
    var K_INTENT = 'EAP_PHONE_INTENT', INTENT_MS = 30 * 60000;   // 로그인(문자 인증 포함)이 오래 걸려도 이어 가게
    function intentGet() {
        try { var v = JSON.parse(sessionStorage.getItem(K_INTENT) || 'null'); return v && v.at && Date.now() - v.at < INTENT_MS ? v : null; } catch (e) { return null; }
    }
    function intentSet(v) { try { if (v) sessionStorage.setItem(K_INTENT, JSON.stringify(v)); else sessionStorage.removeItem(K_INTENT); } catch (e) {} }
    function readHash() {
        var h = String(location.hash || '');
        if (!/^#(?:.*&)?eapgo=/.test(h)) return null;
        var q = {};
        h.slice(1).split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) { try { q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); } catch (e) {} } });
        try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}   // 주소에서 바로 지움
        return { m: q.m === 'auto' ? 'auto' : 'manual', d: /^\d{4}-\d{2}-\d{2}$/.test(q.d || '') ? q.d : '',
                 p: /^[A-Za-z0-9]{16,64}$/.test(q.p || '') ? q.p : '', at: Date.now(), nav: 0 };
    }
    // 웹앱 [전산에서 새로 받기] 요청 (#eapcal=1) — 등록 요청(eapgo)과 따로 두어 등록이 시작되는 일이 없게
    var K_CAL = 'EAP_PHONE_CAL';
    function calSet(v) { try { if (v) sessionStorage.setItem(K_CAL, JSON.stringify(v)); else sessionStorage.removeItem(K_CAL); } catch (e) {} }
    function calGet() {
        try { var v = JSON.parse(sessionStorage.getItem(K_CAL) || 'null'); return v && v.at && Date.now() - v.at < INTENT_MS ? v : null; } catch (e) { return null; }
    }
    function calHash() {
        var h = String(location.hash || '');
        if (!/^#eapcal=1(?:&|$)/.test(h)) return false;
        var m = /[&]p=([A-Za-z0-9]{16,64})(?:&|$)/.exec(h);
        try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}   // 주소에서 바로 지움
        intentSet(null);
        calSet({ p: m ? m[1] : '', at: Date.now() });
        return true;
    }
    function postExec(fn, args, wait) {
        return new Promise(function (ok, fail) {
            var done = false, body = JSON.stringify({ fn: fn, args: args });
            var tm = setTimeout(function () { if (!done) { done = true; fail(new Error('웹앱 답이 너무 늦어요')); } }, wait || 30000);
            _fetch(EXEC, { method: 'POST', redirect: 'follow', credentials: 'omit', cache: 'no-store',
                           headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body,
                           keepalive: unescape(encodeURIComponent(body)).length < 60000 })   // 보내는 중에 화면을 닫아도 끝까지 감 (브라우저 한도 64KB)
                .then(function (r) { return r.text(); })
                .then(function (t) { if (done) return; done = true; clearTimeout(tm); try { ok(JSON.parse(t)); } catch (e) { fail(new Error('웹앱 답이 이상해요')); } },
                      function () { if (done) return; done = true; clearTimeout(tm); fail(new Error('웹앱에 연결하지 못했어요 (인터넷 연결 확인)')); });
        });
    }
    // 연결표 → 그 조 연결 코드 → 시트가 받아 주는지 확인 → 저장 (설정 화면 [연결]과 같은 저장 모양)
    async function pair(token) {
        var j = await postExec('__eapPair', [token]);
        if (!(j && j.ok && j.data && j.data.code)) throw new Error((j && j.error) || '연결표가 맞지 않아요');
        var c = eapDecode(j.data.code);
        var d = await httpJson(eapUrl(c.u, 'config', {}, c.k));
        if (!(d && d.ok && d.inspectors)) throw new Error(d && d.code === 'KEY' ? '시트가 연결 코드를 받지 않아요' : '시트가 설정을 안 줘요');
        var id = eapConnId(c.u);
        var l = (await getConns()).filter(function (x) { return x.id !== id; });
        l.push({ id: id, u: c.u, k: c.k, s: String(d.sheet || c.s || ''), people: Object.keys(d.inspectors || {}).join('·'), savedAt: Date.now() });
        await saveConns(l);
        return String(d.sheet || c.s || '점검 시트');
    }
    // 화면 맨 위 알림 띠 (닫기 가능)
    var barHost = null;
    function banner(msg, kind) {
        try {
            if (!document.body) return;
            if (!barHost) {
                barHost = document.createElement('div');
                barHost.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483646';
                barHost.attachShadow({ mode: 'open' }).innerHTML = '<style>div{font:15px/1.4 sans-serif;padding:10px 40px 10px 12px;color:#fff;background:#1d4ed8;box-shadow:0 2px 8px #0004}' +
                    'div.ok{background:#15803d}div.err{background:#b91c1c}b{position:absolute;right:10px;top:8px;font-size:20px;cursor:pointer}</style><div id="t"></div><b id="x">×</b>';
                barHost.shadowRoot.getElementById('x').onclick = function () { barHost.remove(); barHost = null; };
                document.body.appendChild(barHost);
            }
            var t = barHost.shadowRoot.getElementById('t');
            t.className = kind || ''; t.textContent = 'Elevator Auto Pro · ' + msg;
        } catch (e) {}
    }
    function domReady() { return new Promise(function (ok) { if (document.readyState !== 'loading') ok(); else document.addEventListener('DOMContentLoaded', function () { ok(); }); }); }
    // 이 사이트가 연 작은 창(본인인증 등)은 요청까지 복사돼 열림 → 거기서는 화면을 옮기지 않음 (웹앱이 연 탭은 해당 없음)
    var POPUP = false;
    try { POPUP = !IN_FRAME && !!window.opener && window.opener.location.origin === location.origin; } catch (e) {}
    // 로그인하는 중인 화면 (간편인증은 ?tx=… 가 붙은 화면이 로그인을 마저 끝냄 → 그 전에 옮기면 로그인이 안 됨)
    var LOGIN_PAGE = /^\/(wini|oidc)\/|^\/opn\/login\//i.test(location.pathname) || /[?&]tx=/.test(location.search);
    // 'in' 로그인됨 · 'out' [로그인] 버튼이 보임 · '' 모름 (첫 화면 /opn 과 업무 화면 /mng 은 로그아웃 버튼 모양이 다름)
    function loginState() {
        if (document.querySelector('a[href*="LogoutProc"],[onclick*="doLogout"],a[href*="doLogout"]')) return 'in';
        return document.querySelector('a.ico_login,[onclick*="gnbLogin"]') ? 'out' : '';
    }
    // 로그인 화면을 지나감 → 기억해 두면, 그다음 어느 화면에 도착하든 이어 감
    function sawLogin(it, save) { it.seen = 1; it.at = Date.now(); save(it); }
    // 로그인 뒤 도착한 화면에서 업무 첫 화면으로 가도 되는지. 버튼으로 알 수 없어도 방금 로그인 화면을 지났으면 가 봄 (두 번까지 — 로그인이 안 됐으면 로그인 화면이 다시 나올 뿐)
    function mayGo(it) {
        if (loginState() === 'in') return true;
        if (!it.seen || (it.back || 0) >= 2) return false;
        it.back = (it.back || 0) + 1;
        return true;
    }
    // 로그인 안 된 화면 → 안내 · 로그인된 다른 화면 → 등록관리 메뉴 (사이트 메뉴 함수 그대로 = wccPrm 도 사이트가 붙임)
    function goRegister(it) {
        if (LOGIN_PAGE) { sawLogin(it, intentSet); banner('로그인하면 바로 자체점검 등록 화면으로 넘어가요'); return; }
        var link = document.querySelector('a[onclick*="SelChkElvtrTargetL"]');
        if (!link && !mayGo(it)) { banner('로그인하면 바로 자체점검 등록 화면으로 넘어가요'); return; }
        if (it.nav >= 4) { banner('등록 화면으로 자동으로 못 갔어요 — 메뉴에서 [승강기 자체점검 등록관리]를 눌러 주세요', 'err'); return; }
        it.nav++; intentSet(it);
        banner('자체점검 등록 화면으로 가는 중...');
        if (link) link.click(); else location.href = '/mng/MainPage.do';
    }
    if (!IN_FRAME) calHash();
    if (!IN_FRAME && /^\/wini\/login\//i.test(location.pathname)) domReady().then(function () {
        [['userId', 'username'], ['userPwd', 'current-password'], ['checkKey', 'one-time-code']].forEach(function (x) {
            var n = document.getElementById(x[0]);
            if (n) { n.setAttribute('autocomplete', x[1]); if (x[0] === 'checkKey') n.setAttribute('inputmode', 'numeric'); }
        });
        var c = calGet();
        if (c) { sawLogin(c, calSet); banner('로그인하면 바로 검사일정을 받아요'); }
    });
    // [전산에서 새로 받기] 로 왔는데 로그인 뒤 첫 화면(/opn 등)에 도착함 → 받을 수 있는 업무 화면으로
    else if (!IN_FRAME && !POPUP && !LOGIN_PAGE && !/^\/mng\//.test(location.pathname) && calGet()) domReady().then(function () {
        var c = calGet();
        if (c && mayGo(c)) { calSet(c); location.href = '/mng/MainPage.do'; }
    });
    var intent = IN_FRAME ? null : readHash();
    if (intent) intentSet(intent); else if (!IN_FRAME && !POPUP) intent = intentGet();
    if (intent && LIST_PAGE && !intent.p) {   // 등록관리 화면 → content.js 가 대기 목록을 받은 뒤 처리 (한 번만)
        window.__EAP_INTENT__ = { m: intent.m, d: intent.d, at: Date.now() };   // 여기 온 때부터 셈 (로그인에 걸린 시간은 빼고)
        intentSet(null);
    } else if (intent && !(REG_PAGE && !LIST_PAGE)) {
        (async function () {
            await domReady();
            if (LOGIN_PAGE) sawLogin(intent, intentSet);   // 연결하는 사이 로그인을 눌러 화면이 넘어가도 기억하게 먼저
            if (intent.p) {   // 처음 쓰는 폰: 연결표로 연결 (실패하면 다음 화면에서 한 번 더 — 연결표는 10분 동안 됨)
                banner('점검 시트와 연결하는 중...');
                try {
                    var nm = await pair(intent.p);
                    intent.p = ''; intentSet(intent);
                    banner(nm + ' 에 연결했어요', 'ok');
                } catch (e) {
                    logErr('연결표', e && e.message);
                    var dead = /맞지 않아요|받지 않아요/.test(String(e && e.message));
                    if (dead && (await getConns()).length) {   // 전에 연결해 둔 폰이면 그 연결로 계속
                        intent.p = ''; intentSet(intent);
                        if (LIST_PAGE) location.reload(); else goRegister(intent);
                        return;
                    }
                    banner('시트 연결 실패: ' + (e && e.message) + ' — 웹앱에서 [전산 등록 시작]을 다시 눌러 주세요', 'err');
                    if (dead) { intent.p = ''; intentSet(intent); }
                    return;
                }
                if (LIST_PAGE) { location.reload(); return; }   // 대기 창이 새 연결로 다시 받음
            }
            goRegister(intent);
        })();
    }

    // 검사일정 같이 받기 (아래 schedRun) — 로그인한 뒤의 모든 화면에서. 열어 둔 동안에는 1분마다 받을 차례인지 봄 (30분 넘게 손대지 않은 화면은 쉼)
    var SCHED_WAIT = 8000, SCHED_SOON = 300, SCHED_ASK_GAP = 10 * 60000, SCHED_TICK = 60000, SCHED_IDLE = 30 * 60000, schedUsed = Date.now(), SCHED_JOB_MS = 30 * 60000, SCHED_DEF_MAX = 10, K_SCHED = 'EAP_PHONE_SCHED_JOB';
    if (/^\/mng\//.test(location.pathname) && (LIST_PAGE || !REG_PAGE) && !IN_FRAME) {
        ['pointerdown', 'touchstart', 'keydown'].forEach(function (k) { window.addEventListener(k, function () { schedUsed = Date.now(); }, { passive: true, capture: true }); });
        setTimeout(function tick(again) {
            var on = document.visibilityState !== 'hidden' && Date.now() - schedUsed < SCHED_IDLE;
            (on ? (calGet() ? calRun(again === true) : schedRun(again === true)) : Promise.resolve()).catch(function (e) { logErr('검사일정', e && e.message); })
                .then(function () { setTimeout(function () { tick(true); }, SCHED_TICK); });
        }, calGet() ? SCHED_SOON : SCHED_WAIT);   // 받으려고 연 화면이면 바로
    }

    if (!REG_PAGE) return;   // 등록관리·등록 창이 아니면 대기 창(content.js)은 안 띄움
    if (LIST_PAGE && !IN_FRAME) setupFrame();

    // ============================================================
    // 검사일정 같이 받기 — 전산 등록하러 로그인한 김에 뒤에서 조용히 (안내 창 없음 · 실패해도 등록에는 영향 없음)
    //   1) 웹앱 서버에 "받을 차례인지" 물음 (PC 나 다른 폰이 최근 받았으면 여기서 끝 — 사이트를 조회하지 않음)
    //   2) 사이트 '검사일정 캘린더' 자료를 받음 (PC 확장 fastjob.js 와 같은 코드) — 등록 중에는 한 번에 하나씩 쉬어 가며
    //   3) 우리 시트에 있는 승강기 것만 웹앱 서버로 보냄 → 서버가 모든 조 시트에 나눠 저장
    //   · 받는 도중 화면이 새로 열리면 이 탭 저장소에 둔 날짜부터 이어 받음 (필요한 칸만 둠 · 사이트 열쇠와 업체 코드는 두지 않음)
    //   · 전부 받았을 때만 보냄 (일부만 보내면 시트의 지난 일정이 지워짐)
    // ============================================================
    function schedBusy() {   // 등록 창이 열려 있거나 대기열이 도는 중
        try { if (document.querySelector('[data-eap-frame]')) return true; } catch (e) {}
        try { return (JSON.parse(sessionStorage.getItem('EAP_RUN') || 'null') || {}).state === 'running'; } catch (e) { return false; }
    }
    // 웹앱 [전산에서 새로 받기]로 연 화면 — 진행과 결과를 띠로 보여 줌
    async function calRun(again) {
        await domReady();
        var w = calGet(), r = null, back = ' — 웹앱으로 돌아가면 보여요';
        var link = async function () { var p = w.p; w.p = ''; banner('점검 시트와 연결하는 중...'); await pair(p); calSet(w); };
        try {
            if (!(await getConns()).length) {
                if (!w.p) { calSet(null); banner('이 폰이 아직 점검 시트와 연결되지 않았어요 — 웹앱에서 [전산에서 새로 받기]를 다시 눌러 주세요', 'err'); return; }
                await link();
            }
            banner('검사일정을 받는 중이에요 — 잠깐만 이 화면을 열어 두세요');
            var o = { saved: function (d) { calSet(null); banner('검사일정을 새로 받았어요 (' + (d.names || []).join('·') + ')' + (d.failed ? ' · ' + d.failed + '개 조는 못 넣었어요' : '') + back, d.failed ? 'err' : 'ok'); } };
            r = await schedRun(again, o);
            if (r && r.s === 'key' && w.p) { await link(); r = await schedRun(again, o); }   // 예전 연결 코드가 바뀐 폰
        } catch (e) {
            logErr('검사일정', e && e.message);
            if (calGet()) { calSet(null); banner('검사일정을 못 받았어요: ' + (e && e.message) + ' — 웹앱에서 다시 눌러 주세요', 'err'); }
            return;
        }
        var s = r && r.s;
        if (s === 'saved') return;
        if (s === 'login') { banner('로그인이 필요해요 — 로그인하면 바로 받아요'); return; }   // 요청은 남겨 둠
        calSet(null);
        if (s === 'fresh') { var min = Math.max(0, Math.round((SCHED_ASK_GAP - r.wait) / 60000)); banner((min ? min + '분 전에' : '방금') + ' 받은 최신 일정이 이미 있어요' + back, 'ok'); }
        else if (s === 'busy') banner('다른 폰이나 PC 가 지금 받는 중이에요 — 1분쯤 뒤 웹앱에서 보여요', 'ok');
        else banner('점검 시트가 이 폰의 연결을 받지 않아요 — 웹앱에서 [전산에서 새로 받기]를 다시 눌러 주세요', 'err');
    }
    // again = 열어 둔 화면에서 다시 → 그 사이 로그아웃됐을 수 있어서 로그인을 새로 확인
    // want = 사람이 눌러서 받는 것 → 이 폰의 쉬는 시간은 건너뜀 (모든 조가 10분 안에 받았으면 쉬는 서버 규칙은 그대로)
    async function schedRun(again, want) {
        var conns = await getConns();
        if (!conns.length) return;
        var J = null, ctx = null;
        try { J = JSON.parse(sessionStorage.getItem(K_SCHED) || 'null'); } catch (e) {}
        if (!J || !J.ids || !J.got || !(Date.now() - J.at < SCHED_JOB_MS) || J.tries >= 3) {
            J = null; sessionStorage.removeItem(K_SCHED);
            if (!want && Date.now() - Number(await getVal('SCHED_ASK', 0)) < SCHED_ASK_GAP) return;
            ctx = await schedSite({ ids: [], got: {} }).ctx(again);   // 로그인된 것을 먼저 확인 (차례만 잡아 두고 못 받는 일이 없게)
            if (!ctx) return { s: 'login' };
            await setVal('SCHED_ASK', Date.now());
            for (var i = 0; i < conns.length && !J; i++) {
                var a = await postExec('__eapSchedAsk', [conns[i].k]);
                if (a && a.ok && a.data) { if (!a.data.due) { await setVal('SCHED_ASK', Date.now() - SCHED_ASK_GAP + Math.max(60000, Number(a.data.wait) || SCHED_ASK_GAP)); return { s: a.data.busy ? 'busy' : 'fresh', wait: Number(a.data.wait) || 0 }; } J = { at: Date.now(), c: conns[i].id, ids: a.data.ids || [], got: {}, tries: 0 }; }
            }
            if (!J) return { s: 'key' };
        }
        var conn = conns.filter(function (c) { return c.id === J.c; })[0];
        if (!conn) return { s: 'key' };
        J.tries++;
        var F = schedSite(J);
        ctx = ctx || await F.ctx(again);
        if (!ctx) return { s: 'login' };
        ctx.raw = J.raw = J.raw || {};   // 날짜별로 받은 줄 수 (이어 받을 때도 기억)
        var got = await F.collect(ctx);
        if (!got.rows.length) throw new Error('받은 일정이 없어요');
        var r = await postExec('__eapSchedSave', [conn.k, { rows: got.rows, full: got.full === true, short: got.short, plan: got.plan, raw: got.raw }], 150000);
        sessionStorage.removeItem(K_SCHED);
        if (!(r && r.ok && r.data)) throw new Error((r && r.error) || '저장하지 못했어요');
        if (want && want.saved) want.saved(r.data);
        // 곧 검사받을 승강기의 지적 내용 (시정권고 글까지) — 이번에 관리번호를 알게 된 것만 조금씩
        var list = (r.data.defs || []).filter(function (d) { return got.mg[d.id]; }).slice(0, SCHED_DEF_MAX), out = [];
        for (var n = 0; n < list.length; n++) {
            try {
                var d = await F.def(ctx, list[n], got.mg[list[n].id]);
                if (d.status === 'ok' || d.status === 'none') { d.t = list[n].t; d.items = d.items.slice(0, 30); out.push(d); }
            } catch (e) {}   // 못 읽은 것은 안 보냄 → 다음에 다시
        }
        if (out.length) await postExec('__eapDefSave', [conn.k, { results: out }], 90000);
        return { s: 'saved' };
    }
    function schedSite(J) {
        var fetch = _fetch, chain = Promise.resolve(), mine = {};
        J.ids.forEach(function (id) { mine[id] = 1; });
        // ---- fastjob.js 에서 그대로 가져옴 (build_userscript.py) ----
        var FJ_URL = 'https://data.koelsa.or.kr/opensql/opensql';
        function fjSleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
        
        function fjStr(v, n) { return String(v === undefined || v === null ? '' : v).replace(/<[^>]*>/g, ' ').replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
        
        function fjKstToday() { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }); }
        
        async function fjCallRaw(ctx, svc, cond) {
            var lastErr = null;
            for (var t = 0; t < 2; t++) {
                try {
                    var r = await fetch(FJ_URL, {
                        method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json; charset=utf-8' },
                        body: JSON.stringify({ Cmd: 'E', AuthToken: ctx.token, SvcID: svc, ds_cond: cond, person_no: '' })
                    });
                    if (!r.ok) throw new Error('데이터 서버 HTTP ' + r.status);
                    var j = await r.json();
                    if (String(j.ErrorCode) !== '0') throw new Error('데이터 서버 오류 ' + fjStr(j.ErrorCode, 8) + ' ' + fjStr(j.ErrorMsg, 40));
                    if (svc === 'ElvtrSch6') (ctx.raw = ctx.raw || {})[cond.sch_dd] = Array.isArray(j.ds_list) ? j.ds_list.length : 0;   // 그날 받은 줄 수 → 건수와 견줌
                    return Array.isArray(j.ds_list) ? j.ds_list : [];
                } catch (e) { lastErr = e; await fjSleep(600); }
            }
            throw lastErr;
        }
        
        async function fjCollectCal(ctx) {
            var t0 = Date.now();
            var today = fjKstToday(), y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
            var dates = [], months = [], plan = {};   // plan = 날짜별 건수
            for (var k = 0; k <= 3; k++) {   // 이번 달 + 다음 3달
                var yy = y + Math.floor((m - 1 + k) / 12), mm = ((m - 1 + k) % 12) + 1;
                var ym = String(yy) + (mm < 10 ? '0' : '') + mm;
                months.push(ym);
                var L = await fjCall(ctx, 'ElvtrSch5', { mnt_cp: ctx.companyCd, schFixDiv: '', sch_mm: (mm < 10 ? '0' : '') + mm, sch_yy: String(yy) });
                L.forEach(function (x) { var d = String(x.ASIGN_DE || ''); if (!/^\d{8}$/.test(d) || !(Number(x.PLAN_CNT) > 0)) return; if (dates.indexOf(d) === -1) dates.push(d); plan[d] = (plan[d] || 0) + Number(x.PLAN_CNT); });
            }
            dates.sort();
            var rows = [], mg = {};
            var lists = await fjPool(dates, 4, function (d) { return fjCall(ctx, 'ElvtrSch6', { companyCd: ctx.companyCd, schFixDiv: '', sch_dd: d }); });
            lists.forEach(function (L) {
                (L || []).forEach(function (x) {
                    var id = fjStr(x.UNIQUE_NO, 7), de = fjStr(x.ASIGN_DE, 8);
                    if (!/^\d{7}$/.test(id) || !/^\d{8}$/.test(de)) return;
                    var tm = fjStr(x.ARRIVAL_TIME, 5);
                    rows.push({ id: id, date: de.slice(0, 4) + '-' + de.slice(4, 6) + '-' + de.slice(6, 8), time: /^\d{1,2}:\d{2}$/.test(tm) ? ('0' + tm).slice(-5) : '',
                                kind: fjStr(x.INSPCT_KIND_CD, 10), inst: fjStr(x.INSPCT_INSTT_CD, 30), bld: fjStr(x.BULD_NM, 40), fix: fjStr(x.SCH_FIX_DIV, 6) });
                    var a = [fjStr(x.BULD_MGT_NO1, 3), fjStr(x.BULD_MGT_NO2, 4), fjStr(x.ELVTR_MGT_NO1, 3), fjStr(x.ELVTR_MGT_NO2, 5)];
                    if (/^\d{3}$/.test(a[0]) && /^\d{4}$/.test(a[1]) && /^\d{3}$/.test(a[2]) && /^\d{5}$/.test(a[3])) mg[id] = a;
                });
            });
            // 건수보다 적게 받은 날 = 목록이 잘렸을 수 있음 → 그날 일정은 '없어졌다'고 보지 않게 알려 줌
            var raw = ctx.raw || {}, nPlan = 0, nRaw = 0, short = [];
            dates.forEach(function (d) { nPlan += plan[d]; nRaw += raw[d] || 0; if (!((raw[d] || 0) >= plan[d])) short.push(d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8)); });
            return { rows: rows, full: true, short: short, plan: nPlan, raw: nRaw, dates: dates.length, months: months, mg: mg, secs: Math.round((Date.now() - t0) / 1000) };
        }
        
        async function fjOneDef(ctx, t, mg) {
            var r = { id: t.id, date: t.date, result: t.result || '', inst: '', status: 'fail', items: [] };
            var cond = { buld_mgt_no1: mg[0], buld_mgt_no2: mg[1], elevatorNo: t.id, elvtrMgtNo1: mg[2], elvtrMgtNo2: mg[3], elvtr_mgt_no1: mg[2], elvtr_mgt_no2: mg[3], nationFlag: '1' };
            var hist = await fjCall(ctx, 'inspctHist', cond);
            var rows = hist.filter(function (x) { return fjStr(x.INSPCT_DT, 10) === t.date; });
            // [v7.6] 현장시정 합격: 사이트 자료에서 합격 + 결과코드 30(또는 조건구분 02) = 부적합을 현장에서 바로 고친 합격
            //        (깨끗한 합격은 결과코드 10 — 시정권고만 있음 → 읽지 않고 '없음'). ADVICE_CNT 가 0 인 현장시정 합격도 있어서 코드로 봄
            var siteFix = function (x) { return String(x.INSPCT_RESULT_CD) === '30' || String(x.CNDL_RESULT_DIV) === '02'; };
            var isPass = /^합격/.test(t.result || '');
            var row = isPass ? rows.filter(siteFix)[0]
                             : rows.filter(function (x) { return Number(x.ADVICE_CNT) > 0 || siteFix(x); })[0];
            if (!row) { r.status = 'none'; return r; }
            r.inst = fjStr(row.INSPCT_INSTT, 30);
            var f = await fjCall(ctx, 'inspctFail', { elvtr_mgt_no1: mg[2], elvtr_mgt_no2: mg[3], inspct_instt_cd: row.INSPCT_INSTT_CD, inspct_odr: row.INSPCT_ODR, recptn_de: row.RECPTN_DE, recptn_no: row.RECPTN_NO });
            r.items = f.map(function (x) { return { kind: fjStr(x.DISP_WORDS || x.DISP_GUBUN, 10), desc: fjStr(x.FAIL_DESC, 200), opinion: fjStr(x.FAIL_DESC_INSPECTOR, 200) }; }).filter(function (x) { return x.desc; });
            r.status = r.items.length ? 'ok' : 'none';
            return r;
        }
        var KEEP = { ElvtrSch5: ['ASIGN_DE', 'PLAN_CNT'],
                     ElvtrSch6: ['UNIQUE_NO', 'ASIGN_DE', 'ARRIVAL_TIME', 'INSPCT_KIND_CD', 'INSPCT_INSTT_CD', 'BULD_NM', 'SCH_FIX_DIV', 'BULD_MGT_NO1', 'BULD_MGT_NO2', 'ELVTR_MGT_NO1', 'ELVTR_MGT_NO2'] };
        async function fjCall(ctx, svc, cond) {
            var keep = KEEP[svc], key = svc + '|' + (cond.sch_dd || cond.sch_yy + cond.sch_mm);
            if (keep && J.got[key]) return J.got[key];
            if (schedBusy()) { var p = chain.then(function () { return fjSleep(800); }); chain = p; await p; }
            var L = await fjCallRaw(ctx, svc, cond);
            if (!keep) return L;
            if (svc === 'ElvtrSch6') L = L.filter(function (x) { return mine[fjStr(x.UNIQUE_NO, 7)]; });
            L = L.map(function (x) { var o = {}; keep.forEach(function (k) { if (x[k] !== undefined && x[k] !== null) o[k] = x[k]; }); return o; });
            J.got[key] = L;
            try { sessionStorage.setItem(K_SCHED, JSON.stringify(J)); } catch (e) {}
            return L;
        }
        async function fjPool(items, n, fn) {   // 폰은 한 번에 두 개까지만
            var out = new Array(items.length), next = 0;
            async function lane() { while (next < items.length) { var i = next++; out[i] = await fn(items[i], i); } }
            await Promise.all([lane(), lane()]);
            return out;
        }
        return {
            // 사이트 공개 스크립트의 데이터 열쇠와 화면의 유지관리업체 코드 — 이번에만 쓰고 저장하거나 보내지 않음
            ctx: async function (again) {
                var js = await (await fetch('/js/elev/fsp.js', { credentials: 'same-origin' })).text();
                var tk = (js.match(/AuthToken\s*:\s*"([0-9a-f]+)"/) || [])[1];
                var el = again ? null : document.getElementById('companyCd'), cc = el ? String(el.value || '') : '';
                if (!/^\d{9}$/.test(cc)) {
                    var h = await (await fetch('/mng/MainPage.do', { credentials: 'same-origin' })).text();
                    cc = (h.match(/id="companyCd"[^>]*value='(\d{9})'/) || [])[1] || '';
                }
                return tk && cc ? { token: tk, companyCd: cc } : null;
            },
            collect: fjCollectCal, def: fjOneDef
        };
    }

    // ============================================================
    // 등록 창을 새 탭(팝업) 대신 이 화면 안 창(iframe)으로 — 폰 브라우저는 사람이 누르지 않은 순간의 팝업을 막고,
    //   새 탭으로 가면 목록 화면이 뒤로 가서 멈추기 쉬움. 국가승강기정보센터는 같은 사이트 안 창을 허용함(X-Frame-Options SAMEORIGIN)
    //   · 사이트가 window.open(주소, 이름) 으로 열든, 이름만 연 뒤 form 을 그 이름으로 보내든 같은 이름의 안 창이 받음
    //   · 안 창에서 이 기능이 안 돌면(그런 유저스크립트 앱) 이 폰은 예전 팝업 방식으로 바꿈 (EAP_FRAME_OFF)
    // ============================================================
    function setupFrame() {
        var frameOff = function () { try { return localStorage.getItem('EAP_FRAME_OFF') === '1'; } catch (e) { return true; } };
        window.__EAP_FRAME__ = 1;
        var _open = window.open;
        var host = null, ifr = null;
        window.__eapCloseFrame = function () {
            if (!host) return;
            // 안 창을 없애기 전에 '창 닫힘'을 알림 (등록 창 쪽이 등록 안 됨/됨을 목록에 알리는 신호)
            try { var w = ifr && ifr.contentWindow; if (w) w.dispatchEvent(new Event('pagehide')); } catch (e) {}
            host.remove(); host = null; ifr = null;
            try { document.documentElement.style.overflow = ''; } catch (e) {}
        };
        window.open = function (url, name) {
            if (frameOff()) return _open.apply(window, arguments);
            var u = url == null ? '' : String(url);
            if (!host) {
                host = document.createElement('div');
                host.setAttribute('data-eap-frame', '1');
                host.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:#fff;display:flex;flex-direction:column';
                var bar = document.createElement('div');
                bar.style.cssText = 'flex:0 0 auto;order:2;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;background:#1d4ed8;color:#fff;font:600 15px/1.3 -apple-system,"Malgun Gothic",sans-serif';
                var tt = document.createElement('span'); tt.textContent = '자체점검 등록 창';
                var cb = document.createElement('button'); cb.type = 'button'; cb.textContent = '닫기';
                cb.style.cssText = 'font:600 14px/1 sans-serif;border:0;border-radius:10px;padding:9px 14px;background:rgba(255,255,255,.2);color:#fff';
                cb.onclick = function () { window.__eapCloseFrame(); };
                bar.appendChild(tt); bar.appendChild(cb); host.appendChild(bar);
                (document.body || document.documentElement).appendChild(host);
                try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
            }
            if (ifr) ifr.remove();
            ifr = document.createElement('iframe');
            ifr.name = name ? String(name) : 'eapFrame';   // 이름은 붙이기 전에 (사이트가 form 을 이 이름으로 보냄)
            ifr.style.cssText = 'flex:1 1 auto;order:1;width:100%;border:0;background:#fff';
            window.__eapFrameAlive = 0;
            var me = ifr;
            ifr.addEventListener('load', function () {
                var p = ''; try { p = me.contentWindow.location.pathname; } catch (e) {}
                if (!/selfCheckConfirm\.do$/.test(p)) return;
                setTimeout(function () {
                    if (window.__eapFrameAlive || me !== ifr) return;
                    try { localStorage.setItem('EAP_FRAME_OFF', '1'); } catch (e) {}
                    logErr('등록 창', '화면 안 창에서 등록 기능이 안 돌아서 이 폰은 팝업 방식으로 바꿨어요');
                    window.__eapCloseFrame();
                }, 1500);
            });
            host.insertBefore(ifr, host.firstChild);   // 닫기 줄은 아래 (위쪽은 진행 알림 띠가 덮음 · 폰은 아래가 누르기 쉬움)
            if (u && u !== 'about:blank') ifr.src = u;
            return ifr.contentWindow;
        };
    }
    if (!mark()) { var mo = new MutationObserver(function () { if (mark()) mo.disconnect(); }); mo.observe(document, { childList: true }); }
    window.__EAP_PHONE__ = 1;   // 바로 뒤 content.js 를 돌려도 된다는 표시 (PC 확장이 있어서 위에서 멈췄으면 안 붙음)
})();

// ==== 아래는 확장 content.js 그대로 (7.9.9) ====
if (window.__EAP_PHONE__) { try { (function () {
if (window.__EAP_CONTENT__) throw new Error('Elevator Auto Pro: 이미 실행 중 (확장·유저스크립트 중복)');   // [v7.8]
window.__EAP_CONTENT__ = 1;
/**
 * ============================================================
 *  Elevator Auto Pro — content.js  (v7.9, 2026-12-16 · v7.5 2026-12-15 · v7.0 2026-12-14 · v6.5 2026-12-07 · v6.1 2026-11-29)
 *  [v7.9 2026-12-16] 폰 웹앱 [등록] → [전산 등록 시작] 연결: 폰판이 넘겨 준 요청(window.__EAP_INTENT__)대로 그 날짜·로그인 계정 건을 골라
 *     수동은 바로 시작(그 대기열은 저장된 모드와 상관없이 수동 고정) · 자동은 바로 시작 안 하고 대기 창에서 사람이 [시작] (PC 확장은 요청을 안 만듦 → 그대로)
 *  [v7.8 2026-12-16] 이번 달 이미 등록된 승강기는 사이트 '점검대상' 목록에서 아예 빠짐 → 검색 0건일 때도 전산 등록 확인(verify) 뒤 완료 처리
 *     검색 전에 사이트 검색칸(년·월)·처음 목록 받기가 끝나기를 기다림 (페이지가 막 열렸을 때 '점검일자 필수' 알림·결과 덮어쓰기 막기)
 *  [v7.8 2026-12-16] 폰(유저스크립트판)과 같은 파일 — 등록 창(팝업)이 막히면 멈추지 않고 대기 창에 [등록 창 열기] 버튼
 *     (폰 브라우저는 사람이 누르지 않은 팝업을 막음 → 그 버튼을 누르는 순간 사이트 [점검하기]를 바로 눌러 창을 엶)
 *     · window.open 이 막혔는지(null) 바로 알아챔 · 같은 파일이 두 번 실행되지 않게 막음(확장·유저스크립트 둘 다 깔린 경우)
 *     · 한 번 탭이 필요했던 폰은 다음 건부터 검색 뒤 바로 [등록 창 열기] (헛클릭·6초 기다림 없음)
 *     · 빨라짐: 등록 창 '입력기한(지연사유)' 확인을 3초 기다리던 것 → 사이트가 그 자리에서 바로 정하므로 0.4초 (12-16 실측: 창→입력 3.9초 → 아래 표)
 *              진행 중 페이지가 새로 열리면 10분 안에 받은 시트 설정으로 바로 이어감 (설정 다시 받는 약 3초 아낌 · 새 설정은 뒤에서 받음)
 *     · 한 건 걸린 시간 재기: 검색 시작 → 등록 창 열림 → 입력 끝 → 점검항목 다 불러옴 (대기 창 아래 '이번 건' 줄 · localStorage EAP_TIMING)
 *     · 대기열이 도는 동안 화면 꺼짐 막기(Wake Lock) · 멈추거나 다 끝나면 알림(폰 유저스크립트 앱이 되면)·진동·탭 제목 표시
 *  [v7.7 2026-12-16] 검색은 되는데 [점검하기]가 없는 건 → 시트에 전산 등록 확인(?action=verify, 공공데이터 자체점검 결과)
 *     등록돼 있으면 J열 체크 + '등록데이터'에 전산 점검 시각 (시트·폰 웹앱에 바로 보임) · 안 보이면 예전처럼 건너뛰기만 (점검제외일 수 있어 J열 안 건드림)
 *  [v7.5 2026-12-15] 자동 등록: 최종 [점검등록] 전에 걸린 건(B·C 항목·지연사유·확인 창 불일치 등)은 멈추지 않고 '보류' →
 *     등록 창을 닫고 맨 뒤로 보낸 뒤 나머지 건을 계속 → 마지막에 보류 건을 수동 모드로 하나씩 열어 줌 (띠에 앞에서 멈춘 이유).
 *     최종 제출 뒤 완료를 못 확인한 건만 예전처럼 멈춤(등록됐을 수 있어서). 로그인 계정 불일치 등 계정 문제는 예전처럼 멈춤.
 *  [v7.0] 등록 끝난 뒤 대기 창이 늦게 바뀌던 것 개선 (사용자 요청 2026-12-14)
 *     1) 방금 등록한 건은 대기 목록에서 바로 뺌 (이 페이지 안에서만 2분 — 저장 안 함, 창을 닫으면 서버 목록 그대로)
 *     2) 시트에 반영·목록 받는 중이면 체크칸·[시작] 버튼을 막고 "시트에 반영하는 중…" 표시
 *     3) J열 체크를 다 보낸 뒤에 대기 목록을 받고, 방금 등록한 건이 아직 보이면 4초 뒤 다시 (최대 3번)
 *     4) [시작] 연타 방지
 *     5) 검색은 되는데 [점검하기]가 없는 건(이미 점검완료)은 멈추지 않고 건너뜀
 * ============================================================
 *
 * [v6.7 바뀐 것] (2026-12-08) — "[v6.7]" 주석. 시트 '설정' 탭에서 자체점검 자격 없는 사람(대치동 강평화)
 *   - config 의 mainOk(주점검자가 될 수 있는 사람)에 로그인 계정이 없으면 등록 창에서 아무것도 안 넣고 멈춤 · 대기 창에도 '자격 없음'
 *   - mainOk 를 안 주는 예전 시트는 예전 그대로
 *
 * [v6.6 바뀐 것] (2026-12-07 저녁) — 바뀐 곳마다 "[v6.6]" 주석. 회사 PC 하나를 여러 조(2인1조)가 같이 씀
 *  1) 연결된 시트(조)가 여러 개 — 대기 목록·J열 작업·J열 체크를 시트마다 (항목마다 어느 시트 건인지 기억)
 *  2) 주점검자 = 항상 국가승강기정보센터에 로그인한 계정
 *     · 로그인 계정이 그 건 시트 '설정' 탭 점검자가 아니면 → 등록 창에 아무것도 안 넣고 멈춤 + 알림 (수동·자동 둘 다)
 *     · 웹앱 [등록] 계획의 주점검자와 로그인 계정이 다르면 → 똑같이 멈춤 + 알림
 *     · 리스트 화면에서 로그인 계정을 알 수 있으면 다른 조·다른 주점검자 건은 대기 목록에서 미리 빼 둠(회색)
 *  3) 보조점검자 = 계획의 부점검자 → 없으면 시트 기본 부점검자 → 그것도 로그인한 사람이면 같은 조 나머지 한 사람
 *  ※ 6.5 의 '주점검자 정하기 = 로그인한 사람' 설정은 이제 늘 켜진 것과 같음 (설정이 있어도 무시)
 *
 * [v6.5 바뀐 것] (2026-12-07) — 바뀐 곳마다 "[v6.5]" 주석 (등록 창 입력·자동/수동 방식은 그대로)
 *  1) 시트 '설정' 탭에 '주점검자 정하기 = 로그인한 사람' 이 있으면 (자체점검등록.gs 가 mainByLogin 으로 줌)
 *     → 등록 창에서 로그인한 계정이 그 시트 점검자 중 한 사람이면 그 사람이 주점검자, 다른 한 사람이 보조점검자
 *     (2인 1조가 주·부를 돌아가며 등록하는 팀 — 누가 등록할지는 어느 계정으로 로그인하느냐로 고름. 사이트도 주점검자 = 로그인 계정)
 *     · 설정이 없으면(역삼동 등) 예전 그대로: 시간표·기본값의 주/부점검자, 로그인 계정이 다르면 알려 주고 자동 모드는 멈춤
 *  2) 시트가 '설정' 탭을 먼저 채우라고 하면(code SETUP) 대기 창에 그 안내를 그대로 (예전엔 '시트가 예전 버전' 안내)
 *
 * [v6.1 바뀐 것] (2026-11-29) — 바뀐 곳마다 "[v6.1]" 주석 (등록 창 입력·자동/수동 방식은 그대로)
 *  1) 확장 안에 넣어 두었던 점검자 이름·전산 아이디 예비값을 뺌 → 연결된 시트 '설정' 탭 값만 씀
 *     (크롬 웹스토어에 올리면 누구나 확장 파일을 열어 볼 수 있어서, 파일 안에 사람 이름·아이디·시트 주소를 두지 않음)
 *  2) 연결 코드가 없으면 예전 주소(원본 시트)로 부르던 것을 없앰 → 아무 시트도 안 부르고 대기 창에 "[설정]에서 연결 코드 넣기" 안내
 *  3) 대기 창 [새로고침]을 누를 때 시트 설정을 아직 못 받은 상태면 설정부터 다시 받음 (설정 화면에서 코드를 넣고 돌아온 경우)
 *  4) 시트 설정을 못 받아 점검자 이름이 비었을 때 안내 글이 어색하지 않게 + 자동 모드 확인 창의 보조점검자 확인을 더 꼼꼼히
 *
 * [v6 새 기능] — 바뀐 곳마다 "[v6]" 주석 (등록 창 입력·자동/수동 방식은 v5.2 그대로)
 *  1) 시트 주소·키를 이 파일에서 뺌 → 확장 [설정]에 넣은 "연결 코드"로 background.js 가 시트를 부름
 *     - 페이지 → bridge.js(확장 전용 공간) → background.js → 시트. 연결 코드(키)는 페이지 쪽에 안 들어옴
 *     - (v6.0) 연결 코드가 없으면 예전 주소로 키 없이 → [v6.1] 없앰: 코드가 없으면 시트를 안 부르고 [설정] 안내만
 *  2) 점검자 전산 아이디·기본 주/부점검자를 시트 숨김 탭 '설정'에서 받음 (자체점검등록.gs v5 의 ?action=config)
 *     - 사람이 바뀌면 시트 '설정' 탭만 고치면 됨 (확장 파일을 PC 마다 바꿀 필요 없음)
 *     - 리스트 페이지가 아이디를 작업에 넣어 등록 창으로 넘김 (등록 창은 시트를 부르지 않음)
 *  3) 대기 창 위에 연결된 시트 이름 / 연결 문제 안내, [설정] 버튼
 *
 * [v5 새 기능] — 바뀐 곳마다 "[v5]" 주석 (v4.2 의 검색·입력 방식은 그대로 가져옴)
 *
 *  1) 등록관리 리스트 페이지 오른쪽 아래에 "등록 대기" 창
 *     - 시트에서 등록 대기 목록을 받아옴 (자체점검등록.gs v4 의 ?action=queue)
 *         · 이번 달 전산 등록이 없고 J열도 체크 안 된 호기 중, 시간표 계획이 있거나 I열 날짜가 있는 것
 *     - 고른 것들을 [시작] → 한 건씩 차례로: 검색 → 점검대상 목록 확인 → '점검하기' → 등록 창 자동 입력
 *       → 등록이 끝나서 창이 닫히면 다음 건이 바로 열림
 *       (사이트가 등록 창을 하나만 띄우고, 등록이 끝나면 창을 닫고 목록을 새로고침하는 구조라 "동시에 여러 개"가 아니라 "차례로")
 *     - 등록이 끝난 건은 시트 J열을 바로 체크 (?action=done) — 못 보냈으면 다음에 페이지가 열릴 때 다시 보냄
 *     - 시트 J열 체크로 들어온 1건도 똑같이 처리 (예전 흐름 그대로 사용 가능)
 *     - 시트를 거치지 않고 이 창에서 바로 시작하면 J열 체크 → 구글 연결 창 → 페이지 열기 기다리는 시간이 없음
 *
 *  2) 모드: [수동] / [자동]  (이 PC 브라우저에 기억됨)
 *     - 수동: 일자·시간·보조점검자·동의까지 넣고, 점검항목 확인 후 [점검등록]은 직접 누름 (지금과 같음)
 *     - 자동: 아래를 전부 확인한 뒤에만 [점검등록] → 확인 창 [점검등록] → 완료까지 자동으로 누름
 *         · 점검항목(A·B·C·제외·없음)을 사이트가 다 불러왔는지 (다 불러오기 전엔 사이트가 등록을 막음)
 *         · B(주의관찰)·C(긴급수리) 항목이 없는지 (있으면 특이사항을 적어야 해서 멈춤)
 *         · 일자·시간·보조점검자·동의가 제대로 들어갔는지, 입력기한(지연사유)이 지나지 않았는지
 *         · 로그인한 계정이 주점검자 계정인지, 확인 창에 뜬 일시·점검반이 계획과 같은지
 *         · 시간표 계획이 있는 건인지 (계획 없는 건은 시간이 09:00 기본값이라 자동 안 함 → 수동으로 처리)
 *       하나라도 걸리면 그 건은 자동을 멈추고 빨간 띠로 이유를 보여줌 → 직접 확인하고 누르면 대기열은 이어서 진행
 *     - 자동은 점검항목을 사이트에 채워진 값(지난달 결과) 그대로 제출함
 *
 *  3) 리스트 페이지에서 시트 작업을 페이지가 다 뜨기 전에 먼저 받아옴 (조금 더 빨라짐)
 *
 *  4) [v5.1] 점검항목 주기(1·3·6개월) 확인
 *     - 사이트는 점검항목마다 "이전 결과"와 "이번 달 기본값"을 따로 보내고, 이번 달 차례가 아닌 3·6개월 항목은 '제외'로 채움
 *     - 등록 창 위 띠에 주기별로 몇 개가 A·제외·없음인지 보여줌 (예: 3개월 제외52 → 이번 달은 3개월 항목 차례 아님)
 *     - 결과가 비어 있는 항목, 화면 표시와 제출될 값이 다른 항목이 있으면 자동 등록은 멈춤
 *
 *  5) [v5.2] 이런 현장은 자동 등록에서 빼고 수동으로만 (시트가 이유를 알려줌: 자체점검등록.gs v4.1 의 manual)
 *     - 우리 회사로 넘어온 지 8개월 이하 (전 회사 기록 때문에 사이트가 채우는 3·6개월 항목 값이 안 맞을 수 있음)
 *     - 리모델링(설치검사·수시검사) 뒤 8개월 이하 (장치가 바뀌어 항목이 달라질 수 있음)
 *     - 위 두 가지를 아직 확인 못 한 승강기도 보수적으로 수동
 *     - 대기 창에 이유(예: "인수 8개월↓", "설치검사")를 보여주고, 등록 창 띠에도 적음
 *     - J열 1건은 "시트 J열" 대신 현장명이 보임
 *
 * [그대로인 것]
 *   - 점검대상 목록에 없는 승강기는 절대 등록 창을 열지 않음 (v4.1)
 *   - 등록 창의 승강기번호가 다르면 아무것도 안 넣음 (v4.2)
 *   - 손으로 연 등록 창에는 아무것도 안 함
 */
// [v7.5 진단] 등록 화면 쪽에서 난 오류·자동 등록 멈춤 이유를 확장 오류 기록에 남김 (설정 화면 [진단]에서 봄) — 키·연결 코드는 안 다룸
(function () {
    try {
        var send = function (a, m) { try { window.dispatchEvent(new CustomEvent('eap-log-err', { detail: JSON.stringify({ area: a, msg: String(m == null ? '' : m).slice(0, 300) }) })); } catch (e) {} };
        window.__eapLog = send;
        window.addEventListener('error', function (ev) { if (String((ev && ev.filename) || '').indexOf('chrome-extension://') === 0) send('등록화면', (ev.message || '') + ' @' + (ev.lineno || '')); });
        window.addEventListener('unhandledrejection', function (ev) {
            var st = String((ev && ev.reason && ev.reason.stack) || '');
            if (st.indexOf('chrome-extension://') !== -1) send('등록화면', 'Promise: ' + String((ev.reason && ev.reason.message) || ev.reason));
        });
    } catch (e) {}
})();(async function () {
    // [v6] 시트 주소·키는 이 파일에 없음 → 확장 [설정]의 "연결 코드"로 background.js 가 부름 (아래 sheetCall)
    // [v5] 점검자 이름 → 국가승강기정보센터 로그인 아이디 (주점검자 = 로그인한 계정, 보조점검자 = 목록에서 고르는 계정)
    // [v6] 시트 숨김 탭 '설정'에서 받아서 바꿈
    // [v6.1] 확장 안의 예비값(사람 이름·아이디)은 뺌 → 시트 '설정' 탭에서 못 받으면 비어 있음
    //        (그러면 보조점검자는 안 고르고 "직접 선택" 안내, 자동 등록은 주점검자 아이디를 몰라서 멈춤)
    let INSPECTOR_IDS = {};
    let DEFAULT_MAIN = '';
    let DEFAULT_SUB = '';
    let MAIN_BY_LOGIN = false;   // [v6.5] 시트 '설정': 주점검자 = 로그인한 사람 ([v6.6] 이제 안 씀 — 늘 로그인한 사람)
    // [v6.6] 연결된 시트(조) 여러 개: CONNS = [{id, s}] · CFG[id] = {sheet, ids:{이름:아이디}, main, sub, msg}
    let CONNS = [];
    const CFG = {};
    // [v6] 시트 연결 상태 — wait(아직) / code(연결 코드로 연결) / nocode(연결 코드 없음 [v6.1]) / old(시트가 예전 버전) / fail(연결 안 됨)
    let LINK = { state: 'wait', sheet: '', msg: '' };

    // 브라우저 저장소 이름
    const K_TASK = 'TEMP_AUTO_DATA';   // 리스트 → 등록 창 (지금 열 작업)
    const K_RESULT = 'EAP_RESULT';     // [v5] 등록 창 → 리스트 (등록 성공/창 닫힘)
    const K_MODE = 'EAP_MODE';         // [v5] 'manual' | 'auto' (이 PC에 기억)
    const K_RUN = 'EAP_RUN';           // [v5] 지금 진행 중인 대기열 (이 탭에만, 페이지가 새로 열려도 이어짐)
    const K_OPEN = 'EAP_PANEL_OPEN';   // [v5] 대기 창 펼침/접힘
    const K_DONE = 'EAP_DONE_PENDING'; // [v5] 시트 J열 체크를 아직 못 보낸 것 — 이 브라우저(localStorage)에 남겨 탭을 닫아도 다음에 다시 보냄
    const K_JUST = 'EAP_JUST_DONE';    // 등록은 끝났는데 시트 대기 목록에 아직 보이는 건 (시트가 목록에서 뺄 때까지 체크·시작 막음)

    const currUrl = window.location.href;
    // [v7.8] 폰 유저스크립트판이면 1 (유저스크립트가 먼저 넣어 줌) — 팝업이 안 열렸다고 보는 시간을 짧게
    const PHONE = !!window.__EAP_PHONE__;
    // 폰: 등록 창을 새 탭(팝업) 대신 이 화면 안 창(iframe)으로 엶 — 유저스크립트(shim)가 켜 줌. 화면 안 창이 안 되는 폰이면 꺼지고 예전 팝업 방식
    const frameOn = () => PHONE && !!window.__EAP_FRAME__ && (() => { try { return localStorage.getItem('EAP_FRAME_OFF') !== '1'; } catch (e) { return false; } })();
    const logErr = (area, msg) => { try { window.__eapLog && window.__eapLog(area, msg); } catch (e) {} };
    // [v7.8] 등록 창(팝업)이 막혔는지: 브라우저가 막으면 window.open 이 null 을 돌려줌 → 그 시각을 남김
    let popupBlockedAt = 0;
    try {
        const _wopen = window.open;
        window.open = function () { const w = _wopen.apply(window, arguments); if (!w) popupBlockedAt = Date.now(); return w; };
    } catch (e) {}
    const TAB_ID = (function () {   // [v5] 탭 구분용
        try { let id = sessionStorage.getItem('EAP_TAB_ID'); if (!id) { id = 't' + Date.now() + Math.random().toString(36).slice(2, 6); sessionStorage.setItem('EAP_TAB_ID', id); } return id; }
        catch (e) { return 't' + Date.now(); }
    })();


    // ============================================================
    // 도우미 함수들
    // ============================================================
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const isVisible = el => !!el && el.offsetParent !== null;
    const squash = s => String(s || '').replace(/\s/g, '');
    const pad2 = n => String(n).padStart(2, '0');
    const domReady = () => new Promise(r => {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', r, { once: true });
        else r();
    });

    // 저장소 (막혀 있어도 오류 없이)
    const store = (area) => ({
        get(k) { try { const v = window[area].getItem(k); return v === null ? null : JSON.parse(v); } catch (e) { return null; } },
        getRaw(k) { try { return window[area].getItem(k); } catch (e) { return null; } },
        set(k, v) { try { window[area].setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) {} },
        del(k) { try { window[area].removeItem(k); } catch (e) {} }
    });
    const LS = store('localStorage');
    const SS = store('sessionStorage');
    const getMode = () => (LS.getRaw(K_MODE) === 'auto' ? 'auto' : 'manual');

    // [v6] 시트 부르기: 이 페이지 → (이벤트) → bridge.js → background.js → 시트
    //   op: 'task'(J열 1건) · 'queue'(대기 목록) · 'done'(J열 체크) · 'config'(점검자 설정)
    //   성공하면 시트 답(JSON), 실패하면 null — 예전 fetchJson 과 같은 모양. 실패 이유는 LINK 에 남김
    //   (예전 keepalive 는 필요 없음: background 가 보내서 페이지가 새로고침돼도 안 끊김)
    let reqSeq = 0;
    function bridgeReady() {
        return new Promise(res => {
            const t0 = Date.now();
            (function chk() {
                if (document.documentElement && document.documentElement.getAttribute('data-eap-bridge') === '1') return res(true);
                if (Date.now() - t0 > 4000) return res(false);
                setTimeout(chk, 50);
            })();
        });
    }
    async function sheetCall(op, params) {
        if (!(await bridgeReady())) {
            Object.assign(LINK, { state: 'fail', msg: '확장의 연결 부분(bridge.js)이 안 떠요 — 확장 폴더 파일을 다시 확인해 주세요' });
            logErr('시트:' + op, '연결 부분이 안 떠서 시트를 못 불렀어요');   // 조용히 사라지지 않게 남김
            return null;
        }
        const id = 'q' + Date.now() + '_' + (++reqSeq);
        const res = await new Promise(resolve => {
            const timer = setTimeout(() => { window.removeEventListener('eap-api-res', onRes); resolve({ ok: false, error: '시트 답이 40초 넘게 없어요' }); }, 40000);
            function onRes(ev) {
                let m;
                try { m = JSON.parse(String(ev.detail || '')); } catch (e) { return; }
                if (!m || m.id !== id) return;
                clearTimeout(timer);
                window.removeEventListener('eap-api-res', onRes);
                resolve(m.res || { ok: false, error: '답 없음' });
            }
            window.addEventListener('eap-api-res', onRes);
            window.dispatchEvent(new CustomEvent('eap-api-req', { detail: JSON.stringify({ id: id, op: op, params: params || {} }) }));
        });
        // [v6.1] 연결 코드가 없으면 background 가 시트를 부르지 않고 NOCODE 로 답함
        if (res && res.code === 'NOCODE') { Object.assign(LINK, { state: 'nocode', msg: '' }); if (op !== 'task') logErr('시트:' + op, '연결 코드가 없어요'); return null; }
        if (!res || !res.ok) {
            Object.assign(LINK, { state: 'fail', msg: (res && res.error) || '시트에 연결하지 못했어요' });
            if (res && /40초/.test(res.error || '')) logErr('시트:' + op, res.error);   // 다른 실패는 연결 부분이 이미 남김
            return null;
        }
        const d = res.data;
        if (d && d.ok === false && d.code === 'KEY') Object.assign(LINK, { state: 'fail', msg: d.message || '연결 코드가 맞지 않아요' });
        else if (LINK.state === 'fail' || LINK.state === 'nocode') Object.assign(LINK, { state: 'wait', msg: '' });   // 다시 되면 안내 지움 ([v6.1] 코드를 넣은 뒤도)
        return d;
    }
    // [v6] 확장 [설정] 화면 열기 (bridge.js → background.js)
    function openSettings() { window.dispatchEvent(new Event('eap-open-options')); }
    // [v6] 이름 → 전산 아이디 (없으면 '')
    const idOf = name => Object.prototype.hasOwnProperty.call(INSPECTOR_IDS, name) ? String(INSPECTOR_IDS[name] || '') : '';
    // [v6.6] 시트(연결)별 이름 → 아이디, 아이디 → 이름
    const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
    const cfgOf = conn => CFG[conn] || (CONNS[0] && CFG[CONNS[0].id]) || { sheet: '', ids: {}, main: '', sub: '' };
    const nameOfId = (ids, id) => Object.keys(ids || {}).find(n => String(ids[n] || '') === String(id || '')) || '';
    // [v6.6] 지금 국가승강기정보센터에 로그인한 아이디 (리스트 화면에서 찾을 수 있을 때만, 못 찾으면 '') — 등록 창에서는 #userId 로 꼭 다시 확인
    function pageLoginId() {
        const el = document.getElementById('userId') || document.querySelector('input[name="userId"], input#loginId, input[name="loginUserId"], input#sessionUserId');
        return el && el.value ? String(el.value).trim() : '';
    }

    // [회사 PC v4.0] 요소가 나타날 때까지 기다리기 (못 찾으면 오류)
    function waitForElement(getEl, timeout = 3000, interval = 30) {
        return new Promise((resolve, reject) => {
            const startTime = Date.now();
            const check = () => {
                let el;
                try { el = getEl(); } catch (e) { el = null; }
                if (el) { resolve(el); return; }
                if (Date.now() - startTime > timeout) { reject(new Error('요소를 찾지 못함 (timeout)')); return; }
                setTimeout(check, interval);
            };
            check();
        });
    }
    const runStep = async (msg, getEl, action, timeout = 3000) => {
        console.log(`진행: ${msg}`);
        try {
            const el = await waitForElement(getEl, timeout);
            const r = action(el);
            return r !== false;
        } catch (e) {
            console.error(`실패: ${msg}`, e);
            return false;
        }
    };
    // [v4.1] 못 찾으면 null
    function waitFor(getEl, timeout = 8000, interval = 100) {
        return new Promise(resolve => {
            const start = Date.now();
            const check = () => {
                let el = null;
                try { el = getEl(); } catch (e) { el = null; }
                if (el) return resolve(el);
                if (Date.now() - start > timeout) return resolve(null);
                setTimeout(check, interval);
            };
            check();
        });
    }

    // [v4.1] 화면 맨 위 안내 띠 (빨강 = 멈춤/확인 필요, 파랑 = 진행/완료)
    function showNotice(msg, isError) {
        let box = document.getElementById('eap-notice');
        if (!box) {
            box = document.createElement('div');
            box.id = 'eap-notice';
            box.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;padding:14px 48px 14px 18px;'
                + 'font-size:16px;font-weight:bold;line-height:1.5;color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.3);white-space:pre-line;';
            const close = document.createElement('span');
            close.textContent = '✕';
            close.style.cssText = 'position:absolute;right:16px;top:12px;cursor:pointer;font-size:20px;';
            close.onclick = () => box.remove();
            box.appendChild(document.createElement('div'));
            box.appendChild(close);
            document.body.appendChild(box);
        }
        box.style.background = isError ? '#b91c1c' : '#1d4ed8';
        box.firstChild.textContent = '[Elevator Auto Pro] ' + msg;
        console.log('[Elevator Auto Pro] ' + msg);
    }

    // [v4.1] 검색칸 / [검색] 버튼 / 결과 줄 찾기
    function findSearchInput() {
        const byPlaceholder = Array.from(document.querySelectorAll('input'))
            .find(i => (i.placeholder || '').includes('승강기번호') && isVisible(i));
        if (byPlaceholder) return byPlaceholder;
        const title = Array.from(document.querySelectorAll('th, label'))
            .find(x => squash(x.textContent) === '승강기번호' && isVisible(x));
        if (!title) return null;
        const rowBox = title.closest('tr') || title.parentElement;
        return rowBox ? rowBox.querySelector('input[type="text"], input:not([type])') : null;
    }
    function findSearchButton(input) {
        const isSearchBtn = el => /^.?검색$/.test(squash(el.textContent || el.value)) && isVisible(el);
        let node = input;
        for (let depth = 0; node && depth < 10; depth++, node = node.parentElement) {
            const btn = Array.from(node.querySelectorAll('a, button, input[type="button"], input[type="submit"]')).find(isSearchBtn);
            if (btn) return btn;
        }
        return null;
    }
    function findTargetRow(no, accept) {
        const rows = Array.from(document.querySelectorAll('tr'))
            .filter(tr => isVisible(tr) && tr.textContent.includes(no) && (!accept || accept(tr)));
        for (const tr of rows) {
            const btn = Array.from(tr.querySelectorAll('a, button, input[type="button"]'))
                .find(b => squash(b.textContent || b.value).includes('점검하기') && isVisible(b));
            if (btn) return { row: tr, btn: btn };
        }
        return null;
    }

    // [v4.2] 시트 날짜 → YYYYMMDD
    function toYmd(raw, searchYm) {
        if (raw === undefined || raw === null) return '';
        const s = String(raw).trim();
        if (!s) return '';
        if (/^\d{1,2}$/.test(s)) {
            const d = Number(s);
            return (d >= 1 && d <= 31 && /^\d{6}$/.test(searchYm)) ? searchYm + pad2(d) : '';
        }
        let m = s.match(/^(\d{4})[-./]?(\d{1,2})[-./]?(\d{1,2})$/);
        if (m) return m[1] + pad2(m[2]) + pad2(m[3]);
        if (/T\d|GMT|\d{4}-\d{2}-\d{2} \d/.test(s)) {
            const dt = new Date(s);
            if (!isNaN(dt.getTime())) return dt.getFullYear() + pad2(dt.getMonth() + 1) + pad2(dt.getDate());
        }
        m = s.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
        return m ? m[1] + pad2(m[2]) + pad2(m[3]) : '';
    }
    function isRealDate(ymd) {
        if (!/^\d{8}$/.test(ymd)) return false;
        const y = +ymd.substring(0, 4), mo = +ymd.substring(4, 6), d = +ymd.substring(6, 8);
        const dt = new Date(y, mo - 1, d);
        return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
    }
    const todayYmd = () => { const t = new Date(); return t.getFullYear() + pad2(t.getMonth() + 1) + pad2(t.getDate()); };
    const hm = (h, m) => `${pad2(Number(h))}:${pad2(Number(m))}`;


    // ============================================================
    // [케이스 1] 리스트 페이지 (SelChkElvtrTargetL.do)
    // ============================================================
    if (currUrl.includes("SelChkElvtrTargetL.do")) {

        let flushing = false;   // [v5] J열 체크 보내는 중 표시 (flushDone 에서 씀)
        let flushPromise = null;   // [v7.0] 보내는 중인 작업 (꼭 아래 flushDone 를 처음 부르는 줄보다 위에 선언)

        // [v5] 페이지가 다 뜨기 전에 시트 작업(J열 체크로 저장된 1건)을 먼저 요청
        // [v6.6] 연결된 시트마다 J열 작업을 물어보고, 처음 나온 1건을 씀 (시트 id 를 같이 기억)
        const taskPromise = (async () => {
            const cl = await sheetCall('conns');
            CONNS = Array.isArray(cl) ? cl.filter(c => c && c.id) : [];
            if (SS.get(K_RUN) && SS.get(K_RUN).state === 'running') return [];
            // [v7.3] 시트마다 동시에 물음 (차례로 물으면 시트 수만큼 느림). J열 작업이 여러 시트에서 나오면 전부 대기열에 넣음
            const ts = await Promise.all(CONNS.map(c => sheetCall('task', { conn: c.id }).then(t => (t && t.fData) ? Object.assign({}, t, { conn: c.id }) : null, () => null)));
            return ts.filter(Boolean);
        })();
        await domReady();

        const ui = buildPanel();
        ui.render();   // [v7.2] 시트 답을 기다리지 않고 창부터 바로 그림 (지난번 목록이 있으면 같이)
        const tasks = await taskPromise;   // [v7.3] 배열
        // [v6] 점검자 아이디·기본 주/부점검자 받기 — 꼭 J열 작업을 받은 "뒤에" (예전 시트는 config 를 몰라서 J열 작업을 줘버리고 지움)
        // [v7.8] 10분 안에 받은 설정이 있으면 먼저 그걸로 (진행 중 페이지가 새로 열렸을 때 설정 받는 약 3초를 안 기다림) — 새 설정이 오면 바뀜
        const cfgCached = (() => { const c = SS.get('EAP_CFG_CACHE'); if (!c || !c.cfg || Date.now() - c.at > 600000) return false; Object.assign(CFG, c.cfg); return true; })();
        const cfgDone = loadConfig();   // [v7.3] 설정과 대기 목록을 동시에 받음 (대기 목록 줄은 설정이 늦게 와도 나중에 다시 그림)

        // J열 체크로 들어온 1건 → 바로 시작 (모드 적용)
        // 단, 다른 탭에서 대기열이 도는 중이면 겹치지 않게 시작 안 함 (등록 창은 하나만 뜨는 구조)
        const other = LS.get('EAP_ACTIVE_TAB');
        const busyElsewhere = other && other.tab !== TAB_ID && Date.now() - other.at < 6000;
        if (tasks.length && busyElsewhere) {
            showNotice(`다른 탭에서 대기열이 진행 중이라 ${tasks[0].fData} 는 시작하지 않았어요. 끝난 뒤 J열을 다시 눌러주세요.`, true);
        } else if (tasks.length) {
            const items = tasks.map(task => {
                const no = String(task.fData).trim();
                return {
                    row: task.row || null, id: no, site: task.site || `시트 J열 (${no})`, unit: '',   // [v5.2] 현장명
                    date: task.date || '', start: hm(task.sH, task.sM), end: hm(task.eH, task.eM),
                    planned: task.planned === true, main: '', sub: '', conn: task.conn || '',   // [v6.6] 주 = 로그인 계정, 부 = 시트 기본값
                    // [v5.2] 자동 등록하면 안 되는 이유 (시트가 v4.1 전이라 안 알려주면 보수적으로 수동)
                    manual: task.manual === undefined ? '인수·리모델링 확인 전' : String(task.manual || '')
                };
            });
            saveRun(newRun(items, 'J열'));
        }

        // 대기 목록은 그 다음에 (예전 doGet 이면 이 요청이 J열 작업을 지워버리므로 꼭 순서대로)
        ui.loadQueue();
        cfgDone.then(() => ui.render());
        // 예전 판은 못 보낸 J열 체크를 이 탭(sessionStorage)에만 남겼음 → 이 브라우저 저장소로 옮김
        { const old = SS.get(K_DONE); if (Array.isArray(old) && old.length) { LS.set(K_DONE, (LS.get(K_DONE) || []).concat(old)); } SS.del(K_DONE); }
        flushDone();   // 지난번에 못 보낸 J열 체크가 있으면 보냄
        // 화면이 다시 보일 때(폰에서 다른 탭·앱에 갔다 옴) 못 보낸 J열 체크가 있으면 바로 다시 보냄
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState !== 'visible' || flushPromise) return;
            if ((LS.get(K_DONE) || []).length) flushDone().then(() => { const r = loadRun(); if (!(r && (r.state === 'running' || r.state === 'paused'))) ui.loadQueue(); });
        });

        const run = loadRun();
        if (run && run.state === 'running') (cfgCached ? Promise.resolve() : cfgDone).then(() => runNext());   // [v7.3] 점검자 표(설정)를 받은 뒤에 시작 [v7.8] 받아 둔 게 있으면 바로
        else ui.render();


        // ---------------- 대기열 진행 ----------------
        // 이 탭이 대기열을 돌리는 중이라는 표시 (2초마다 갱신)
        function heartbeat() { LS.set('EAP_ACTIVE_TAB', { tab: TAB_ID, at: Date.now() }); }

        // [v5] 등록 끝난 건 시트 J열 체크 (?action=done). 답을 받은 것만 목록에서 지움 (같은 걸 두 번 보내도 시트에는 한 번만 체크됨)
        // [v7.0] 이미 보내는 중이면 그 보내기가 끝날 때까지 같이 기다림 (끝난 뒤에 대기 목록을 받게 → 방금 등록한 건이 다시 안 뜸)
        function flushDone() {
            if (flushPromise) return flushPromise;
            flushing = true;
            // 보낼 게 없으면 본문이 한 번에 끝나 finally 가 아래 대입보다 먼저 돎 → 끝난 약속이 남아 그 뒤 J열 체크를 영영 안 보냈음
            //   (폰은 등록 뒤 목록 화면이 새로 안 열려서 실제로 이렇게 됨) → 본문을 한 박자 늦춰 대입이 먼저 되게 하고, 내 것일 때만 지움
            const me = (async () => {
                await Promise.resolve();
                try {
                    const tried = new Set();   // [v7.0] 보내는 사이에 새로 쌓인 건도 이어서 보냄 (한 번 보낸 건 다시 안 보냄)
                    let p;
                    while ((p = (LS.get(K_DONE) || []).find(x => !tried.has(x.conn + '|' + x.row + '|' + x.id)))) {
                        tried.add(p.conn + '|' + p.row + '|' + p.id);
                        const res = await sheetCall('done', { row: p.row, id: p.id, conn: p.conn || '' });   // [v6] [v6.6] 그 건의 시트로
                        // [v6] 연결 코드 문제로 거절된 건 지우지 않고 남겨 둠 (코드를 고치면 다음에 다시 보냄)
                        if (res && res.code !== 'KEY') LS.set(K_DONE, (LS.get(K_DONE) || []).filter(x => !(x.id === p.id && x.row === p.row)));
                        if (!res) logErr('J열 체크', `${p.id} 시트에 못 보냄 — 다음에 다시 보내요`);
                        else if (res.ok === false && res.message) logErr('J열 체크', `${p.id} 시트가 체크 안 함: ${res.message}`);
                    }
                } finally { flushing = false; if (flushPromise === me) flushPromise = null; ui.render(); }   // [v7.0] 다 보냈으면 시작 버튼 다시 켜기
            })();
            flushPromise = me;
            return me;
        }
        // [v6] 시트 '설정'에서 점검자 아이디·기본 주/부점검자 받기
        // [v6.1] 연결 코드가 없으면(nocode) 빈 값 그대로 → 대기 창에 [설정] 안내
        async function loadConfig() {
            // [v6.6] 연결된 시트마다 '설정'을 받음
            if (!CONNS.length) { const cl = await sheetCall('conns'); CONNS = Array.isArray(cl) ? cl.filter(c => c && c.id) : []; }
            if (!CONNS.length) { Object.assign(LINK, { state: 'nocode', msg: '' }); ui.render(); return; }
            const okNames = [], errs = [];
            // [v7.2] 시트별 '설정'을 동시에 받음 (차례로 받으면 시트 수만큼 느려짐)
            const cfgRes = await Promise.all(CONNS.map(c => sheetCall('config', { conn: c.id }).catch(() => null)));
            for (let ci = 0; ci < CONNS.length; ci++) {
                const c = CONNS[ci], r = cfgRes[ci];
                if (r && r.ok && r.inspectors && typeof r.inspectors === 'object') {
                    const ids = {};
                    Object.keys(r.inspectors).forEach(n => { ids[n] = String(r.inspectors[n] || ''); });
                    CFG[c.id] = { sheet: String(r.sheet || c.s || ''), ids: ids,
                                  main: r.defaults && r.defaults.main ? String(r.defaults.main) : '',
                                  sub: r.defaults && r.defaults.sub ? String(r.defaults.sub) : '',
                                  msg: (r.warnings || []).join(' · '),
                                  mainOk: Array.isArray(r.mainOk) ? r.mainOk.map(String) : [] };   // [v6.7] 주점검자가 될 수 있는 사람 (자체점검 자격)
                    okNames.push(CFG[c.id].sheet);
                } else {
                    errs.push(`${c.s || '시트'}: ${r && r.message ? r.message : (LINK.msg || '설정을 못 받음')}`);
                }
            }
            // 예전 한 시트용 값도 첫 시트로 채워 둠
            const first = CFG[(CONNS.find(c => CFG[c.id]) || {}).id];
            if (first) { INSPECTOR_IDS = first.ids; DEFAULT_MAIN = first.main; DEFAULT_SUB = first.sub; }
            if (okNames.length) SS.set('EAP_CFG_CACHE', { at: Date.now(), cfg: CFG });   // [v7.8] 진행 중 새로 열린 페이지가 바로 이어가게
            if (okNames.length) Object.assign(LINK, { state: 'code', sheet: okNames.join(' · '), msg: errs.join(' / ') });
            else Object.assign(LINK, { state: 'fail', msg: errs.join(' / ') || '시트에 연결하지 못했어요' });
            ui.render();
        }
        // [v6.6] 이 건을 지금 로그인한 계정으로 등록해도 되는지 ('' = 됨). 로그인 아이디를 리스트 화면에서 모르면 '' (등록 창에서 다시 확인)
        function loginBlock(it) {
            const login = pageLoginId();
            if (!login) return '';
            const cf = cfgOf(it.conn);
            const who = nameOfId(cf.ids, login);
            if (!who) return `다른 조 (${cf.sheet || '시트'})`;
            if (cf.mainOk && cf.mainOk.length && cf.mainOk.indexOf(who) === -1) return `${who} 자격 없음`;   // [v6.7]
            if (it.planned && it.main && it.main !== who) return `주 ${it.main}`;
            return '';
        }
        function newRun(items, source) {
            return { id: 'r' + Date.now(), source: source, items: items, idx: 0, state: 'running', phase: 'search',
                     searchedAt: 0, openedAt: 0, msg: '', done: [], skipped: [] };
        }
        function loadRun() { return SS.get(K_RUN); }
        function saveRun(r) { SS.set(K_RUN, r); }

        // [v5.2] 자동 등록하면 안 되는 이유 ('' = 자동 가능)
        function autoBlockReason(it) {
            if (it.manual) return it.manual;
            if (!it.planned) return '시간 계획 없음';
            return '';
        }
        // [v5.2] 대기 창에 쓸 짧은 이유
        function shortReason(why) {
            if (/넘어온/.test(why)) return '인수 8개월↓';
            if (/설치/.test(why)) return '설치검사';
            if (/수시/.test(why)) return '수시검사';
            if (/완성/.test(why)) return '완성검사';
            if (/확인/.test(why)) return '확인 전';
            return '';
        }

        function taskFor(it) {
            // [v7.9] 웹앱 [전산 등록 시작 — 수동]으로 시작한 대기열은 이 폰에 '자동'이 저장돼 있어도 끝까지 수동 (거꾸로 자동으로 바꾸는 일은 없음)
            const run0 = loadRun();
            let mode = run0 && run0.forceMode === 'manual' ? 'manual' : getMode();
            if (mode === 'auto' && (autoBlockReason(it) || it.deferred)) mode = 'manual';   // [v7.5] 앞에서 자동이 멈춘 건은 수동으로   // 시간 계획 없는 건·[v5.2] 인수·리모델링 8개월 이하는 자동 안 함
            const [sH, sM] = (it.start || '09:00').split(':');
            const [eH, eM] = (it.end || '09:30').split(':');
            const run = loadRun();
            // [v6.6] 그 건의 시트 점검자 표(이름 → 아이디)를 같이 넘김 → 등록 창이 로그인 계정으로 주점검자를 정하고, 조가 안 맞으면 멈춤
            const cf = cfgOf(it.conn);
            const planMain = it.planned && it.main ? String(it.main) : '';
            return { fData: it.id, date: it.date, sH: String(Number(sH)), sM: String(Number(sM)), eH: String(Number(eH)), eM: String(Number(eM)),
                     mode: mode, planned: !!it.planned, manual: it.manual || '', deferWhy: it.deferred ? String(it.deferWhy || '') : '',
                     planMain: planMain, sub: it.sub || '', defSub: cf.sub || '', defMain: cf.main || '',
                     team: Object.assign({}, cf.ids), sheet: cf.sheet || '', mainOk: (cf.mainOk || []).slice(),   // [v6.7]
                     left: run ? run.items.length - run.idx - 1 : 0, at: Date.now() };
        }

        async function runNext() {
            let run = loadRun();
            if (!run || run.state !== 'running') { ui.render(); return; }
            if (run.idx >= run.items.length) {
                run.state = 'done';
                saveRun(run);
                ui.render();
                showNotice(`등록 ${run.done.length}건 끝${run.skipped.length ? ` · 건너뜀 ${run.skipped.length}건` : ''}`, false);
                attention('대기열 끝', `등록 ${run.done.length}건 끝${run.skipped.length ? ` · 건너뜀 ${run.skipped.length}건` : ''}`);   // [v7.8]
                // J열 체크를 다 보낸 "뒤에" 대기 목록을 받고, 등록한 건이 아직 남아 있으면 다시 보내고 전산 자료로 확인
                const left = await ui.resyncJust();
                const r2 = loadRun();
                if (r2 && r2.id === run.id) {
                    const nDone = r2.done.length, nLeft = left.filter(j => r2.done.indexOf(j.id) !== -1).length;
                    r2.sync = { n: nDone, left: nLeft };
                    saveRun(r2);
                    if (nDone) logErr('대기열 끝', `등록 ${nDone}건 · 시트 반영 ${nDone - nLeft}/${nDone}`);
                }
                ui.render();
                return;
            }
            const it = run.items[run.idx];
            ui.render();
            heartbeat();
            if (run.phase === 'search') {
                if (!run.searchedAt) run.tS = Date.now();   // [v7.8] 시간 재기 (검색 때문에 페이지가 새로 열려 이어가는 중이면 처음 시각 그대로)
                run.tO = 0;
                const t = taskFor(it);
                LS.set(K_TASK, t);
                run.modeAtOpen = t.mode;
                saveRun(run);
                showNotice(`${run.idx + 1}/${run.items.length} ${it.site}${it.unit ? ' ' + it.unit : ''} (${it.id}) 검색 중... · ${t.mode === 'auto' ? '자동' : '수동'}`, false);
                const r = await searchAndOpen(run, it);
                if (r === 'leaving') return;   // 검색 때문에 페이지가 새로 열림 → 새 페이지에서 이어감
                run = loadRun();
                // [v7.8] 이번 달 이미 등록된 승강기는 '점검대상' 목록에서 아예 빠짐(검색 0건 — 12-16 실측) → 그때도 전산 등록 확인
                //        등록돼 있으면 'already' 와 똑같이 완료 처리 · 안 보이면 예전처럼 "목록에 없어요"로 멈춤
                if (r === 'absent') {
                    LS.del(K_TASK);
                    const label = `${it.site}${it.unit ? ' ' + it.unit : ''}`;
                    showNotice(`${label}: 점검대상 목록에 없어요 → 이번 달 전산 등록 확인 중...`, false);
                    const v = it.row ? await sheetCall('verify', { row: it.row, id: it.id, conn: it.conn || '' }) : null;
                    run = loadRun();
                    if (!run || run.state !== 'running') return;
                    if (!(v && v.ok && v.registered)) { pauseRun(notFoundMsg(it.id)); return; }
                    run.done.push(it.id);
                    ui.markDone(it);
                    run.idx++; run.phase = 'search'; run.searchedAt = 0; run.msg = '';
                    const dm = /^\d{4}-(\d{2})-(\d{2})/.exec(v.date || '');
                    const when = `${dm ? (+dm[1]) + '/' + (+dm[2]) : v.date}${v.st ? ' ' + v.st + (v.en ? '~' + v.en : '') : ''}`;
                    const msg = `${label} 은 이미 전산 등록돼 있어요 (${when}${v.main ? ' · 주 ' + v.main : ''}) → 시트·웹앱에 반영했어요`;
                    saveRun(run);
                    showNotice(msg, false);
                    try { window.__eapLog && window.__eapLog('목록에 없음', msg); } catch (e) {}
                    ui.render();
                    await sleep(1200);
                    return runNext();
                }
                if (r === 'already') {   // [v7.0] 검색은 되는데 '점검하기' 버튼이 없음 = 이미 점검완료 → 멈추지 않고 건너뜀
                    LS.del(K_TASK);
                    // [v7.7] 전산 자료로 이번 달 등록을 바로 확인 → 등록됐으면 시트 J열 체크 + '등록데이터'에 전산 점검 시각 (웹앱 [등록]에도 보임)
                    //        등록이 안 보이면(점검제외·방금 등록해 전산 자료에 아직 없음) 예전처럼 건너뛰기만 함 (J열 안 건드림)
                    const label = `${it.site}${it.unit ? ' ' + it.unit : ''}`;
                    showNotice(`${label}: [점검하기] 버튼이 없어요 → 전산 등록 확인 중...`, false);
                    let v = null;
                    if (it.row) v = await sheetCall('verify', { row: it.row, id: it.id, conn: it.conn || '' });
                    run = loadRun();
                    if (!run || run.state !== 'running') return;
                    run.idx++; run.phase = 'search'; run.searchedAt = 0; run.msg = '';
                    let msg;
                    if (v && v.ok && v.registered) {
                        run.done.push(it.id);
                        ui.markDone(it);
                        const dm = /^\d{4}-(\d{2})-(\d{2})/.exec(v.date || '');
                        const when = `${dm ? (+dm[1]) + '/' + (+dm[2]) : v.date}${v.st ? ' ' + v.st + (v.en ? '~' + v.en : '') : ''}`;
                        msg = `${label} 은 이미 전산 등록돼 있어요 (${when}${v.main ? ' · 주 ' + v.main : ''}) → 시트·웹앱에 반영했어요`;
                    } else {
                        run.skipped.push(it.id);
                        msg = v && v.ok ? `${label}: [점검하기] 버튼이 없는데 전산 자료엔 이번 달 등록이 아직 안 보여요 (점검제외이거나 반영 전) → 건너뛰었어요. 오후 자동 확인 때 다시 봐요`
                            : `${label}: [점검하기] 버튼이 없어서 건너뛰었어요 (전산 등록 확인 실패${v && v.message ? ': ' + v.message : ''})`;
                    }
                    saveRun(run);
                    showNotice(msg, !(v && v.ok && v.registered));
                    try { window.__eapLog && window.__eapLog('점검하기 없음', msg); } catch (e) {}
                    ui.render();
                    await sleep(1500);
                    return runNext();
                }
                if (r === 'blocked') { LS.del(K_TASK); tapPause(); return; }   // [v7.8] 팝업 막힘 → [등록 창 열기]
                if (r !== 'opened') { LS.del(K_TASK); pauseRun(r); return; }
                run.phase = 'wait';
                run.openedAt = Date.now();
                run.tO = run.openedAt;   // [v7.8]
                saveRun(run);
                ui.render();
                showNotice(`${run.idx + 1}/${run.items.length} ${it.site}${it.unit ? ' ' + it.unit : ''} 등록 창 열림 · ${run.modeAtOpen === 'auto' ? '자동 등록 중' : '확인 후 [점검등록]을 눌러주세요'}`, false);
            }
            waitResult();
        }

        // 등록 창이 "성공" 또는 "닫힘"을 알려줄 때까지 기다림
        let lastTimingRaw = null;   // [v7.8]
        // [v7.8] 이 탭이 마지막으로 가려진 시각 — 폰에서 등록 창이 새 탭으로 열리면 이 탭이 가려짐 (= 창은 열렸음)
        let hiddenAt = 0;
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') hiddenAt = Date.now(); });
        async function waitResult() {
            while (true) {
                const run = loadRun();
                if (!run || run.state !== 'running' || run.phase !== 'wait') return;
                const it = run.items[run.idx];
                const res = LS.get(K_RESULT);
                if (res && res.no === it.id && res.at >= run.openedAt - 2000) {
                    LS.del(K_RESULT);
                    if (res.ok) {
                        run.done.push(it.id);
                        ui.markDone(it);   // [v7.0] 대기 창 목록에서 바로 뺌 (시트 반영·새로고침을 기다리지 않음)
                        run.idx++;
                        run.phase = 'search';
                        saveRun(run);
                        ui.render();
                        // 시트 J열 체크: 먼저 "보낼 것"에 적어두고 보냄 → 중간에 페이지가 새로고침돼도 다음에 다시 보냄
                        if (it.row) { const pend = LS.get(K_DONE) || []; pend.push({ row: it.row, id: it.id, conn: it.conn || '' }); LS.set(K_DONE, pend); }
                        flushDone();
                        await sleep(1500);   // 사이트가 목록을 새로고침하는 시간
                        return runNext();
                    }
                    if (res.defer && run.modeAtOpen === 'auto' && !it.deferred) {   // [v7.5] 자동이 멈춘 건 → 맨 뒤로 보내고(수동 표시) 다음 건을 먼저
                        LS.del(K_TASK);
                        it.deferred = true; it.deferWhy = String(res.msg || '').substring(0, 300);
                        run.items.push(run.items.splice(run.idx, 1)[0]);   // idx 는 그대로 = 다음 건이 현재 건이 됨
                        run.phase = 'search'; run.searchedAt = 0; run.msg = '';
                        saveRun(run);
                        ui.render();
                        showNotice(`${it.site}${it.unit ? ' ' + it.unit : ''} 은 자동이 멈춰서 맨 뒤로 미뤘어요: ${it.deferWhy.split('\n')[0]}`, true);
                        await sleep(2000);   // 등록 창이 닫히는 시간
                        return runNext();
                    }
                    pauseRun(res.msg || '등록 창이 닫혔어요 (등록 안 됨)');
                    return;
                }
                // 등록 창이 열리면 작업(K_TASK)을 가져가서 지움 → 15초 지나도 그대로면 창이 안 열린 것 (팝업 차단 등)
                // [v7.8] 폰은 6초 — 단, 등록 창이 열려서 이 탭이 가려졌으면(느린 인터넷에서 창이 늦게 뜨는 중) 기다림 (잘못 '탭 필요'로 바뀌지 않게)
                // 화면 안 창(폰)은 이 탭이 가려지지 않으므로 PC 처럼 넉넉히 (느린 인터넷에서 창 페이지가 늦게 뜸)
                if (Date.now() - run.openedAt > (PHONE && !frameOn() ? 6000 : frameOn() ? 25000 : 15000) && LS.getRaw(K_TASK) !== null &&
                    !(PHONE && !frameOn() && (hiddenAt >= run.openedAt || document.visibilityState === 'hidden'))) {
                    LS.del(K_TASK);
                    tapPause(PHONE ? '' : "주소창 오른쪽 '팝업 차단' 표시가 있으면 이 사이트 팝업 허용");   // [v7.8] 멈춤 대신 [등록 창 열기]
                    return;
                }
                if (Date.now() - run.openedAt > 30 * 60000) { pauseRun('등록 창에서 30분 동안 응답이 없어요'); return; }
                const tmRaw = LS.getRaw('EAP_TIMING');   // [v7.8] 등록 창이 시간을 새로 적었으면 대기 창 '이번 건' 줄 다시 그림
                if (tmRaw !== lastTimingRaw) { lastTimingRaw = tmRaw; ui.render(); }
                heartbeat();
                await sleep(500);
            }
        }

        function pauseRun(msg) {
            const run = loadRun();
            if (!run) return;
            run.state = 'paused';
            run.msg = msg;
            saveRun(run);
            ui.render();
            try { window.__eapLog && window.__eapLog('대기열 멈춤', msg); } catch (e) {}
            showNotice(run.tap ? msg : `멈춤: ${msg}`, !run.tap);
            const it = run.items[run.idx];
            attention(run.tap ? '▶ 등록 창 열기 필요' : '대기열 멈춤', `${it ? it.site + (it.unit ? ' ' + it.unit : '') + ' — ' : ''}${msg}`);   // [v7.8]
        }
        // [v7.8] 사람이 봐야 할 때: 탭 제목 표시 + (폰) 진동 + 알림 (화면이 다른 곳일 때만 알림)
        const baseTitle = document.title;
        function attention(title, body) {
            try { document.title = '● ' + title + ' · ' + (baseTitle || 'Elevator Auto Pro'); } catch (e) {}
            try { if (PHONE && navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
            if (document.visibilityState !== 'visible') {
                try { window.dispatchEvent(new CustomEvent('eap-notify', { detail: JSON.stringify({ title: 'Elevator Auto Pro — ' + title, body: String(body || '').slice(0, 200) }) })); } catch (e) {}
            }
        }
        function calm() { try { if (document.title !== baseTitle) document.title = baseTitle; } catch (e) {} }
        // [v7.8] 대기열이 도는 동안 화면 꺼짐 막기 (화면이 보일 때만 됨 — 다른 앱으로 가면 브라우저가 풀고, 돌아오면 다시 잡음)
        let wakeLock = null, wakeBusy = false;
        async function keepAwake() {
            if (wakeBusy) return;
            wakeBusy = true;
            try {
                const r = loadRun();
                const want = !!r && (r.state === 'running' || r.state === 'paused') && document.visibilityState === 'visible';
                if (r && r.state === 'running') calm();
                if (want && !wakeLock && navigator.wakeLock) {
                    wakeLock = await navigator.wakeLock.request('screen');
                    wakeLock.addEventListener('release', () => { wakeLock = null; });
                } else if (!want && wakeLock) { const w = wakeLock; wakeLock = null; await w.release(); }
            } catch (e) { wakeLock = null; }
            wakeBusy = false;
        }
        setInterval(keepAwake, 3000);
        document.addEventListener('visibilitychange', keepAwake);

        // [v4.1] 검색 → 목록 확인 → '점검하기' (목록에 없으면 절대 열지 않음)
        async function searchAndOpen(run, it) {
            const no = it.id;
            if (!/^\d{7}$/.test(no)) return `승강기번호(${no})가 7자리 숫자가 아니에요`;
            // 검색 때문에 페이지가 새로 열린 경우: 다시 검색하지 않고 결과만 확인 (무한 반복 방지)
            if (run.searchedAt && Date.now() - run.searchedAt < 60000) {
                const hit = await waitFor(() => findTargetRow(no), 5000);
                run.searchedAt = 0;
                saveRun(run);
                if (hit) return clickOpen(hit);   // [v7.8]
                return alreadyInTable(no) ? 'already' : 'absent';   // [v7.8] 목록에 없음도 전산 등록 확인부터
            }
            const input = await waitFor(findSearchInput, 5000);
            // [v7.8] 사이트가 검색칸(점검일자 년·월)을 다 채운 뒤에 검색 (페이지가 막 열렸을 때 바로 누르면 '점검일자는 필수입력' 알림 — 12-16 실측)
            //        + 사이트가 처음 목록을 받는 중(ajax)이면 끝날 때까지 (안 그러면 처음 목록이 검색 결과를 덮어씀)
            const formReady = () => {
                const y = document.getElementById('searchY'), m = document.getElementById('searchM');
                return (!y || y.value) && (!m || m.value) && (!window.jQuery || (window.jQuery.isReady && !window.jQuery.active)) ? true : null;
            };
            await waitFor(formReady, 6000, 50);
            await sleep(250);   // jQuery ready 처리기가 조금 늦게 목록 요청을 시작할 수 있어서 한 번 더 확인
            await waitFor(formReady, 4000, 50);
            const btn = input ? findSearchButton(input) : null;
            if (!input || !btn) return '검색칸이나 [검색] 버튼을 못 찾았어요 (사이트 화면이 바뀌었을 수 있음 → Claude에게 알려주세요)';
            input.value = no;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            const oldRows = new Set(document.querySelectorAll('tr'));
            let leaving = false;
            window.addEventListener('beforeunload', () => { leaving = true; });
            window.addEventListener('pagehide', () => { leaving = true; });
            run.searchedAt = Date.now();
            saveRun(run);
            const t0 = Date.now();
            btn.click();
            // [v7.8] 검색이 끝났는데 [점검하기] 줄이 없으면(0건·버튼 없는 줄) 10초를 다 기다리지 않고 바로 다음 단계
            const settled = () => Date.now() - t0 > 500 && (!window.jQuery || !window.jQuery.active) &&
                (/총\s*0\s*건/.test((document.body.innerText.match(/현재 페이지[^\n]*/) || [''])[0]) || alreadyInTable(no));
            const hit = await waitFor(() => leaving ? null
                : (findTargetRow(no, tr => !oldRows.has(tr) || Date.now() - t0 > 1500) || (settled() ? { none: true } : null)), 10000);
            if (leaving) return 'leaving';
            run.searchedAt = 0;
            saveRun(run);
            if (hit && hit.none) return alreadyInTable(no) ? 'already' : 'absent';
            if (hit) return clickOpen(hit);   // [v7.8]
            return alreadyInTable(no) ? 'already' : 'absent';   // [v7.8] 목록에 없음도 전산 등록 확인부터
        }
        // [v7.8] [점검하기] 누르기 → 브라우저가 팝업을 막았으면 'blocked'
        function clickOpen(hit) {
            if (PHONE && !tapping && !frameOn() && LS.getRaw('EAP_TAP_FIRST') === '1') return 'blocked';   // [v7.8] 이 폰은 탭이 필요 → 헛클릭 없이 바로 버튼 (화면 안 창이면 팝업이 아니라 해당 없음)
            popupBlockedAt = 0;
            hit.btn.click();
            return popupBlockedAt ? 'blocked' : 'opened';
        }
        // [v7.8] 팝업이 막혀서 멈춤 → 대기 창에 [등록 창 열기] (사람이 누른 순간 열면 브라우저가 허용)
        function tapPause(extra) {
            const r = loadRun();
            if (!r) return;
            r.tap = true;
            saveRun(r);
            const it = r.items[r.idx];
            pauseRun(`${r.idx + 1}/${r.items.length} ${it ? it.site + (it.unit ? ' ' + it.unit : '') : ''} — [▶ 등록 창 열기]를 눌러 주세요` + (extra ? ' · ' + extra : ''));
        }
        // [v7.8] [등록 창 열기] 버튼 — 이 함수는 버튼을 누른 그 순간(같은 흐름)에 사이트 [점검하기]를 누름
        let tapping = false;
        function openByTap() {
            tapping = true;
            try { openByTap2(); } finally { tapping = false; }
        }
        function openByTap2() {
            const r = loadRun();
            if (!r || r.idx >= r.items.length) return;
            const it = r.items[r.idx];
            const hit = findTargetRow(it.id);
            r.tap = false; r.msg = ''; r.state = 'running';
            if (!hit) {   // 목록에 그 승강기 줄이 안 보임 → 다시 검색부터 (검색 뒤 또 막히면 버튼이 다시 나옴)
                r.phase = 'search'; r.searchedAt = 0; saveRun(r); runNext(); return;
            }
            const t = taskFor(it);
            LS.set(K_TASK, t);
            r.phase = 'wait'; r.modeAtOpen = t.mode; r.openedAt = Date.now(); r.tO = r.openedAt;   // [v7.8]
            saveRun(r);
            if (clickOpen(hit) === 'blocked') {
                LS.del(K_TASK);
                tapPause('그래도 막히면 브라우저 설정에서 이 사이트 팝업 허용');
                return;
            }
            if (PHONE && !frameOn()) LS.set('EAP_TAP_FIRST', '1');   // [v7.8] 다음 건부터는 검색 뒤 바로 버튼 (팝업 허용으로 바꾸면 설정에서 [팝업 자동 시도])
            calm();
            ui.render();
            showNotice(`${r.idx + 1}/${r.items.length} ${it.site}${it.unit ? ' ' + it.unit : ''} 등록 창 열림 · ${t.mode === 'auto' ? '자동 등록 중' : '확인 후 [점검등록]을 눌러 주세요'}`, false);
            waitResult();
        }
        // [v7.0] 표에는 그 번호가 보이는데 [점검하기]만 없는 경우 (이미 점검완료·점검제외)
        function alreadyInTable(no) {
            return Array.from(document.querySelectorAll('tr')).some(tr => isVisible(tr) && tr.textContent.includes(no));
        }
        function notFoundMsg(no) {
            // [v5] 표의 줄에서만 찾음 (맨 위 안내 띠에도 번호가 적혀 있어서 body 전체로 찾으면 틀림)
            const inTable = Array.from(document.querySelectorAll('tr')).some(tr => isVisible(tr) && tr.textContent.includes(no));
            return inTable
                ? `${no} 는 검색은 되지만 '점검하기' 버튼이 없어요 (이미 점검완료·점검제외일 수 있음)`
                : `${no} 는 점검대상 목록에 없어요 (전산 미등록 → 사무실·본사에 요청). 등록 창은 열지 않았어요`;
        }


        // ---------------- 오른쪽 아래 "등록 대기" 창 ----------------
        function buildPanel() {
            const host = document.createElement('div');
            host.id = 'eap-panel-host';
            host.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483646;';
            document.body.appendChild(host);
            const root = host.attachShadow({ mode: 'open' });   // 사이트 글꼴·버튼 모양이 섞이지 않게 따로 그림
            root.innerHTML = `<style>
                :host { all: initial; }
                * { box-sizing: border-box; font-family: "Malgun Gothic", "Apple SD Gothic Neo", sans-serif; }
                .pill { border: none; border-radius: 22px; background: #1d4ed8; color: #fff; font-size: 14px; font-weight: 700; padding: 10px 16px; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.3); }
                .box { width: 340px; max-height: 70vh; display: flex; flex-direction: column; background: #fff; color: #111827; border-radius: 14px; box-shadow: 0 4px 18px rgba(0,0,0,.28); overflow: hidden; font-size: 13px; }
                .head { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: #1d4ed8; color: #fff; font-weight: 700; font-size: 14px; }
                .head .sp { flex: 1; }
                .head button { border: none; background: rgba(255,255,255,.2); color: #fff; border-radius: 8px; padding: 4px 8px; cursor: pointer; font-size: 12px; }
                .body { padding: 10px 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
                .modes { display: flex; gap: 4px; padding: 3px; background: #e5e7eb; border-radius: 10px; }
                .modes button { flex: 1; height: 32px; border: none; border-radius: 8px; background: none; font-size: 14px; font-weight: 700; color: #4b5563; cursor: pointer; }
                .modes button.on { background: #fff; color: #111827; box-shadow: 0 1px 2px rgba(0,0,0,.15); }
                .modes button.on.auto { background: #fef3c7; color: #92400e; }
                .note { font-size: 12px; color: #4b5563; line-height: 1.5; }
                .warn { font-size: 12px; color: #b91c1c; line-height: 1.5; }
                .caution { font-size: 12px; color: #92400e; background: #fffbeb; border-radius: 6px; padding: 4px 6px; line-height: 1.5; }
                .row { display: flex; align-items: center; gap: 6px; }
                .row .sp { flex: 1; }
                .link { border: none; background: none; color: #1d4ed8; cursor: pointer; font-size: 12px; padding: 0; }
                .list { display: flex; flex-direction: column; gap: 2px; max-height: 34vh; overflow-y: auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 4px; }
                .item { display: flex; align-items: center; gap: 6px; padding: 5px 6px; border-radius: 6px; font-size: 13px; cursor: pointer; }
                .item:hover { background: #f3f4f6; }
                .item.off { color: #9ca3af; }
                .item.cur { background: #eff6ff; font-weight: 700; }
                .item .t { width: 84px; flex: 0 0 auto; color: #374151; font-variant-numeric: tabular-nums; }
                .item .n { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
                .item .s { flex: 0 0 auto; font-size: 11px; }
                .day { font-size: 11px; color: #6b7280; padding: 4px 6px 0; }
                .btns { display: flex; gap: 6px; }
                .btns button { flex: 1; height: 38px; border: 1px solid #d1d5db; border-radius: 10px; background: #fff; font-size: 14px; cursor: pointer; color: #111827; }
                .btns button.primary { background: #1d4ed8; border-color: #1d4ed8; color: #fff; font-weight: 700; }
                .btns button.danger { color: #b91c1c; }
                .btns button.primary.auto { background: #b45309; border-color: #b45309; }   /* [v7.1] 자동은 다른 색 */
                .day { display: flex; align-items: center; }
                .day .sp { flex: 1; }
                .step { font-size: 12px; color: #1d4ed8; background: #eff6ff; border-radius: 6px; padding: 4px 6px; line-height: 1.5; }
                .hint { font-size: 12px; color: #92400e; line-height: 1.5; }
                .names { font-size: 12px; color: #4b5563; line-height: 1.6; padding-left: 4px; white-space: pre-line; }
                .btns button:disabled { opacity: .45; cursor: default; }
                .status { font-size: 13px; font-weight: 700; }
            </style><div id="wrap"></div>`;
            const wrap = root.getElementById('wrap');
            const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };

            let queue = null;            // 서버 대기 목록 (null = 아직 / false = 지원 안 함)
            let checkedAt = '';
            let loading = false;
            const unchecked = new Set(); // 사용자가 체크 해제한 승강기번호
            let open = LS.getRaw(K_OPEN) !== 'false';
            // 등록한 건 — 시트 대기 목록이 그 건을 뺄 때까지(최대 하루) 이 브라우저에 기억 → 체크·시작에서 빼고 '시트 반영 대기'로 보여 줌
            //   (예전엔 이 페이지 메모리에 2분만 → 폰에서 여러 건을 하면 앞 건들이 다시 '등록 대기'로 보였음)
            const JUST_MS = 24 * 3600000;
            const jkey = it => (it.conn || '') + '|' + it.id;
            const justAll = () => {
                const o = LS.get(K_JUST), out = {};
                if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (o[k] && Date.now() - o[k].at < JUST_MS) out[k] = o[k]; });
                return out;
            };
            const justListed = () => Object.keys(justAll()).filter(k => Array.isArray(queue) && queue.some(q => jkey(q) === k)).map(k => justAll()[k]);
            let resyncing = false;       // 시트에 다시 반영하는 중
            let syncNote = '';           // 마지막 시트 반영 결과 한 줄
            let retryTimer = null;
            let starting = false;
            let stale = 0;               // [v7.2] 지난번에 받아 둔 목록을 보여 주는 중이면 그 시각 (최신으로 받으면 0) — 이때는 시작·체크 막음
            try { const qc = LS.get('EAP_QCACHE'); if (qc && Array.isArray(qc.items) && qc.at && Date.now() - qc.at < 12 * 3600000) { queue = qc.items; checkedAt = qc.checkedAt || ''; stale = qc.at; } } catch (e) {}
            let helpOpen = false;          // [v7.1] 모드 설명 펼침
            let armAuto = false;           // [v7.1] 자동 시작을 한 번 눌러 확인 대기 중
            let lastOpen = false;          // [v7.1] 지난 진행 현장 이름 펼침
            let panelW = Number(LS.getRaw('EAP_PANEL_W')) || 340;   // [v7.1] 창 폭         // [v7.0] 시작 버튼을 한 번 누른 뒤 중복 클릭 막기
            // [v7.4] 지금 로그인한 계정이 그 시트(조)의 점검자가 아니면 그 건은 목록에서 뺌 (설정을 아직 못 받은 시트는 판단하지 않음 → 깜박임 방지)
            const otherTeam = it => {
                const login = pageLoginId();
                if (!login || !CFG[it.conn]) return false;
                return !nameOfId(CFG[it.conn].ids, login);
            };
            const hidden = it => !!justAll()[jkey(it)];
            // 시트에 반영 중 / 목록 받는 중. (못 보낸 J열 체크가 남아 있어도 막지 않음 — 연결 문제로 계속 남을 수 있어 버튼이 영영 안 풀리면 안 됨)
            const syncing = () => loading || flushing || resyncing || !!stale || queue === null;   // [v7.2] 처음 받기 전에도 시작 막음
            function markDone(it) {
                const o = justAll();
                o[jkey(it)] = { id: it.id, row: it.row || null, conn: it.conn || '', site: it.site || '', unit: it.unit || '', at: Date.now() };
                LS.set(K_JUST, o);
                render();
            }
            // 등록했는데 시트 대기 목록에 아직 남은 건 → J열 체크를 다시 보내고, 그래도 남으면 전산 자료로 등록 확인(verify — 등록됐으면 시트가 J열 체크)
            //   방금 등록한 건은 공공데이터에 늦게 올라와 verify 로는 아직 안 보일 수 있음 → 남은 건 안내 + [시트에 다시 반영]
            async function resyncJust() {
                if (resyncing) return justListed();
                resyncing = true; syncNote = ''; render();
                let left = [];
                try {
                    await flushDone();
                    await loadQueue();
                    left = justListed();
                    for (const j of left) {
                        if (!j.row) continue;
                        const r = await sheetCall('done', { row: j.row, id: j.id, conn: j.conn });
                        if (!r) logErr('J열 체크', `${j.id} 다시 보내기 실패 (시트 연결)`);
                        else if (r.ok === false) logErr('J열 체크', `${j.id} 시트가 체크 안 함: ${r.message || ''}`);
                    }
                    if (left.length) { await loadQueue(); left = justListed(); }
                    for (const j of left) { if (j.row) await sheetCall('verify', { row: j.row, id: j.id, conn: j.conn }); }
                    if (left.length) { await loadQueue(); left = justListed(); }
                    if (left.length) {
                        syncNote = `⚠ 등록은 됐는데 시트에 아직 반영 안 된 ${left.length}건 — [시트에 다시 반영]을 눌러 주세요 (계속 안 되면 시트의 자동 등록 확인 때 반영돼요)`;
                        logErr('J열 체크', `시트 대기 목록에 남은 ${left.length}건: ${left.map(j => j.id).join(', ')}`);
                    }
                } finally {
                    resyncing = false;
                    try {   // 지난 진행 줄의 '시트 반영 n/n' 도 새로
                        const r = loadRun();
                        if (r && r.state === 'done' && r.sync) { r.sync.left = left.filter(j => r.done.indexOf(j.id) !== -1).length; saveRun(r); }
                    } catch (e) {}
                    render();
                }
                return left;
            }

            async function loadQueue(again) {
                loading = true;
                render();
                // [v6.1] [새로고침]을 눌렀는데 시트 설정을 아직 못 받은 상태(연결 코드 없음·연결 실패)면 설정부터 다시 받음
                //        (설정 화면에서 코드를 넣고 돌아온 경우 — 페이지를 새로고침하지 않아도 점검자 아이디까지 받음)
                if (again === true) { CONNS = []; await loadConfig(); }   // [v6.6] [새로고침]이면 연결된 시트 목록·설정부터 다시 (설정 화면에서 시트를 더했을 수 있음)
                // [v6.6] 시트마다 대기 목록 → 항목에 시트 id·이름을 붙여 합침 (날짜·시각 순)
                if (flushPromise) await flushPromise;   // [v7.0] J열 체크를 보내는 중이면 끝난 뒤에 받음
                const all = []; let anyOk = false; checkedAt = '';
                const okConns = new Set();   // 대기 목록을 받은 시트 (그 시트 목록에서 빠진 '등록함' 건은 반영 끝으로 봄)
                try {   // [v7.0] 중간에 오류가 나도 '불러오는 중'이 영영 남지 않게
                    // [v7.2] 시트가 여러 개여도 동시에 물어봄 (차례로 물으면 시트 수만큼 느려짐). 대기 목록 읽기는 시트를 바꾸지 않아 순서가 상관없음
                    const results = await Promise.all(CONNS.map(c => sheetCall('queue', { conn: c.id }).then(res => ({ c: c, res: res }), () => ({ c: c, res: null }))));
                    results.forEach(({ c, res }) => {
                        if (res && Array.isArray(res.items)) {
                            anyOk = true; okConns.add(c.id);
                            if (res.checkedAt && (!checkedAt || res.checkedAt < checkedAt)) checkedAt = res.checkedAt;
                            res.items.forEach(it => all.push(Object.assign({}, it, { conn: c.id, sheet: (CFG[c.id] && CFG[c.id].sheet) || c.s || '' })));
                        }
                    });
                } catch (e) { console.log('[Elevator Auto Pro] 대기 목록 오류: ' + (e && e.message)); }
                loading = false;
                all.sort((x, y) => (String(x.date) + (x.planned ? x.start : '99')).localeCompare(String(y.date) + (y.planned ? y.start : '99')));
                queue = anyOk ? all : false;
                stale = 0;   // [v7.2] 이제 최신 (못 받았으면 queue=false 라 지난번 목록은 안 보임)
                if (anyOk) LS.set('EAP_QCACHE', { at: Date.now(), checkedAt: checkedAt, items: all });
                {   // 시트 목록에서 빠진 '등록함' 건 = 시트 반영 끝 → 기억에서 지움
                    const o = justAll(); let ch = false;
                    Object.keys(o).forEach(k => { if (okConns.has(o[k].conn) && !all.some(q => jkey(q) === k)) { delete o[k]; ch = true; } });
                    if (ch || LS.getRaw(K_JUST) !== JSON.stringify(o)) LS.set(K_JUST, o);
                }
                render();
                try { tryIntent(); } catch (e) { console.log('[Elevator Auto Pro] 웹앱 요청 오류: ' + (e && e.message)); }   // [v7.9]
                // [v7.0] 방금 등록한 건이 서버 목록에 아직 있으면(시트 반영이 늦음) 4초 뒤 한 번 더 받음 (최대 3번)
                if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
                if (queue && queue.some(hidden) && (loadQueue.tries = (again === 'retry' ? (loadQueue.tries || 0) + 1 : 1)) <= 3) {
                    retryTimer = setTimeout(() => { retryTimer = null; const r = loadRun(); if (!(r && (r.state === 'running' || r.state === 'paused'))) loadQueue('retry'); }, 4000);
                }
            }

            // [v7.9] 폰 웹앱 [전산 등록 시작]으로 들어온 요청 — 폰판(shim)이 window.__EAP_INTENT__ = { m:'manual'|'auto', d:'YYYY-MM-DD', at } 로 넘김
            //   PC 확장은 이 값을 만들지 않음 → PC 동작은 그대로
            //   · 수동: 그 날짜 + 지금 로그인 계정 건으로 바로 시작 (이 대기열만 수동 고정)
            //   · 자동: 바로 시작하지 않음 (주소로 들어온 요청이라) → 그 날짜만 골라 두고 대기 창에서 [자동]·[시작]을 사람이 누름
            let intent = window.__EAP_INTENT__ || null;
            function tryIntent() {
                if (!intent) return;
                if (syncing() || !Array.isArray(queue)) {   // 시트 반영·목록 받기가 끝나지 않았으면 1.5초 뒤 다시 (최대 8번)
                    if ((tryIntent.n = (tryIntent.n || 0) + 1) <= 8) setTimeout(tryIntent, 1500);
                    return;
                }
                const it0 = intent; intent = null; window.__EAP_INTENT__ = null;   // 한 번만
                if (!it0.at || Date.now() - it0.at > 10 * 60000) return;   // 10분 넘은 요청은 버림
                const r0 = loadRun();
                if (r0 && (r0.state === 'running' || r0.state === 'paused')) { showNotice('이미 진행 중인 대기열이 있어서 웹앱 요청은 건너뛰었어요', true); return; }
                const day = /^\d{4}-\d{2}-\d{2}$/.test(it0.d || '') ? it0.d : '';
                const vis = queue.filter(it => !hidden(it) && !otherTeam(it));
                vis.forEach(it => { if (day && it.date !== day) unchecked.add(ukey(it)); else unchecked.delete(ukey(it)); });
                const auto = it0.m === 'auto';
                const picked = vis.filter(it => !unchecked.has(ukey(it)) && !loginBlock(it) && !(auto && autoBlockReason(it)));
                open = true; LS.set(K_OPEN, 'true');
                if (!picked.length) { render(); showNotice(`${day ? md(day) + ' ' : ''}등록할 대기 건이 없어요 (이미 등록됐거나 지금 로그인한 계정 건이 아니에요)`, true); return; }
                if (auto) {
                    render();
                    showNotice(`웹앱에서 고른 ${md(day)} ${picked.length}건 — 자동 등록은 안전을 위해 여기서 ${getMode() === 'auto' ? '' : '[자동]을 고르고 '}[▶ 시작]을 눌러 주세요`, true);
                    attention('자동 등록 확인', '대기 창에서 [시작]을 눌러 주세요');
                    return;
                }
                const run = newRun(picked, '웹앱');
                run.forceMode = 'manual';
                saveRun(run); render(); runNext();
            }

            const label = it => `${CONNS.length > 1 && it.sheet ? '[' + it.sheet.replace(/\s*점검(시트|표).*$/, '') + '] ' : ''}${it.site}${it.unit ? ' ' + it.unit : ''}`;   // [v6.6] 여러 시트면 앞에 시트 이름
            const ukey = it => (it.conn || '') + '|' + it.id;   // [v6.6]
            const md = d => { const m = /^\d{4}-(\d{2})-(\d{2})/.exec(d || ''); return m ? `${+m[1]}/${+m[2]}` : (d ? d + '일' : ''); };

            function render() {
                wrap.innerHTML = '';
                const run = loadRun();
                const busy = run && (run.state === 'running' || run.state === 'paused');
                if (!open) {
                    const pill = el('button', 'pill', busy ? `Auto Pro · ${run.state === 'paused' ? '멈춤' : '진행'} ${run.idx + 1}/${run.items.length}`
                        : `Auto Pro · 대기 ${queue ? queue.filter(it => !hidden(it) && !otherTeam(it)).length : '…'}`);
                    pill.onclick = () => { open = true; LS.set(K_OPEN, 'true'); render(); };
                    wrap.appendChild(pill);
                    return;
                }
                const box = el('div', 'box');
                box.style.width = Math.min(panelW, Math.max(280, window.innerWidth - 32)) + 'px';   // [v7.1]
                const head = el('div', 'head');
                head.appendChild(el('span', '', 'Elevator Auto Pro · 등록 대기'));
                head.appendChild(el('span', 'sp'));
                const gear = el('button', '', '설정');   // [v6] 연결 코드 넣는 화면
                gear.onclick = openSettings;
                head.appendChild(gear);
                const wbtn = el('button', '', panelW >= 440 ? '좁게' : '넓게');   // [v7.1] 창 폭
                wbtn.onclick = () => { panelW = panelW >= 440 ? 340 : 460; LS.set('EAP_PANEL_W', String(panelW)); render(); };
                head.appendChild(wbtn);
                const fold = el('button', '', '접기');
                fold.onclick = () => { open = false; LS.set(K_OPEN, 'false'); render(); };
                head.appendChild(fold);
                box.appendChild(head);
                const body = el('div', 'body');

                // [v6] 시트 연결 상태
                if (LINK.state === 'nocode') {   // [v6.1] 연결 코드 없음 → 시트를 안 부름
                    const w = el('div', 'caution', '이 PC 에 연결 코드가 아직 없어요. [설정]에 점검 시트의 연결 코드를 넣은 뒤 아래 [새로고침]을 눌러 주세요. ');
                    const b = el('button', 'link', '설정 열기'); b.onclick = openSettings; w.appendChild(b);
                    body.appendChild(w);
                } else if (LINK.state === 'code') {
                    // [v6.6] 연결된 시트(조)들 + 지금 로그인한 계정
                    const ok = CONNS.filter(c => CFG[c.id]);
                    body.appendChild(el('div', 'note', ok.map(c => `${CFG[c.id].sheet}(${Object.keys(CFG[c.id].ids).join('·')})`).join(' / ') + ' · 주점검자 = 로그인한 계정'));
                    const login = pageLoginId();
                    if (login) {
                        const mine = ok.filter(c => nameOfId(CFG[c.id].ids, login));
                        if (mine.length) body.appendChild(el('div', 'note', `지금 로그인: ${nameOfId(CFG[mine[0].id].ids, login)} → ${mine.map(c => CFG[c.id].sheet).join('·')} 건만 등록돼요`));
                        else body.appendChild(el('div', 'warn', `지금 로그인한 계정(${login})은 연결된 어느 시트 점검자도 아니에요 → 로그아웃 후 맞는 계정으로 로그인해 주세요`));
                    }
                    if (LINK.msg) body.appendChild(el('div', 'caution', `시트 확인: ${LINK.msg}`));
                    ok.forEach(c => { if (CFG[c.id].msg) body.appendChild(el('div', 'caution', `${CFG[c.id].sheet} '설정' 탭 확인: ${CFG[c.id].msg}`)); });
                } else if (LINK.state === 'old') {   // [v6.1] 예비값이 없어졌으니 안내도 바꿈
                    body.appendChild(el('div', 'caution', "시트 웹앱이 v5 전 버전이라 점검자 아이디를 못 받아요 → 보조점검자는 직접 골라 주세요. (시트의 자체점검등록.gs v5 저장 → '새 버전'으로 배포)"));
                } else if (LINK.state === 'fail') {
                    const w = el('div', 'warn', `시트 연결 안 됨: ${LINK.msg} `);
                    const b = el('button', 'link', '설정 열기'); b.onclick = openSettings; w.appendChild(b);
                    body.appendChild(w);
                }

                // 모드
                const mode = getMode();
                const modes = el('div', 'modes');
                const bM = el('button', mode === 'manual' ? 'on' : '', '수동');
                const bA = el('button', mode === 'auto' ? 'on auto' : '', '자동');
                bM.onclick = () => { LS.set(K_MODE, 'manual'); render(); };
                bA.onclick = () => { LS.set(K_MODE, 'auto'); render(); };
                modes.appendChild(bM); modes.appendChild(bA);
                body.appendChild(modes);
                const hb = el('button', 'link', helpOpen ? '모드 설명 접기' : '모드 설명 보기 (?)');   // [v7.1] 긴 설명은 접어 둠
                hb.onclick = () => { helpOpen = !helpOpen; render(); };
                body.appendChild(hb);
                if (helpOpen) body.appendChild(el('div', 'note', mode === 'auto'
                    ? '자동: 점검항목을 다 불러온 뒤 [점검등록]·확인·완료까지 자동. 점검항목은 사이트에 채워진 값(지난달 결과) 그대로 제출해요. B·C 항목, 지연사유, 시간 계획 없는 건은 멈추고 직접 하게 해요. 넘어온 지 8개월 이하·리모델링(설치·수시검사) 8개월 이하 현장은 수동만.'
                    : '수동: 일자·시간·보조점검자·동의까지 넣어요. 점검항목 확인 후 [점검등록]은 직접 → 창이 닫히면 다음 건이 열려요.'));

                if (busy) {
                    // 진행 중 / 멈춤
                    const st = el('div', 'status', run.state === 'paused'
                        ? `멈춤 (${run.idx + 1}/${run.items.length})`
                        : `진행 중 ${run.idx + 1}/${run.items.length} · 완료 ${run.done.length}건`);
                    body.appendChild(st);
                    if (run.state === 'paused' && run.msg) {
                        body.appendChild(el('div', 'warn', run.msg));
                        const m = run.msg;   // [v7.1] 멈춘 이유별 다음 행동 안내
                        const nx = /로그인|계정|자격|다른 조/.test(m) ? '→ 국가승강기정보센터에서 로그아웃 후 맞는 계정으로 로그인한 뒤 [다시 시도]'
                            : /목록에 없|전산 미등록/.test(m) ? '→ 이 건은 [건너뛰기] (전산 미등록이면 사무실·본사에 요청)'
                            : /이미 점검완료|버튼이 없/.test(m) ? '→ 이미 끝난 건일 수 있어요. [건너뛰기]'
                            : run.tap ? '→ [▶ 등록 창 열기]를 누르면 바로 열려요 (매번 누르기 싫으면 브라우저 설정에서 이 사이트 팝업 허용)'   // [v7.8]
                            : /팝업/.test(m) ? '→ 주소창 오른쪽 팝업 차단을 허용한 뒤 [다시 시도]'
                            : /닫혔어요/.test(m) ? '→ 등록이 됐으면 [건너뛰기], 안 됐으면 [다시 시도]' : '';
                        if (nx) body.appendChild(el('div', 'hint', nx));
                    } else if (run.state === 'running') {   // [v7.1] 지금 어느 단계인지
                        body.appendChild(el('div', 'step', run.phase === 'wait'
                            ? (run.modeAtOpen === 'auto' ? '② 등록 창에서 자동 입력·등록 중' : '② 등록 창 열림 — 내용 확인 후 [점검등록]을 눌러 주세요')
                            : '① 목록에서 검색해 등록 창을 여는 중'));
                    }
                    {   // [v7.8] 이번 건 걸린 시간 (검색 → 창 열림 → 입력 끝 → 점검항목)
                        const cur = run.items[run.idx], tm = LS.get('EAP_TIMING');
                        const sec = ms => (ms / 1000).toFixed(1) + '초';
                        const parts = [];
                        if (run.tS && run.tO) parts.push('검색→창 ' + sec(run.tO - run.tS));
                        if (cur && tm && tm.no === cur.id && run.tO && tm.fill >= run.tO) {
                            parts.push('창→입력 ' + sec(tm.fill - run.tO));
                            if (tm.items) parts.push('점검항목 ' + sec(tm.items - run.tO));
                        }
                        if (parts.length) body.appendChild(el('div', 'note', '이번 건: ' + parts.join(' · ')));
                    }
                    const list = el('div', 'list');
                    run.items.forEach((it, i) => {
                        const row = el('div', 'item' + (i === run.idx ? ' cur' : ''));
                        row.appendChild(el('span', 't', `${md(it.date)} ${it.planned ? it.start : '시간X'}`));
                        row.appendChild(el('span', 'n', label(it)));
                        const s = run.done.indexOf(it.id) !== -1 ? '완료' : run.skipped.indexOf(it.id) !== -1 ? '건너뜀' : i === run.idx ? (run.state === 'paused' ? '멈춤' : '진행') : it.deferred ? '수동 대기' : '';   // [v7.5] 자동이 멈춰 뒤로 미룬 건
                        row.appendChild(el('span', 's', s));
                        list.appendChild(row);
                    });
                    body.appendChild(list);
                    const btns = el('div', 'btns');
                    if (run.state === 'paused' && run.tap) {   // [v7.8] 팝업이 막힌 건 → 누르면 바로 등록 창
                        const op = el('button', 'primary', '▶ 등록 창 열기');
                        op.onclick = openByTap;
                        btns.appendChild(op);
                    }
                    if (run.state === 'paused') {
                        const retry = el('button', run.tap ? '' : 'primary', '다시 시도');
                        retry.onclick = () => { const r = loadRun(); r.tap = false; r.state = 'running'; r.phase = 'search'; r.searchedAt = 0; r.msg = ''; saveRun(r); runNext(); };
                        const skip = el('button', '', '건너뛰기');
                        skip.onclick = () => { const r = loadRun(); r.tap = false; r.skipped.push(r.items[r.idx].id); r.idx++; r.state = 'running'; r.phase = 'search'; r.searchedAt = 0; r.msg = ''; saveRun(r); runNext(); };
                        btns.appendChild(retry); btns.appendChild(skip);
                    }
                    const stop = el('button', 'danger', '멈춤');
                    stop.onclick = () => { const r = loadRun(); r.state = 'stopped'; saveRun(r); LS.del(K_TASK); render(); showNotice('대기열을 멈췄어요', true); loadQueue(); };
                    btns.appendChild(stop);
                    body.appendChild(btns);
                } else {
                    // 대기 목록
                    const info = el('div', 'row');
                    info.appendChild(el('span', 'sp', stale ? `지난번 목록 (${new Date(stale).getMonth() + 1}/${new Date(stale).getDate()} ${String(new Date(stale).getHours()).padStart(2, '0')}:${String(new Date(stale).getMinutes()).padStart(2, '0')}) · 최신으로 확인하는 중...`
                        : loading || queue === null ? '대기 목록 불러오는 중...'
                        : queue === false ? '대기 목록을 못 받았어요'
                        : `등록 대기 ${queue ? queue.filter(it => !otherTeam(it) && !hidden(it)).length : 0}건${checkedAt ? ` · 전산 확인 ${md(checkedAt)} ${checkedAt.substring(11, 16)}` : ''}`));
                    const reload = el('button', 'link', '새로고침');
                    reload.onclick = () => loadQueue(true);   // [v6.1] 설정을 못 받은 상태면 설정도 다시
                    info.appendChild(reload);
                    body.appendChild(info);
                    if (queue === false && LINK.state !== 'nocode') {   // [v6.1] 코드 없음은 위 노란 안내로 충분
                        body.appendChild(el('div', 'warn', LINK.state === 'fail' ? '시트에 연결이 안 돼서 대기 목록을 못 받았어요 (위 안내 참고)'
                            : '시트에 붙은 자체점검등록.gs v4 를 저장하고 "새 버전"으로 배포해야 대기 목록이 나와요. (J열 체크로 1건씩은 지금도 돼요)'));
                    }
                    const sy = syncing();   // [v7.0] 시트에 반영 중이거나 목록을 받는 중이면 체크칸·시작 버튼을 막음
                    const vis = queue ? queue.filter(it => !hidden(it) && !otherTeam(it)) : queue;   // [v7.0] 방금 등록한 건은 뺀 목록
                    {   // 등록은 끝났는데 시트 대기 목록에 아직 남은 건 — 체크칸 없이 따로 보여 줌
                        const jl = justListed();
                        if (jl.length) {
                            const jb = el('div', 'row');
                            jb.appendChild(el('span', 'sp', `✓ 등록함 · 시트 반영 대기 ${jl.length}건: ${jl.map(j => j.site + (j.unit ? ' ' + j.unit : '')).join(', ')}`));
                            const rb = el('button', 'link', resyncing ? '반영하는 중…' : '시트에 다시 반영');
                            rb.disabled = resyncing;
                            rb.onclick = () => { resyncJust(); };
                            jb.appendChild(rb);
                            body.appendChild(jb);
                        }
                        if (syncNote && jl.length) body.appendChild(el('div', 'warn', syncNote));
                    }
                    const nOther = queue ? queue.filter(otherTeam).length : 0;   // [v7.4]
                    if (nOther) body.appendChild(el('div', 'note', `다른 조 건 ${nOther}개는 목록에서 뺐어요 (지금 로그인한 계정의 조만 보여요)`));
                    if (vis && vis.length) {
                        const list = el('div', 'list');
                        let lastDay = '';
                        vis.forEach(it => {
                            if (it.date !== lastDay) {
                                const dh = el('div', 'day'); dh.appendChild(el('span', 'sp', md(it.date) + ' 점검일자'));   // [v7.1] 날짜별 전체 선택·해제
                                const dayItems = vis.filter(x => x.date === it.date && !(mode === 'auto' && autoBlockReason(x)) && !loginBlock(x));
                                const allOn = dayItems.length > 0 && dayItems.every(x => !unchecked.has(ukey(x)));
                                if (dayItems.length > 1 && !sy) {
                                    const tg = el('button', 'link', allOn ? '이 날 전체 해제' : '이 날 전체 선택');
                                    tg.onclick = () => { dayItems.forEach(x => { if (allOn) unchecked.add(ukey(x)); else unchecked.delete(ukey(x)); }); render(); };
                                    dh.appendChild(tg);
                                }
                                list.appendChild(dh); lastDay = it.date;
                            }
                            const autoBlocked = mode === 'auto' && !!autoBlockReason(it);   // [v5.2]
                            const lb = loginBlock(it);   // [v6.6] 지금 로그인 계정으로 못 하는 건
                            const on = !unchecked.has(ukey(it)) && !autoBlocked && !lb;
                            const row = el('label', 'item' + (on ? '' : ' off'));
                            const cb = el('input');
                            cb.type = 'checkbox'; cb.checked = on; cb.disabled = autoBlocked || !!lb || sy;
                            cb.onchange = () => { if (cb.checked) unchecked.delete(ukey(it)); else unchecked.add(ukey(it)); render(); };
                            row.appendChild(cb);
                            row.appendChild(el('span', 't', it.planned ? `${it.start}~${it.end}` : '시간 계획 없음'));
                            const nm = el('span', 'n', label(it)); nm.title = label(it); row.appendChild(nm);   // [v7.1] 마우스를 올리면 전체 이름
                            // [v5.2] 인수·리모델링 이유는 수동 모드에서도 보여줌 (점검항목을 더 꼼꼼히 보라는 뜻)
                            const sr = it.manual ? shortReason(it.manual) : '';
                            if (lb) {   // [v6.6]
                                const badge = el('span', 's', lb);
                                badge.style.color = '#b91c1c';
                                badge.title = '지금 국가승강기정보센터 로그인 계정으로는 이 건을 등록할 수 없어요 (로그아웃 → 맞는 계정으로 로그인)';
                                row.appendChild(badge);
                            } else if (autoBlocked || sr) {
                                const badge = el('span', 's', autoBlocked ? (sr ? `수동·${sr}` : '수동만') : sr);
                                badge.title = autoBlockReason(it);
                                if (sr) badge.style.color = '#92400e';
                                row.appendChild(badge);
                            }
                            list.appendChild(row);
                        });
                        body.appendChild(list);
                    }
                    const picked = vis ? vis.filter(it => !unchecked.has(ukey(it)) && !(mode === 'auto' && autoBlockReason(it)) && !loginBlock(it)) : [];   // [v6.6]
                    const btns = el('div', 'btns');
                    const start = el('button', 'primary', sy ? (stale ? '최신 목록 확인 중… 잠시만요' : '시트에 반영하는 중… 잠시만요') : picked.length ? `▶ ${picked.length}건 ${mode === 'auto' ? '자동' : '수동'}으로 시작` : '시작할 건이 없어요');
                    if (mode === 'auto') start.classList.add('auto');   // [v7.1] 자동은 다른 색
                    if (armAuto && mode === 'auto' && picked.length) start.textContent = '⚠ 자동으로 ' + picked.length + '건 등록합니다 — 한 번 더 누르면 시작';
                    start.disabled = !picked.length || sy;
                    start.onclick = () => {
                        if (starting || syncing()) return;   // [v7.0] 연타·반영 중 클릭 무시
                        if (mode === 'auto' && !armAuto) { armAuto = true; render(); setTimeout(() => { if (armAuto) { armAuto = false; render(); } }, 6000); return; }   // [v7.1] 자동은 한 번 더 확인
                        armAuto = false;
                        const r0 = loadRun(); if (r0 && (r0.state === 'running' || r0.state === 'paused')) return;
                        starting = true; start.disabled = true;
                        saveRun(newRun(picked, '대기열')); runNext();
                        setTimeout(() => { starting = false; }, 3000);
                    };
                    btns.appendChild(start);
                    body.appendChild(btns);
                    if (run && run.state === 'done' && (run.done.length || run.skipped.length)) {   // [v7.1] 지난 진행 현장 이름 (접이식)
                        const lb2 = el('button', 'link', (lastOpen ? '▾ ' : '▸ ') + '지난 진행 현장 보기');
                        lb2.onclick = () => { lastOpen = !lastOpen; render(); };
                        body.appendChild(lb2);
                        if (lastOpen) body.appendChild(el('div', 'names', run.items.map(x => (run.done.indexOf(x.id) !== -1 ? '✓ ' : run.skipped.indexOf(x.id) !== -1 ? '↷ ' : '· ') + label(x)).join('\n')));
                    }
                    if (run && run.state === 'done') body.appendChild(el('div', 'note', `지난 진행: 완료 ${run.done.length}건${run.skipped.length ? ` · 건너뜀 ${run.skipped.length}건` : ''}` +
                        (run.sync ? (run.sync.left ? ` · 시트 반영 ${run.sync.n - run.sync.left}/${run.sync.n}` : ` · 시트 반영 ${run.sync.n}/${run.sync.n} ✓`) : '')));
                }
                box.appendChild(body);
                wrap.appendChild(box);
            }

            return { render: render, loadQueue: loadQueue, markDone: markDone, resyncJust: resyncJust };
        }
    }


    // ============================================================
    // [케이스 2] 등록 창 (selfCheckConfirm.do)
    // ============================================================
    else if (currUrl.includes("selfCheckConfirm.do")) {
        await domReady();

        const data = LS.get(K_TASK);
        if (!data) return;                               // 손으로 연 등록 창이면 아무것도 안 함
        LS.del(K_TASK);                                  // 1회용
        const tPop = Date.now();   // [v7.8] 등록 창이 작업을 받은 시각 (시간 재기)
        if (data.at && Date.now() - data.at > 5 * 60000) return;   // [v5] 5분 넘은 작업은 무시 (엉뚱한 창에 입력 방지)

        // [v4.2] 이 창이 그 승강기가 맞는지
        const elNoInput = await waitFor(() => document.getElementById('elevatorNo'), 3000, 50);
        const pageNo = elNoInput ? String(elNoInput.value).trim()
            : ((document.querySelector('.title_box h2') || {}).textContent || '').replace(/.*승강기번호\s*:\s*/, '').trim();
        const wantNo = String(data.fData || '').trim();
        if (!wantNo || pageNo !== wantNo) {
            showNotice(`이 등록 창은 ${pageNo || '(번호 확인 안 됨)'} 이라서, ${wantNo || '(번호 없음)'} 자동 입력을 하지 않았어요.`, true);
            return;
        }

        const mode = data.mode === 'auto' ? 'auto' : 'manual';
        let mainName = '';   // [v6.6] 주점검자 = 로그인한 계정 (아래 0) 에서 정함)
        let subName = '';
        // [v6] 아이디는 리스트 페이지가 시트 '설정'에서 받아 작업에 넣어 줌
        // [v6.1] 확장 안 예비 아이디는 없앰 → 이름·아이디를 못 받았으면 빈 값 (보조는 직접 선택, 자동은 멈춤)
        let mainId = '';
        let subId = '';
        const nextText = data.left > 0 ? ` · 다음 ${data.left}건 대기` : '';

        // [v5] 리스트 페이지에 결과 알리기: 등록 성공 / 성공 없이 창 닫힘
        let reported = false;
        let success = false;
        let lastAlert = '';
        const report = (ok, msg, defer) => {   // [v7.5] defer = 자동이 멈춰서 이 건을 뒤로 미룸 (리스트 페이지가 나머지를 먼저 진행)
            if (reported) return;
            reported = true;
            LS.set(K_RESULT, { no: wantNo, ok: ok, msg: msg || '', defer: defer === true, at: Date.now() });
        };
        let hooked = false;
        window.addEventListener('pagehide', () => report(false, hooked ? '등록 창이 닫혔어요 (등록 안 됨)'
            : '등록 창이 닫혔어요. 등록이 됐으면 [건너뛰기], 안 됐으면 [다시 시도]'));

        // [v5] 사이트 안내창(gfn_openAlert)을 엿봐서 "점검 등록에 성공" 을 알아챔
        await waitFor(() => (window.jQuery && window.jQuery.isReady) ? true : null, 5000, 50);
        await sleep(300);   // 사이트 시작 코드(안내 팝업 띄우기 등)가 먼저 끝나게
        hooked = typeof window.gfn_openAlert === 'function';
        if (hooked) {
            const orig = window.gfn_openAlert;
            window.gfn_openAlert = function (msg, cb) {
                const text = String(msg || '');
                if (/점검 등록에 성공/.test(text)) {
                    success = true;
                    report(true, '');
                    if (mode === 'auto' && typeof cb === 'function') {
                        showNotice(`등록 완료 → 창을 닫아요${nextText}`, false);
                        // 사이트가 완료 기록을 보내는 중일 수 있어서 통신이 끝난 뒤 창 닫기 (사이트 원래 순서: 목록 새로고침 → 창 닫기)
                        waitFor(() => (!window.jQuery || window.jQuery.active === 0) ? true : null, 10000, 100)
                            .then(() => setTimeout(cb, 500));
                        return;
                    }
                } else {
                    lastAlert = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
                }
                return orig.apply(this, arguments);
            };
        }

        const problems = [];
        const done = [];

        // 0) [v6.6] 로그인 계정 확인 — 조(시트)가 안 맞거나 계획 주점검자와 다르면 아무것도 안 넣고 멈춤 (수동·자동 모두)
        {
            const team = data.team && typeof data.team === 'object' ? data.team : {};
            const names = Object.keys(team);
            const idEl = await waitFor(() => document.getElementById('userId'), 3000, 50);
            const loginId = idEl ? String(idEl.value || '').trim() : '';
            const who = names.find(n => String(team[n] || '') === loginId) || '';
            const sheetName = data.sheet || '점검 시트';
            let stop = '';
            if (!names.length) stop = `${sheetName} 의 점검자 표('설정' 탭)를 못 받았어요 → 등록 대기 창의 시트 연결 안내를 확인해 주세요`;
            else if (!loginId) stop = '국가승강기정보센터 로그인 아이디를 이 창에서 못 읽었어요 → 다시 로그인한 뒤 해 주세요';
            else if (!who) stop = `이 건은 ${sheetName}(${names.join('·')}) 건인데, 지금 국가승강기정보센터에 로그인한 계정(${loginId})은 이 조 점검자가 아니에요 → 로그아웃 후 ${names.join(' 또는 ')} 계정으로 로그인해 주세요`;
            else if (Array.isArray(data.mainOk) && data.mainOk.length && data.mainOk.indexOf(who) === -1) stop = `${who} 님은 자체점검 자격이 없어 주점검자로 등록할 수 없어요 → 로그아웃 후 ${data.mainOk.join(' 또는 ')} 계정으로 로그인해 주세요 (${who} 님은 부점검자로 들어가요)`;   // [v6.7]
            else if (data.planMain && data.planMain !== who) stop = `계획된 주점검자는 ${data.planMain} 인데, 지금 로그인은 ${who} 예요 → ${data.planMain} 계정으로 로그인하거나 웹앱 [등록]에서 주점검자를 ${who}(으)로 바꿔 주세요`;
            if (stop) {
                showNotice(`⛔ 점검등록 중단 — ${stop}`, true);
                report(false, '로그인 확인: ' + stop);
                return;   // 일자·시간·보조점검자 아무것도 안 넣음 · 자동 모드도 여기서 끝
            }
            mainName = who; mainId = loginId;
            const pick = [data.sub, data.defSub, data.defMain].find(n => n && n !== who && own(team, n)) || names.find(n => n !== who) || '';
            subName = pick; subId = pick ? String(team[pick] || '') : '';
            done.push(`주 ${who}(로그인 계정)`);
        }

        // 1) 처음 뜨는 '세부 판정 방법' 안내 팝업 닫기 (등록 창 안의 작은 창만 닫음, 등록 창 자체는 안 닫음)
        await runStep(
            "안내 팝업 닫기",
            () => {
                const base = document.querySelector('.popup_wrapper[data-popupid="popBaseDetailView"]');
                if (base && base.offsetWidth > 0) return base.querySelector('.pop_close, .btn-cancel');
                return Array.from(document.querySelectorAll('.popup_wrapper .pop_close, .popup_wrapper .btn-cancel')).find(el => el.offsetWidth > 0);
            },
            (btn) => btn.click(),
            1500
        );

        // 2) 동의
        const agreed = await runStep("동의 체크", () => document.getElementById('agreecheck'),
            (el) => { if (!el.checked) el.click(); return el.checked; });
        if (!agreed) problems.push('동의 체크가 안 됐어요');

        // 3) 계정 확인 + 보조점검자
        const loginId = ((document.getElementById('userId') || {}).value || '').trim();
        // [v6.6] 주점검자·조 확인은 위 0) 에서 끝남
        if (loginId && loginId === subId) {
            problems.push(`로그인한 계정이 보조점검자(${subName})와 같아서 보조점검자는 넣지 않았어요 → 직접 선택`);
        } else {
            await runStep("보조점검자 탭", () => document.querySelector('input[name="subSelchkDiv"][value="1"]'),
                (el) => { if (!el.checked) el.click(); });
            const subOk = !!subId && await runStep("점검자 선택", () => document.getElementById('subSelchkUsid'), (el) => {   // [v6] 아이디 모르면 안 고름
                if (!Array.from(el.options).some(o => o.value === subId)) return false;
                el.value = subId;
                el.dispatchEvent(new Event('change', { bubbles: true }));
                return el.value === subId;
            });
            if (subOk) done.push(`보조 ${subName}`);
            else problems.push(subId ? `보조점검자 목록에서 ${subName}(${subId})를 못 찾았어요 → 직접 선택`
                : subName ? `보조점검자 ${subName} 전산 아이디가 시트 '설정' 탭에 없어요 → 직접 선택`   // [v6]
                : `보조점검자를 시트에서 못 받았어요 (리스트 화면 대기 창의 시트 연결 안내 확인) → 직접 선택`);   // [v6.1]
        }

        // 4) 시간
        const fields = [['selStartTime', data.sH], ['selStartMin', data.sM], ['selEndTime', data.eH], ['selEndMin', data.eM]];
        let timeOk = true;
        for (const [id, val] of fields) {
            const want = (val === undefined || val === null || String(val).trim() === '' || isNaN(Number(val))) ? null : String(Number(val));
            if (want === null) { timeOk = false; continue; }
            const ok = await runStep(`${id} 입력`,
                () => document.getElementById(id) || document.querySelector(`select[name="${id}"]`),
                (el) => { el.value = want; el.dispatchEvent(new Event('change', { bubbles: true })); return el.value === want; });
            if (!ok) timeOk = false;
        }
        const timeText = `${hm(data.sH, data.sM)}~${hm(data.eH, data.eM)}`;
        if (timeOk) done.push(timeText);
        else problems.push('시작·완료 시간이 일부 안 들어갔어요 → 직접 확인');

        // 5) 일자 (맨 마지막)
        const searchYm = ((document.getElementById('searchYm') || {}).value || '').trim();
        const ymd = toYmd(data.date, searchYm);
        const dateInput = document.getElementById('selchkEndDate');
        const niceDate = s => `${+s.substring(4, 6)}/${+s.substring(6, 8)}`;
        let dateOk = false;
        if (!dateInput) {
            problems.push("'일자' 칸을 못 찾았어요 → 직접 확인");
        } else if (!ymd) {
            problems.push(`일자는 손대지 않았어요 (지금 ${niceDate(dateInput.value || '00000000')}) → 직접 확인`);
        } else if (!isRealDate(ymd) || ymd.substring(0, 6) !== searchYm) {
            problems.push(`시트 날짜(${ymd})가 이번 점검월(${searchYm})이 아니라서 일자는 안 넣었어요 → 직접 선택`);
        } else if (ymd > todayYmd()) {
            problems.push(`시트 날짜(${niceDate(ymd)})가 오늘 이후라서 일자는 안 넣었어요 (사이트에서 막힘)`);
        } else {
            if (String(dateInput.value).replace(/-/g, '') !== ymd) {
                dateInput.value = ymd;
                dateInput.dispatchEvent(new Event('change', { bubbles: true }));   // 사이트의 selectDate(this) 가 규칙·입력기한 확인
            }
            await sleep(300);   // [v7.8] 500 → 300 (selectDate 는 그 자리에서 끝남)
            const nowVal = String(dateInput.value).replace(/-/g, '');
            if (nowVal !== ymd) {
                problems.push(`일자 ${niceDate(ymd)} 를 사이트가 받아주지 않았어요 → 안내창 확인`);
            } else {
                dateOk = true;
                done.unshift(`일자 ${niceDate(ymd)}`);
                // [v7.8] 사이트 fn_isSelChkDay 가 일자 바꾸는 그 순간 slowDiv 를 정함(서버 안 부름) → 위 0.3초 뒤면 이미 정해져 있음 (예전 3초 기다림)
                const slow = await waitFor(() => { const s = document.getElementById('slowDiv'); return s && s.style.display !== 'none' ? s : null; }, 400, 50);
                if (slow) problems.push("점검일 기준 입력기한이 지나서 '지연사유'를 골라야 해요 → 직접 선택");
            }
        }
        const summary = done.length ? `넣은 내용: ${done.join(' · ')}` : '';

        // ---------- 수동 모드: 여기까지 (등록은 직접) ----------
        if (mode === 'manual') {
            // [v5.2] 넘어온 지·리모델링 8개월 이하 현장 안내
            const manualWhy = data.manual
                ? `\n(${data.manual} 현장 → ${getMode() === 'auto' ? '자동 대신 수동, ' : ''}3·6개월 항목이 이번 달 차례인지 직접 확인)`
                : '';
            const why = manualWhy + (data.planned === false
                ? (getMode() === 'auto' ? '\n(시간표 계획이 없는 건이라 자동 대신 수동이에요 → 시간 확인)' : '\n(시간표 계획이 없는 건 → 시간 확인)')
                : '');
            const deferNote = data.deferWhy ? `\n(앞에서 자동이 멈춘 이유: ${String(data.deferWhy).split('\n')[0]})` : '';   // [v7.5] 보류했다가 다시 연 건
            const baseRed = problems.length > 0;
            const baseMsg = baseRed ? `${summary}\n확인 필요: ${problems.join(' / ')}${why}${deferNote}`
                                    : `${summary}\n점검항목 확인 후 [점검등록]을 직접 눌러주세요${nextText}${why}${deferNote}`;
            showNotice(baseMsg, baseRed);
            const tFill = Date.now();
            LS.set('EAP_TIMING', { no: wantNo, pop: tPop, fill: tFill, items: 0 });   // [v7.8] 시간 재기
            // [v5.1] 점검항목을 다 불러오면 주기별 요약을 띠에 덧붙임 (손으로 확인할 때 참고)
            const tk = await waitChecklist();
            LS.set('EAP_TIMING', { no: wantNo, pop: tPop, fill: tFill, items: tk ? Date.now() : 0 });   // [v7.8]
            if (tk) {
                const chk = analyzeChecklist(tk);
                const warn = chk.blank ? `\n⚠ 결과가 비어 있는 점검항목 ${chk.blank}개 → 직접 골라주세요` : '';
                showNotice(`${baseMsg}\n${chk.text}${warn}`, baseRed || chk.blank > 0);
            }
            return;
        }

        // ---------- 자동 모드 ----------
        const stopAuto = (why) => {
            try { window.__eapLog && window.__eapLog('자동 멈춤', why); } catch (e) {}
            showNotice(`${summary}\n자동 등록 멈춤: ${why}\n→ 직접 확인 후 [점검등록]을 누르면 대기열은 이어서 진행돼요`, true);
        };
        // [v7.5] 최종 [점검등록]을 누르기 전에 걸린 건은 멈추지 않고 '보류' → 창을 닫고 나머지 건을 계속, 마지막에 수동으로 다시 열어 줌
        //        (최종 제출 뒤 완료를 못 확인한 건만 예전처럼 멈추고 직접 확인 — 등록됐을 수 있어서)
        const deferAuto = (why) => {
            showNotice(`${summary}\n자동 등록 멈춤: ${why}\n→ 이 건은 뒤로 미루고 다음 건을 먼저 해요 (마지막에 수동으로 다시 열어 드려요)`, true);
            report(false, why, true);
            try { window.__eapLog && window.__eapLog('자동 보류', why); } catch (e) {}
            setTimeout(() => { try { window.close(); } catch (e) {} }, 1200);
        };
        if (problems.length) { deferAuto(problems.join(' / ')); return; }
        if (!hooked) { deferAuto('사이트 안내창 구조가 달라서 완료를 확인할 수 없어요'); return; }
        if (!dateOk) { deferAuto('일자가 확인되지 않았어요'); return; }
        if (!mainId) { deferAuto(`주점검자${mainName ? ' ' + mainName : ''} 전산 아이디를 몰라서 로그인 계정을 확인할 수 없어요 (시트 '설정' 탭)`); return; }   // [v6] [v6.1] 이름이 비어도
        if (!loginId) { deferAuto('로그인 계정을 확인할 수 없어요'); return; }

        // (1) 점검항목을 사이트가 다 불러올 때까지 기다림 (숨은 칸 selItemToken2 개수가 더 안 늘어나면 끝)
        showNotice(`${summary}\n자동 등록: 점검항목 불러오는 중...`, false);
        const tokens = await waitChecklist();
        if (!tokens) { deferAuto('점검항목을 다 불러오지 못했어요 (20초)'); return; }
        const bc = tokens.filter(v => /\|[BC]$/.test(v));
        if (bc.length) { deferAuto(`B(주의관찰)·C(긴급수리) 항목이 ${bc.length}개 있어요 → 특이사항을 적어야 해요`); return; }
        // [v5.1] 결과가 비어 있거나, 화면에 체크된 값과 실제 제출될 값(숨은 칸)이 다르면 멈춤
        const chk = analyzeChecklist(tokens);
        if (chk.blank) { deferAuto(`결과가 비어 있는 점검항목이 ${chk.blank}개 있어요 → 직접 골라주세요\n${chk.text}`); return; }
        if (chk.mismatch) { deferAuto(`점검항목 ${chk.mismatch}개가 화면 표시와 제출될 값이 달라요 → 직접 확인\n${chk.text}`); return; }
        const slowNow = document.getElementById('slowDiv');
        if (slowNow && slowNow.style.display !== 'none') { deferAuto('지연사유를 골라야 해요'); return; }

        // (2) [점검등록] → 사이트가 확인 창(입력정보 확인)을 띄움
        const saveBtn = Array.from(document.querySelectorAll('button')).find(b => /Save\(\)/.test(b.getAttribute('onclick') || ''));
        if (!saveBtn) { deferAuto('[점검등록] 버튼을 못 찾았어요'); return; }
        showNotice(`${summary}\n자동 등록: ${chk.text} → [점검등록]`, false);
        lastAlert = '';
        saveBtn.click();
        const info = await waitFor(() => {
            if (lastAlert) return 'alert';
            const w = document.querySelector('.popup_wrapper[data-popupid="popInfo"]');
            return w && w.offsetWidth > 0 ? w : null;
        }, 4000, 100);
        if (!info || info === 'alert') { deferAuto(lastAlert ? `사이트 안내: ${lastAlert}` : '확인 창이 안 떴어요'); return; }

        // (3) 확인 창 내용이 계획과 같은지 본 뒤 [점검등록]
        const infoDate = ((document.getElementById('info_selchkDate') || {}).textContent || '').replace(/\s/g, '');
        const infoSub = ((document.getElementById('info_subNm') || {}).textContent || '');
        // [v6.1] 빈 이름·아이디는 "들어 있음"으로 치지 않음 (''.indexOf 는 늘 0 이라서)
        const subSeen = (!!subName && infoSub.indexOf(subName) !== -1) || (!!subId && infoSub.indexOf(subId) !== -1);
        if (infoDate !== `${ymd}(${timeText})` || !subSeen) {
            deferAuto(`확인 창 내용이 달라요 (${infoDate} / ${infoSub.trim()})`);
            return;
        }
        const confirmBtn = info.querySelector('.btn-confirm');
        if (!confirmBtn) { deferAuto('확인 창의 [점검등록] 버튼을 못 찾았어요'); return; }
        lastAlert = '';
        confirmBtn.click();

        // (4) 완료 기다리기 (성공하면 위 안내창 엿보기가 창을 닫음)
        const fin = await waitFor(() => success ? 'ok' : (lastAlert ? 'alert' : null), 60000, 200);
        if (fin !== 'ok') stopAuto(lastAlert ? `사이트 안내: ${lastAlert}` : '1분 안에 완료 안내가 안 왔어요 → 목록에서 등록됐는지 확인');

        // [v5.1] 점검항목을 주기별로 세기
        //  - 결과: 숨은 칸 selItemToken2 ("코드|A") = 실제로 제출되는 값
        //  - 주기: 점검항목 표의 '주기(개월)' 칸 (라디오 name="term_코드" 가 있는 줄의 5번째 칸)
        function analyzeChecklist(tokens) {
            const res = {};
            tokens.forEach(v => { const p = String(v).split('|'); res[p[0]] = p[1] || ''; });
            const groups = {};
            document.querySelectorAll('input[type="radio"][name^="term_"]').forEach(r => {
                const code = r.name.substring(5);
                if (!groups[code]) {
                    const tr = r.closest('tr');
                    const td = tr && tr.children[4];
                    groups[code] = { checked: '', cycle: td ? td.textContent.replace(/\s/g, '') : '' };
                }
                if (r.checked) groups[code].checked = r.value;
            });
            const LABEL = { A: 'A', B: 'B', C: 'C', D: '제외', E: '없음' };
            const by = {};
            let blank = 0, mismatch = 0;
            Object.keys(res).forEach(code => {
                const r = res[code];
                const g = groups[code];
                if (!/^[A-E]$/.test(r)) { blank++; return; }
                if (g && g.checked && g.checked !== r) mismatch++;
                const cyc = g && /^\d+$/.test(g.cycle) ? g.cycle : '?';
                if (!by[cyc]) by[cyc] = {};
                by[cyc][r] = (by[cyc][r] || 0) + 1;
            });
            Object.keys(groups).forEach(code => { if (!(code in res)) blank++; });   // 화면에는 있는데 제출 값이 없는 항목
            const order = c => (c === '?' ? 999 : Number(c));
            const parts = Object.keys(by).sort((a, b) => order(a) - order(b)).map(c =>
                `${c === '?' ? '주기?' : c + '개월'} ` + ['A', 'B', 'C', 'D', 'E'].filter(k => by[c][k]).map(k => LABEL[k] + by[c][k]).join(' '));
            return { total: Object.keys(res).length, blank: blank, mismatch: mismatch,
                     text: `점검항목 ${Object.keys(res).length}개 · ${parts.join(' / ')}` };
        }

        async function waitChecklist() {
            const box = await waitFor(() => document.getElementById('itemCheck2'), 5000, 100);
            if (!box) return null;
            let last = -1, since = Date.now();
            const start = Date.now();
            while (Date.now() - start < 20000) {
                const list = Array.from(box.querySelectorAll('input[name="selItemToken2"]')).map(i => String(i.value));
                if (list.length > 0 && list.length === last) {
                    if (Date.now() - since > 800) return list;
                } else {
                    last = list.length;
                    since = Date.now();
                }
                await sleep(150);
            }
            return null;
        }
    }
})();

})(); } catch (e) { console.warn('[Elevator Auto Pro 폰] ' + (e && e.message || e)); } }

}

/*EAP_BODY_END*/
});
/*EAP_END 7.9.9*/
