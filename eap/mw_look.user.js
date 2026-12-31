// ==UserScript==
// @name         민원24 화면 구조 복사 (한 번 쓰고 지움)
// @namespace    elevator-auto-pro-minwon-look
// @version      1.1
// @description  민원24 신청 화면에 어떤 칸이 있는지만 글로 복사 — 적은 값·이름·전화번호는 담지 않고, 어디로도 보내지 않음
// @match        https://minwon.koelsa.or.kr/portal/*
// @match        https://serfroste.github.io/Work/eap/mw.html*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==
/*
 * 하는 일: [화면 구조 복사]를 누를 때만, 지금 화면의 칸 이름·종류·버튼·화면 코드를 모아 클립보드에 넣음 (누를 때마다 이어 붙임)
 * 안 하는 일: 칸을 채우거나 버튼을 누르지 않음 · 서버로 보내지 않음 · 적은 값과 표 안의 글(건물·사람 이름)은 읽지 않음
 */
(function () {
    'use strict';
    if (location.hostname === 'serfroste.github.io') { document.documentElement.setAttribute('data-eap-mwlook', '1'); return; }   // 안내 화면에 '설치됨' 표시만
    if (/\/portal\/(login|user\/|main)/.test(location.pathname)) return;   // 로그인·회원정보 화면에서는 안 함
    var KEY = 'EAP_MW_LOOK';

    function mask(t) {
        return String(t || '')
            .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '(메일)')
            .replace(/01\d[-. ]?\d{3,4}[-. ]?\d{4}/g, '(전화)')
            .replace(/\d{6,}/g, '(숫자)')
            .replace(/[A-Za-z0-9_\-]{32,}/g, '(긴값)');
    }
    function txt(e, n) { return mask((e.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, n || 60); }
    // 화면 코드 속 글: 사람 이름일 수 있는 짧은 한글과 이름·전화·주소 칸에 넣는 값은 지움
    function code(t) {
        return mask(t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, ''))
            .replace(/(["'])[가-힣]{2,4}\1/g, '$1○○$1')
            .replace(/((?:nm|name|user|tel|hp|phone|mbtl|addr|email|csrf|token)\w*["']?\s*\]?\s*[:=]\s*)(["'])[^"'\n]*\2/gi, '$1$2$2')
            .replace(/((?:\.val|\.text|\.html|\.value)\s*\(\s*)(["'])[^"'\n]*[가-힣][^"'\n]*\2/g, '$1$2$2')
            .replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n');
    }
    function labelOf(e) {
        var l = e.id && document.querySelector('label[for="' + CSS.escape(e.id) + '"]');
        if (l && !(l.closest('td') && /checkbox|radio/.test(e.type || ''))) return txt(l, 40);
        var row = e.closest('tr'), th = row && row.querySelector('th');
        return th ? txt(th, 40) : '';
    }
    function look() {
        var box = document.querySelector('#container') || document.body, out = ['# ' + location.pathname + ' ' + mask(location.search)];
        box.querySelectorAll('h1,h2,h3,h4,h5,th,legend').forEach(function (e) { var t = txt(e, 50); if (t) out.push(e.tagName.toLowerCase() + ': ' + t); });
        box.querySelectorAll('form').forEach(function (f) { out.push('form ' + (f.id || f.name || '') + ' ' + (f.method || '') + ' ' + mask(f.getAttribute('action')) + ' ' + (f.enctype || '')); });
        box.querySelectorAll('input,select,textarea').forEach(function (e) {
            var a = [e.tagName.toLowerCase(), e.type || '', 'name=' + (e.name || ''), 'id=' + (e.id || '')];
            ['accept', 'maxlength', 'capture', 'onchange', 'onclick'].forEach(function (k) { var v = e.getAttribute(k); if (v !== null) a.push(k + '=' + code(v).slice(0, 120)); });
            ['multiple', 'required', 'readOnly', 'disabled'].forEach(function (k) { if (e[k]) a.push(k); });
            if (e.type !== 'hidden') { a.push('이름표=' + labelOf(e)); if (e.placeholder) a.push('안내=' + mask(e.placeholder).slice(0, 60)); if (!e.offsetParent) a.push('(안 보임)'); }
            out.push(a.join(' '));
        });
        box.querySelectorAll('button,a[onclick],a[href^="javascript"],input[type=button],input[type=submit]').forEach(function (e) {
            if (e.closest('td')) { out.push('표 안 버튼 ' + code(e.getAttribute('onclick') || e.getAttribute('href') || '').replace(/(["'])[^"']*\1/g, "''").slice(0, 120)); return; }
            out.push('버튼 [' + txt(e, 30) + '] id=' + (e.id || '') + ' ' + code(e.getAttribute('onclick') || '').slice(0, 160));
        });
        var js = '';
        document.querySelectorAll('script:not([src])').forEach(function (s) { if (/CfApp|file|submit|ajax/i.test(s.textContent)) js += '\n' + code(s.textContent); });
        document.querySelectorAll('script[src]').forEach(function (s) { var u = s.getAttribute('src'); if (/^\/portal\//.test(u)) out.push('script ' + u.split('?')[0]); });
        return out.filter(function (x, i, l) { return l.indexOf(x) === i; }).join('\n').slice(0, 12000) + '\n--- 화면 코드' + js.slice(0, 18000);
    }
    var host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:12px;bottom:16px;z-index:2147483000';
    var root = host.attachShadow({ mode: 'open' }), b = document.createElement('button'), ta = document.createElement('textarea');
    b.style.cssText = 'font:700 15px sans-serif;padding:12px 16px;border:0;border-radius:12px;background:#2563eb;color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.35)';
    ta.style.cssText = 'display:none;width:80vw;height:30vh;margin-bottom:8px;font-size:12px';
    ta.readOnly = true;
    var n = 0; try { n = (sessionStorage.getItem(KEY) || '').split('\n=====\n').length - 1; } catch (e) {}
    b.textContent = '화면 구조 복사' + (n ? ' (' + n + '개 담음)' : '');
    b.onclick = function () {
        var all = '';
        try { all = sessionStorage.getItem(KEY) || ''; } catch (e) {}
        all = (all + look() + '\n=====\n').slice(-90000);
        try { sessionStorage.setItem(KEY, all); } catch (e) {}
        n = all.split('\n=====\n').length - 1;
        var ok = function () { b.textContent = '✓ 복사됨 (' + n + '개 담음)'; };
        var no = function () { ta.style.display = 'block'; ta.value = all; ta.focus(); ta.select(); b.textContent = '위 글을 모두 복사해 주세요'; };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(ok, no); else no();
    };
    root.appendChild(ta); root.appendChild(b);
    document.documentElement.appendChild(host);
})();
