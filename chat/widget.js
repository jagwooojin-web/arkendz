// 아켄즈 상담 창. 어느 페이지에든 이 한 줄로 붙는다:
//   <script src="/chat/widget.js" data-api="https://…/chat" data-mode="bubble" defer></script>
//   data-mode="page"  : 화면 전체가 상담 창 (arkendz.com/chat/)
//   data-mode="bubble": 오른쪽 아래 버튼을 누르면 열리는 창 (홈페이지에 붙일 때)
// 답은 서버(chat-worker)가 만든다. 이 파일에는 키가 없다. 서버가 실패하면 메일 안내를 띄운다.
(() => {
  const me = document.currentScript;
  const API = me.dataset.api || '';
  const MODE = me.dataset.mode === 'page' ? 'page' : 'bubble';
  const MAIL = 'woojin.arkendz@gmail.com';
  const STARTERS = (me.dataset.starters || '어떤 작업을 맡길 수 있나요?|비용은 얼마인가요?|어떻게 진행되나요?|수정은 몇 번까지 되나요?|환불은 어떤 경우에 되나요?').split('|');
  const KEY = 'akc-log';
  // 대화 하나를 묶는 무작위 번호(이 탭에서만). 기록을 대화별로 모아 보는 데만 쓴다
  let SID = ''; try { SID = sessionStorage.getItem('akc-sid') || ''; } catch (_) {}
  if (!/^[a-z0-9]{8,32}$/.test(SID)) { SID = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join(''); try { sessionStorage.setItem('akc-sid', SID); } catch (_) {} }

  // 올릴 때마다 붙는 ?v= 를 css 에도 붙인다
  const css = document.createElement('link'); css.rel = 'stylesheet'; const u = new URL('widget.css', me.src); u.search = new URL(me.src).search; css.href = u.href; document.head.append(css);

  // 복사: 새 방식(clipboard)이 막힌 곳(앱 안 브라우저, 일부 폰 브라우저)에서는 옛 방식으로 한 번 더 해 본다
  const oldCopy = t => { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.append(ta); ta.select(); ta.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {} ta.remove(); return ok; };
  const copy = t => { const ok = oldCopy(t); if (ok) return Promise.resolve(true); return navigator.clipboard ? navigator.clipboard.writeText(t).then(() => true, () => false) : Promise.resolve(false); };
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  // 글 안의 메일 주소는 눌러서 메일을 쓸 수 있게 한다(HTML 로 넣지 않고 글과 링크를 이어 붙인다)
  const withLinks = (el, text) => {
    text.replace(/\*\*/g, '').split(/([\w.+-]+@[\w-]+\.[\w.]+)/).forEach((part, i) => {
      if (i % 2) {   // 메일 앱이 없는 컴퓨터에서는 mailto 가 아무 일도 안 한다: 누르면 주소를 복사해 두고 '복사됨'을 보여 준다
        const a = h('a', '', part); a.href = `mailto:${part}?subject=${encodeURIComponent('[아켄즈] 문의')}`;
        a.addEventListener('click', () => copy(part).then(ok => { if (ok) { a.dataset.copied = '1'; setTimeout(() => delete a.dataset.copied, 2500); } }));
        el.append(a);
      }
      else el.append(document.createTextNode(part));
    });
    return el;
  };

  // 뼈대
  const root = h('div', `akc ${MODE}`);
  // 꾸밈(css)이 오기 전에는 숨긴다: 느린 연결에서 꾸밈 없는 상담 창이 화면에 잠깐 비치던 것
  root.style.display = 'none'; css.addEventListener('load', () => { root.style.display = ''; });
  const box = h('section', 'akc-box'); box.setAttribute('aria-label', '아켄즈 챗봇');
  const head = h('header', 'akc-head');
  // 질문을 하나 누르면 처음 목록이 사라진다. 이 버튼으로 목록과 대화를 오간다(대화는 지워지지 않는다)
  const back = h('button', 'akc-back'); back.type = 'button'; back.hidden = true;
  head.append(back, h('span', 'akc-mark', '[A–Z]'), h('span', 'akc-name', '아켄즈 챗봇'));
  // 메일로 문의: 주소를 복사하고 대화창에 안내를 띄운 뒤 메일 앱도 열어 본다(메일 앱이 없으면 복사한 주소로 보내면 된다)
  const mail = h('button', 'akc-mail', '메일로 문의'); mail.type = 'button'; head.append(mail);
  mail.addEventListener('click', async () => {
    const ok = await copy(MAIL);
    show('note', (ok ? `메일 주소를 복사했어요: ${MAIL}\n메일 앱이 열리지 않으면 쓰시는 메일에 붙여 넣어 보내 주세요.` : `메일 주소: ${MAIL}`) + '\n만들고 싶은 것, 원하는 일정, 예산을 함께 적어 주시면 더 빨리 안내드립니다.');
    location.href = `mailto:${MAIL}?subject=${encodeURIComponent('[아켄즈] 문의')}`;
  });
  const log = h('div', 'akc-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite');
  const hello = h('div', 'akc-hello');
  hello.append(h('p', 'akc-say', 'If you can name it, I can make it.'),
    h('p', 'akc-lede', '아켄즈에 맡기기 전에 궁금한 것을 물어보세요. 진행 방식, 비용 안내, 수정과 환불까지 바로 답해 드립니다.'));
  const qs = h('ul', 'akc-qs');
  STARTERS.forEach(q => { const li = h('li'); const b = h('button', '', q); b.type = 'button'; b.addEventListener('click', () => send(q)); li.append(b); qs.append(li); });
  hello.append(qs); log.append(hello);
  const form = h('form', 'akc-form');
  const input = h('textarea', 'akc-in'); input.rows = 1; input.maxLength = 600; input.placeholder = '궁금한 것을 적어 주세요'; input.setAttribute('aria-label', '질문');
  const btn = h('button', 'akc-send', '보내기'); btn.type = 'submit';
  form.append(input, btn);
  const fine = h('p', 'akc-fine', 'AI 상담원이 답합니다. 정확한 견적과 일정은 메일로 안내드립니다. 상담 내용은 더 나은 답을 위해 90일 동안 보관합니다.');
  box.append(head, log, form, fine);

  if (MODE === 'page') { root.append(box); }
  else {
    // 정부24처럼 오른쪽 아래 둥근 버튼. 처음 온 사람에게는 한 번만 말풍선으로 알려 준다
    const open = h('button', 'akc-open'); open.type = 'button'; open.setAttribute('aria-label', '아켄즈 챗봇 열기');
    const nm = h('span', '', '챗봇'); nm.prepend(h('i', '', '아켄즈 ')); open.append(h('b', '', '[A–Z]'), nm);      // 둥근 버튼에서는 '챗봇'만 보인다
    const tip = h('button', 'akc-tip', me.dataset.tip || '궁금한 게 있으면 물어보세요'); tip.type = 'button'; tip.setAttribute('aria-hidden', 'true'); tip.tabIndex = -1;
    let seenTip = false; try { seenTip = !!localStorage.getItem('akc-tip'); } catch (_) {}
    const hideTip = () => { tip.classList.remove('on'); try { localStorage.setItem('akc-tip', '1'); } catch (_) {} };
    if (!seenTip) setTimeout(() => { if (!root.classList.contains('on')) { tip.classList.add('on'); setTimeout(hideTip, 9000); } }, +(me.dataset.tipDelay || 4000));
    tip.addEventListener('click', () => { hideTip(); open.click(); });
    const x = h('button', 'akc-x', '×'); x.type = 'button'; x.setAttribute('aria-label', '닫기'); head.append(x);
    const panel = h('div', 'akc-panel'); panel.append(box);
    open.addEventListener('click', () => { hideTip(); root.classList.add('on'); if (matchMedia('(pointer:fine)').matches) setTimeout(() => input.focus(), 300); });
    x.addEventListener('click', () => root.classList.remove('on'));
    root.append(tip, open, panel);
  }
  (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', () => document.body.append(root)) : document.body.append(root));

  // 대화 (이 탭에서만 기억한다)
  let msgs = [];
  try { msgs = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter(m => m && m.content); } catch (_) {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-20))); } catch (_) {} };
  // home: 대화 도중에 다시 연 질문 목록(대화 글은 잠깐 가린다)
  const setHome = on => {
    log.classList.toggle('home', on); hello.hidden = !on; back.hidden = false;
    back.textContent = on ? '대화 ›' : '‹ 목록'; back.setAttribute('aria-label', on ? '대화로 돌아가기' : '질문 목록으로 돌아가기');
    log.scrollTop = on ? 0 : log.scrollHeight;
  };
  back.addEventListener('click', () => setHome(!log.classList.contains('home')));
  const show = (role, text) => { if (log.classList.contains('home')) setHome(false); const el = withLinks(h('p', `akc-m ${role === 'user' ? 'me' : role === 'note' ? 'note' : 'bot'}`), text); log.append(el); log.scrollTop = log.scrollHeight; return el; };
  msgs.forEach(m => show(m.role, m.content));
  if (msgs.length) setHome(false);

  const NOTE = {
    limit: `오늘 보낼 수 있는 질문을 모두 쓰셨어요. 더 궁금한 점은 ${MAIL} 으로 보내 주시면 대표가 직접 답드립니다.`,
    down: `지금은 답을 드리기 어려워요. ${MAIL} 으로 보내 주시면 대표가 직접 답드립니다.`,
  };
  let busy = false;
  async function send(text) {
    text = (text || '').trim().slice(0, 600);
    if (!text || busy) return;
    busy = true; btn.disabled = true; setHome(false);
    msgs.push({ role: 'user', content: text }); save(); show('user', text);
    input.value = ''; grow();
    const dots = h('div', 'akc-dots'); dots.append(h('i'), h('i'), h('i')); dots.setAttribute('aria-label', '답을 쓰는 중'); log.append(dots); log.scrollTop = log.scrollHeight;
    let reply = '', note = '';
    try {
      if (!API) throw new Error('no api');
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 30000);
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sid: SID, messages: msgs.filter(m => m.role !== 'note') }), signal: ctl.signal });
      clearTimeout(t);
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.reply) reply = j.reply;
      else note = j.error === 'limit' ? NOTE.limit : NOTE.down;
    } catch (_) { note = NOTE.down; }
    dots.remove();
    if (reply) { msgs.push({ role: 'assistant', content: reply }); show('bot', reply); }
    else { msgs.pop(); show('note', note); }      // 실패한 질문은 다음 요청에 섞지 않는다
    save(); busy = false; btn.disabled = false;
  }
  const grow = () => { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 120)}px`; };
  input.addEventListener('input', grow);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); send(input.value); } });
  form.addEventListener('submit', e => { e.preventDefault(); send(input.value); });
})();
