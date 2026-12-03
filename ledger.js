/* 顧客台帳(移行期間だけ)の「探す・入れる・修正する」。スタッフ画面と管理画面で共通。
   最重要の情報なので、ここでは探して出てきた分(10件まで)しか扱わない。一覧は出さない。
   使い方: LedgerUI({ q, go, res, call, search, edit, fill, esc, noteCls }) */
(function () {
  const css = `.lrow{display:flex;gap:6px;margin-top:6px}
.lrow .lpick{flex:1;display:block;padding:9px 12px;border:0;border-radius:10px;background:#fff;text-align:left;font:inherit;font-size:13.5px;line-height:1.5;cursor:pointer;box-shadow:0 0 0 1px #e9e8e5}
.lrow .lpick small{color:#6e6e73}
.lrow .lnm{font-size:16px;font-weight:700;color:#1d1d1f}
.lrow .lkn{margin-left:6px;font-size:11.5px;color:#8e8e93}
.lrow .lline{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:4px}
.lrow .lpl{padding:2px 8px;border-radius:6px;background:#1d1d1f;color:#fff;font-size:14px;font-weight:700;letter-spacing:.02em}
.lrow .lmd{padding:2px 8px;border-radius:6px;background:#f0e8d6;color:#5c4614;font-size:13.5px;font-weight:700}
.lrow .lst{font-size:12px;color:#6e6e73}
.lrow .ledit{flex:none;padding:0 12px;border:0;border-radius:10px;background:#fff;font:inherit;font-size:12.5px;font-weight:600;color:#1d1d1f;cursor:pointer;box-shadow:0 0 0 1px #e9e8e5}
.lpager{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;font-size:12.5px;color:#6e6e73}
.lpager .lpg{min-height:36px;padding:0 12px;border:0;border-radius:99px;background:#fff;font:inherit;font-size:12.5px;font-weight:600;color:#1d1d1f;cursor:pointer;box-shadow:0 0 0 1px #e9e8e5}
.lpager .lpg:disabled{opacity:.35;cursor:default}
.lform{margin-top:6px;padding:10px 12px 12px;border-radius:10px;background:#fff;box-shadow:0 0 0 1.5px #b8954a}
.lform .lg{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px}
.lform label{display:block;margin:8px 0 3px;font-size:12px;font-weight:600;color:#6e6e73}
.lform input{width:100%;box-sizing:border-box}
.lform .lb{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.lform .lb button{min-height:40px;padding:0 16px;border:0;border-radius:99px;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
.lform .lsave{background:#1d1d1f;color:#fff}.lform .lcancel{background:#f2f1ee;color:#1d1d1f}.lform .ldel{margin-left:auto;background:#fbe6e2;color:#a8331f}
@media (max-width:480px){.lform .lg{grid-template-columns:1fr}}`;
  if (!document.getElementById('ledgerCss')) { const st = document.createElement('style'); st.id = 'ledgerCss'; st.textContent = css; document.head.appendChild(st); }

  /** 車種の選択肢から、台帳の車名に合うものを選ぶ(「NX350h」→「NX」のように頭が同じで一番長いもの) */
  window.ledgerPickModel = function (sel, model) {
    const k = v => String(v || '').normalize('NFKC').replace(/[\s　-]/g, '').toUpperCase(), m = k(model); if (!sel || !m) return false;
    const op = [...sel.options].filter(o => o.value && m.indexOf(k(o.value)) === 0).sort((a, b) => k(b.value).length - k(a.value).length)[0];
    if (op) sel.value = op.value; return !!op;
  };
  window.LedgerUI = function (o) {
    const $ = id => document.getElementById(id), esc = o.esc, res = $(o.res);
    const note = t => `<p class="${o.noteCls || ''}" style="margin:6px 0 0">${t}</p>`;
    /** 予約に入れるお名前: 法人と個人の両方があれば「法人名 個人名」 */
    /** 担当スタッフの選択肢から、名前が同じものを選ぶ(空白の有無は気にしない) */
    // 担当スタッフの名前をそろえて比べる(空白・全角半角・よくある字の違い 髙=高 齋=斉 など・「さん」は気にしない)
    const VAR = { '髙': '高', '﨑': '崎', '嵜': '崎', '齋': '斉', '齊': '斉', '斎': '斉', '邊': '辺', '邉': '辺', '濱': '浜', '濵': '浜', '澤': '沢', '嶋': '島', '櫻': '桜', '廣': '広', '德': '徳', '冨': '富', '眞': '真' };
    const nk = v => String(v || '').normalize('NFKC').replace(/[\s　]/g, '').replace(/(さん|様|氏)$/, '').replace(/./gu, ch => VAR[ch] || ch);
    /** 担当スタッフの選択肢から選ぶ: 同じ名前 → なければ、名字だけ/フルネームの違い(頭が同じ)で1人に決まるとき */
    o.pickStaff = o.pickStaff || ((sel, name) => {
      if (!sel || !name) return false;
      const want = nk(name), ops = [...sel.options].filter(op => op.value !== '').map(op => ({ op, k: nk(op.textContent.replace(/^.*・\s*/, '')) })).filter(x => x.k);
      let hit = ops.filter(x => x.k === want);
      if (!hit.length) hit = ops.filter(x => want.indexOf(x.k) === 0 || x.k.indexOf(want) === 0);
      if (hit.length !== 1) return false; // 見つからない・同じ名字が2人以上いるときは選ばない
      sel.value = hit[0].op.value; return true;
    });
    /** 台帳の担当が人の名前でないもの(レクサス店扱い・レクサステクノ)は「担当不明」として扱う */
    const staffOf = x => /店扱い|テクノ/.test(String(x.staff || '')) ? '' : (x.staff || '');
    const label = x => (x.company && x.name) ? x.company + ' ' + x.name : (x.name || x.company || x.kana || x.companyKana || '');
    let list = [], cur = { q: '', page: 0, pages: 1, total: 0 };
    function draw() {
      const pager = cur.pages > 1 ? `<div class="lpager"><button type="button" class="lpg" data-pg="-1" ${cur.page <= 0 ? 'disabled' : ''}>‹ 前の10件</button><span>全${cur.total}件中 ${cur.page * 10 + 1}〜${Math.min(cur.total, cur.page * 10 + 10)}件</span><button type="button" class="lpg" data-pg="1" ${cur.page >= cur.pages - 1 ? 'disabled' : ''}>次の10件 ›</button></div>` : '';
      res.innerHTML = (cur.pages > 1 ? pager : '') + list.map((x, i) => `<div class="lrow"><button type="button" class="lpick" data-li="${i}"><span class="lnm">${esc(label(x))}</span><span class="lkn">${esc([x.companyKana, x.kana].filter(Boolean).join(' / ').normalize('NFKC'))}</span><span class="lline"><span class="lpl">${esc(x.plate)}</span>${x.model ? '<span class="lmd">' + esc(x.model) + '</span>' : ''}${staffOf(x) ? '<span class="lst">担当 ' + esc(staffOf(x)) + '</span>' : (x.staff ? '<span class="lst">担当不明</span>' : '')}</span></button><button type="button" class="ledit" data-le="${i}">修正</button></div>`).join('') + pager;
      res.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => search(cur.page + +b.dataset.pg));
      res.querySelectorAll('[data-li]').forEach(b => b.onclick = () => { const list0 = list[+b.dataset.li], x = Object.assign({}, list0); x.staff = staffOf(x); o.fill(Object.assign({ label: label(x) }, x, { phone: '' })); /* 電話番号は台帳から入れない */ const st = x.staff && o.staffSel ? o.pickStaff($(o.staffSel), x.staff) : true; res.innerHTML = note('入れました。内容をお客様に確かめてください。' + (x.staff && !st ? '<br><b>担当スタッフは選べませんでした</b>(台帳の担当「' + esc(x.staff) + '」に合う人が、担当スタッフの一覧に1人だけ見つかりません)' : (!x.staff && list0.staff ? '<br>担当は不明です(' + esc(list0.staff) + ')' : (!x.staff ? '<br>台帳に担当スタッフ名がありません' : '')))); $(o.q).value = ''; });
      res.querySelectorAll('[data-le]').forEach(b => b.onclick = () => editor(+b.dataset.le));
    }
    function editor(i) {
      const x = list[i], f = (id, lab, v, ph) => `<div><label for="le-${id}">${lab}</label><input type="text" id="le-${id}" value="${esc(v || '')}" placeholder="${ph || ''}" autocomplete="off"></div>`;
      res.innerHTML = `<div class="lform"><b style="font-size:13.5px">台帳の修正</b><span class="${o.noteCls || ''}" style="display:block;margin-top:2px">法人に個人名を足す・個人に法人名を足す・ナンバーが変わったときなどに使います。</span>
        <div class="lg">${f('company', '法人名', x.company, '例: 株式会社〇〇')}${f('ckana', '法人名のフリガナ', x.companyKana, '例: カブシキガイシャ〇〇')}${f('name', 'お名前(個人)', x.name, '例: 山田 太郎')}${f('kana', 'フリガナ', x.kana, '例: ヤマダ タロウ')}${f('plate', '車両ナンバー', x.plate, '鹿児島 330 あ 12-34')}${f('model', '車種', x.model)}${f('phone', '電話番号', x.phone)}${f('staff', '担当スタッフ', x.staff)}</div>
        <div class="lb"><button type="button" class="lsave" id="le-save">保存する</button><button type="button" class="lcancel" id="le-cancel">やめる</button><button type="button" class="ldel" id="le-del">台帳から削除</button></div></div>`;
      const v = id => $('le-' + id).value.trim();
      $('le-cancel').onclick = draw;
      $('le-save').onclick = async () => {
        if (!v('plate') || !(v('name') || v('company'))) return alert('車両ナンバーと、お名前か法人名を入れてください');
        $('le-save').disabled = true;
        try { list[i] = await o.call(o.edit, { id: x.id, company: v('company'), companyKana: v('ckana'), name: v('name'), kana: v('kana'), plate: v('plate'), model: v('model'), phone: v('phone'), staff: v('staff') }); draw(); res.insertAdjacentHTML('afterbegin', note('台帳を直しました。')); }
        catch (e) { alert(e.message); $('le-save').disabled = false; }
      };
      $('le-del').onclick = async () => {
        if (!confirm(label(x) + '(' + x.plate + ')を台帳から削除しますか?(予約には影響しません)')) return;
        try { await o.call(o.edit, { id: x.id, remove: true }); list.splice(i, 1); draw(); res.insertAdjacentHTML('afterbegin', note('台帳から削除しました。')); }
        catch (e) { alert(e.message); }
      };
    }
    async function search(page) {
      // page を指定したときは、前と同じ言葉で次・前のページ(10件ずつ)
      const q = typeof page === 'number' ? cur.q : $(o.q).value.trim(); if (!q) return;
      res.innerHTML = note('探しています…');
      try {
        const r = await o.call(o.search, { q, page: typeof page === 'number' ? page : 0 });
        if (r.more) { list = []; res.innerHTML = note(r.more + '件見つかりました。数字をもう1けた足すか、フリガナを長くして、しぼってください。'); return; } // 古いサーバーのとき
        list = r.list; cur = { q, page: r.page || 0, pages: r.pages || 1, total: r.total || list.length };
        if (!list.length) { res.innerHTML = note('見つかりませんでした。お客様に伺って入力してください。'); return; }
        draw();
      } catch (e) { res.innerHTML = note(esc(String(e.message).replace(/^パスワード:/, ''))); }
    }
    $(o.go).onclick = () => search();
    $(o.q).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
    return { reset() { $(o.q).value = ''; res.innerHTML = ''; list = []; } };
  };
})();
