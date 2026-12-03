/* 同じお車の予約が重なったときの確認画面(スタッフ画面・管理画面で共通)。
   いまの予約(取り消される)と新しい予約を並べて、はっきり見せる。
   使い方: if (await askReplace(サーバーのメッセージ, '12/20(日) 10:00〜', '山田 太郎 様 ・ 鹿児島 330 あ 12-34')) { ...入れ替える } */
(function () {
  const css = `.rpw{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(20,20,22,.55)}
.rpw .rpb{width:100%;max-width:440px;max-height:calc(100vh - 32px);overflow:auto;border-radius:18px;background:#fff;box-shadow:0 20px 60px rgba(0,0,0,.35);font-family:inherit}
.rpw .rph{padding:16px 20px 14px;border-radius:18px 18px 0 0;background:#c0392b;color:#fff}
.rpw .rph b{display:flex;align-items:center;gap:8px;font-size:18px;line-height:1.35}
.rpw .rph span{display:block;margin-top:4px;font-size:13px;opacity:.92}
.rpw .rpc{padding:16px 20px 6px}
.rpw .rpk{margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.04em}
.rpw .rpo{padding:12px 14px;border-radius:12px;background:#fbe6e2;color:#a8331f;box-shadow:inset 0 0 0 1.5px #e7b3a9}
.rpw .rpo .w{font-size:17px;font-weight:700;text-decoration:line-through;text-decoration-thickness:2px}
.rpw .rpn{padding:12px 14px;border-radius:12px;background:#e6f4ea;color:#1e6b34;box-shadow:inset 0 0 0 2px #7cc191}
.rpw .rpn .w{font-size:19px;font-weight:800}
.rpw .rps{margin-top:3px;font-size:12.5px;opacity:.85}
.rpw .rpa{display:flex;justify-content:center;margin:8px 0;font-size:22px;color:#8e8e93;line-height:1}
.rpw .rpf{display:flex;flex-direction:column;gap:8px;padding:12px 20px 20px}
.rpw .rpf button{min-height:50px;padding:0 16px;border:0;border-radius:14px;font:inherit;font-size:15.5px;font-weight:700;cursor:pointer}
.rpw .rpy{background:#c0392b;color:#fff}.rpw .rpno{background:#f2f1ee;color:#1d1d1f}`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  window.askReplace = function (msg, newWhen, who) {
    if (!document.getElementById('rpCss')) { const st = document.createElement('style'); st.id = 'rpCss'; st.textContent = css; document.head.appendChild(st); }
    newWhen = String(newWhen || '').replace(/^(\d+)\/(\d+)/, '$1月$2日'); // 書き方を前の予約(12月5日(土))とそろえる
    const m = String(msg || '').replace(/^MONTH:/, ''), hit = m.match(/このお車には (.+?) のご予約があります/);
    const olds = hit ? hit[1].split('、') : [m];
    const w = document.createElement('div'); w.className = 'rpw'; w.setAttribute('role', 'alertdialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'rpT');
    w.innerHTML = `<div class="rpb"><div class="rph"><b id="rpT"><span aria-hidden="true" style="display:inline;margin:0;font-size:22px;opacity:1">⚠</span>このお車は、すでに予約があります</b><span>同じお車の予約は2件にできません</span></div>
      <div class="rpc"><p class="rpk" style="color:#a8331f">いまの予約(取り消されます)</p>${olds.map(o => `<div class="rpo" style="margin-bottom:6px"><div class="w">${esc(o.replace(/\(No\.(.*?)\)/, ''))}</div><div class="rps">${esc((o.match(/\(No\.(.*?)\)/) || ['', ''])[1] ? '予約番号 ' + o.match(/\(No\.(.*?)\)/)[1] : (o.match(/\((.*?)\)/) || ['', ''])[1])}</div></div>`).join('')}
      <div class="rpa" aria-hidden="true">↓</div><p class="rpk" style="color:#1e6b34">新しい予約</p><div class="rpn"><div class="w">${esc(newWhen || '')}</div>${who ? `<div class="rps">${esc(who)}</div>` : ''}</div></div>
      <div class="rpf"><button type="button" class="rpy">前の予約を取り消して、新しい日時に変更する</button><button type="button" class="rpno">やめる(前の予約のまま)</button></div></div>`;
    document.body.appendChild(w);
    return new Promise(res => {
      const done = v => { document.removeEventListener('keydown', key); w.remove(); res(v); };
      const key = e => { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', key);
      w.querySelector('.rpy').onclick = () => done(true); w.querySelector('.rpno').onclick = () => done(false);
      w.onclick = e => { if (e.target === w) done(false); };
      w.querySelector('.rpno').focus();
    });
  };
})();
