let state = {
  logoSrc: "",
  dasar: [
    "Keputusan Sekretaris Jenderal Kemhan Nomor: KEP/2042/XII/2025 tanggal 22 Desember 2025 tentang Program Kerja dan Anggaran Biro Informasi Pertahanan Sekretariat Jenderal Kementerian Pertahanan RI Tahun 2026.",
    "Surat Karo Infohan Setjen Kemhan Nomor: B/341/HMS.03.01/ROINFOHAN tanggal 24 Desember 2025 tentang Laporan Hasil Audiensi Menhan RI dengan PWI."
  ],
  personel: [
    {
      nama: "Arif Nursaid, S.Sos., M.Sc.",
      pangkat: "Kolonel Inf\n11990013460573",
      jabatan: "Pustakawan Ahli Madya Roinfohan Setjen Kemhan",
      jabatanTim: "Ketua Pelaksana"
    },
    {
      nama: "Dwi Sapto Prabowo, S.I.P.",
      pangkat: "Letkol Inf\n11020010520975",
      jabatan: "Plh Kasubbag TU Biro Infohan Setjen Kemhan",
      jabatanTim: "Koordinator Logistik dan Perlengkapan"
    }
  ],
  untuk: [
    "Seterimanya Surat Perintah ini disamping tugas dan jabatannya sehari-hari ditunjuk sebagai Tim Pelaksana Kegiatan Biro Informasi Pertahanan Setjen Kemhan Tahun 2026.",
    "Melaksanakan perintah ini dengan saksama dan penuh rasa tanggung jawab."
  ]
};

const GAS_STORAGE_KEY = 'siap_gas_han_url';
const PEGAWAI_LOCAL_KEY = 'siap_gas_han_pegawai';
const LOGO_STORAGE_KEY = 'siap_gas_han_logo';

// Konversi setiap spasi biasa menjadi non-breaking space (\u00A0) agar tidak menyusut saat dirender/dicetak
function preserveExactSpaces(str) {
  return (str || '').replace(/ /g, '\u00A0');
}

window.onload = () => {
  document.getElementById('gasUrlInput').value = localStorage.getItem(GAS_STORAGE_KEY) || '';
  const savedLogo = localStorage.getItem(LOGO_STORAGE_KEY) || '';
  if (savedLogo) {
    state.logoSrc = savedLogo;
    if (savedLogo.startsWith('http')) {
      document.getElementById('logoUrlInput').value = savedLogo;
    }
  }
  updatePaperSize();
  renderEditors();
  render();
};

function handleLogoUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    state.logoSrc = e.target.result;
    document.getElementById('logoUrlInput').value = '';
    try {
      localStorage.setItem(LOGO_STORAGE_KEY, state.logoSrc);
    } catch (err) {}
    render();
  };
  reader.readAsDataURL(file);
}

function handleLogoUrl(url) {
  state.logoSrc = url.trim();
  try {
    localStorage.setItem(LOGO_STORAGE_KEY, state.logoSrc);
  } catch (err) {}
  render();
}

function clearLogo() {
  state.logoSrc = '';
  document.getElementById('logoFileInput').value = '';
  document.getElementById('logoUrlInput').value = '';
  localStorage.removeItem(LOGO_STORAGE_KEY);
  render();
}

function syncKopFontWithLogo() {
  const logoH = parseInt(document.getElementById('logoHeight').value, 10) || 56;
  const autoPt = Math.min(22, Math.max(10, Math.round((logoH * 0.135) * 2) / 2));
  const fontInput = document.getElementById('kopFontSize');
  if (fontInput) fontInput.value = autoPt;
  render();
}
}{
  state.logoSrc = '';
  document.getElementById('logoFileInput').value = '';
  document.getElementById('logoUrlInput').value = '';
  localStorage.removeItem(LOGO_STORAGE_KEY);
  render();
}

function switchTab(tabId, btn) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  btn.classList.add('active');
}

function newDocument() {
  if (!confirm('Buat draf surat perintah baru?')) return;
  document.getElementById('nomorSurat').value = 'NOMOR: SPRIN/      /      /2026';
  document.getElementById('pertimbangan').value = 'bahwa dalam rangka ... perlu dikeluarkan Surat Perintah.';
  document.getElementById('tanggalSurat').value = '      Desember 2026';
  state.dasar = [''];
  state.personel = [{ nama: '', pangkat: '', jabatan: '', jabatanTim: '' }];
  state.untuk = [
    'Seterimanya Surat Perintah ini disamping tugas dan jabatannya sehari-hari ditunjuk sebagai ...',
    'Melaksanakan perintah ini dengan saksama dan penuh rasa tanggung jawab.'
  ];
  renderEditors();
  render();
}

function updatePaperSize() {
  const size = document.getElementById('paperSize').value;
  document.querySelectorAll('.paper').forEach(p => {
    p.classList.remove('f4', 'a4');
    p.classList.add(size.toLowerCase());
  });

  let styleTag = document.getElementById('dynamic-page-style');
  if (!styleTag) {
    styleTag = document.createElement('style');
    styleTag.id = 'dynamic-page-style';
    document.head.appendChild(styleTag);
  }
  styleTag.innerHTML = size === 'F4'
    ? '@media print { @page { size: 215mm 330mm; margin: 15mm 18mm 15mm 20mm; } }'
    : '@media print { @page { size: A4 portrait; margin: 15mm 18mm 15mm 20mm; } }';
}

function applyKopPreset() {
  const preset = document.getElementById('kopPreset').value;
  const l1 = document.getElementById('kopLine1');
  const l2 = document.getElementById('kopLine2');
  const l3 = document.getElementById('kopLine3');
  const align = document.getElementById('kopAlign');
  const fields = document.getElementById('kopCustomFields');

  fields.style.display = preset === 'none' ? 'none' : 'block';

  if (preset === 'infohan') {
    l1.value = 'KEMENTERIAN PERTAHANAN RI';
    l2.value = 'SEKRETARIAT JENDERAL';
    l3.value = 'BIRO INFORMASI PERTAHANAN';
    align.value = 'tepi';
  } else if (preset === 'sekjen') {
    l1.value = 'KEMENTERIAN PERTAHANAN REPUBLIK INDONESIA';
    l2.value = 'SEKRETARIAT JENDERAL';
    l3.value = '';
    align.value = 'tepi';
  } else if (preset === 'menteri') {
    l1.value = 'MENTERI PERTAHANAN';
    l2.value = 'REPUBLIK INDONESIA';
    l3.value = '';
    align.value = 'tengah';
  }
  render();
}

function renderEditors() {
  document.getElementById('dasarList').innerHTML = state.dasar.map((item, idx) => `
    <div class="card-item">
      <div class="row-between">
        <small><strong>Dasar ${state.dasar.length > 1 ? String.fromCharCode(97 + idx) + '.' : '(Tunggal)'}</strong></small>
        <button class="btn btn-sm btn-danger" onclick="removeDasar(${idx})">Hapus</button>
      </div>
      <textarea rows="2" oninput="state.dasar[${idx}]=this.value; render()">${item}</textarea>
    </div>
  `).join('');

  document.getElementById('personelList').innerHTML = state.personel.map((p, idx) => `
    <div class="card-item">
      <div class="row-between">
        <small><strong>Personel #${idx + 1}</strong></small>
        <button class="btn btn-sm btn-danger" onclick="removePersonel(${idx})">Hapus</button>
      </div>
      <input type="text" placeholder="Nama & Gelar" value="${p.nama}" oninput="state.personel[${idx}].nama=this.value; render()" />
      <textarea rows="2" placeholder="Pangkat/Gol & NRP/NIP" oninput="state.personel[${idx}].pangkat=this.value; render()">${p.pangkat}</textarea>
      <input type="text" placeholder="Jabatan Organik" value="${p.jabatan}" oninput="state.personel[${idx}].jabatan=this.value; render()" />
      <input type="text" placeholder="Jabatan dalam Tim / Panitia" value="${p.jabatanTim}" oninput="state.personel[${idx}].jabatanTim=this.value; render()" />
    </div>
  `).join('');

  document.getElementById('untukList').innerHTML = state.untuk.map((u, idx) => `
    <div class="card-item">
      <div class="row-between">
        <small><strong>Poin ${idx + 1}</strong></small>
        <button class="btn btn-sm btn-danger" onclick="removeUntuk(${idx})">Hapus</button>
      </div>
      <textarea rows="2" oninput="state.untuk[${idx}]=this.value; render()">${u}</textarea>
    </div>
  `).join('');
}

function addDasar() { state.dasar.push(''); renderEditors(); render(); }
function removeDasar(i) { state.dasar.splice(i, 1); renderEditors(); render(); }
function addPersonel() { state.personel.push({ nama: '', pangkat: '', jabatan: '', jabatanTim: '' }); renderEditors(); render(); }
function removePersonel(i) { state.personel.splice(i, 1); renderEditors(); render(); }
function addUntuk() { state.untuk.push(''); renderEditors(); render(); }
function removeUntuk(i) { state.untuk.splice(i, 1); renderEditors(); render(); }

function formatMultiline(str) {
  return (str || '').replace(/\n/g, '<br>');
}

function render() {

 // 1. Kop & Logo (logo selalu di kiri teks, ukuran tulisan kop bisa disesuaikan)
  const preset = document.getElementById('kopPreset').value;
  const kopBox = document.getElementById('previewKop');
  const logoH = parseInt(document.getElementById('logoHeight').value, 10) || 56;
  const kopFont = parseFloat(document.getElementById('kopFontSize').value) || 13;
  const logoHtml = state.logoSrc
    ? `<img src="${state.logoSrc}" alt="Logo Kop" class="kop-logo-img" style="height:${logoH}px; width:auto;" />`
    : '';

  if (preset === 'none') {
    kopBox.innerHTML = '';
  } else {
    const l1 = document.getElementById('kopLine1').value;
    const l2 = document.getElementById('kopLine2').value;
    const l3 = document.getElementById('kopLine3').value;
    const align = document.getElementById('kopAlign').value;
    const lines = [l1, l2, l3].filter(Boolean).join('<br>');
    const rowClass = align === 'tengah' ? 'kop-row-tengah' : 'kop-row-tepi';

    kopBox.innerHTML = `
      <div class="${rowClass}">
        <div class="kop-left-wrap">
          ${logoHtml}
          <div class="kop-left" style="font-size:${kopFont}pt;">${lines}</div>
        </div>
      </div>
    `;
  }

  // 2. Judul & Nomor (pertahankan setiap spasi yang diketik)
  const judul = document.getElementById('judulSurat').value;
  const nomorRaw = document.getElementById('nomorSurat').value;
  document.getElementById('prevJudul').textContent = judul;
  document.getElementById('prevNomor').textContent = preserveExactSpaces(nomorRaw);

  // 3. Pertimbangan & Dasar
  document.getElementById('prevPertimbangan').innerText = document.getElementById('pertimbangan').value;
  const prevDasar = document.getElementById('prevDasar');
  if (state.dasar.length <= 1) {
    prevDasar.innerHTML = `<div class="justify">${state.dasar[0] || ''}</div>`;
  } else {
    prevDasar.innerHTML = `<table class="sub-table">` + state.dasar.map((d, i) => `
      <tr>
        <td class="sub-no">${String.fromCharCode(97 + i)}.</td>
        <td class="justify">${d}</td>
      </tr>
    `).join('') + `</table>`;
  }

  // 4. Kepada
  const mode = document.getElementById('personelMode').value;
  const lampOptions = document.getElementById('lampiranOptions');
  const page2 = document.getElementById('page2');
  const prevKepada = document.getElementById('prevKepada');

  if (mode === 'lampiran') {
    lampOptions.style.display = 'block';
    page2.style.display = 'block';
    prevKepada.innerHTML = `
      <table class="kurung-table">
        <tr><td class="kurung-label">Nama</td><td class="kurung-mark">)</td><td></td></tr>
        <tr><td class="kurung-label">Pangkat/Korp/Gol/NRP/NIP</td><td class="kurung-mark">)</td><td><strong>sesuai daftar terlampir</strong></td></tr>
        <tr><td class="kurung-label">Jabatan</td><td class="kurung-mark">)</td><td></td></tr>
      </table>
    `;
  } else {
    lampOptions.style.display = 'none';
    page2.style.display = 'none';
    prevKepada.innerHTML = state.personel.map((p, idx) => `
      <table class="sub-table" style="margin-bottom:6px;">
        ${state.personel.length > 1
          ? `<tr><td class="sub-no" rowspan="3">${idx + 1}.</td><td style="width:185px;">Nama</td><td style="width:12px;">:</td><td><strong>${p.nama}</strong></td></tr>`
          : `<tr><td style="width:195px;">Nama</td><td style="width:12px;">:</td><td><strong>${p.nama}</strong></td></tr>`}
        <tr><td>Pangkat/Korp/Gol/NRP/NIP</td><td>:</td><td>${p.pangkat.replace(/\n/g, ' / ')}</td></tr>
        <tr><td>Jabatan</td><td>:</td><td>${p.jabatan}</td></tr>
      </table>
    `).join('');
  }

  // 5. Untuk
  document.getElementById('prevUntuk').innerHTML = `<table class="sub-table">` + state.untuk.map((u, i) => `
    <tr>
      <td class="sub-no">${i + 1}.</td>
      <td class="justify">${u}</td>
    </tr>
  `).join('') + `</table>`;

  // 6. Tanda Tangan (pertahankan spasi tanggal pada Halaman 1 & Halaman 2)
  const showTtd = document.getElementById('showTtd').checked;
  document.getElementById('ttdFields').style.display = showTtd ? 'block' : 'none';
  const tempat = document.getElementById('tempatSurat').value;
  const tanggalRaw = document.getElementById('tanggalSurat').value;
  const tanggalSpaced = preserveExactSpaces(tanggalRaw);
  const jabTtd = document.getElementById('jabatanTtd').value;
  const namaTtd = document.getElementById('namaTtd').value;
  const pangkatTtd = document.getElementById('pangkatTtd').value;

  if (showTtd) {
    document.getElementById('prevTtd1').innerHTML = `
      <div class="ttd-box">
        <div>Dikeluarkan di ${tempat}</div>
        <div class="keep-spaces">pada tanggal ${tanggalSpaced}</div>
        <div style="margin-top:6px;">${jabTtd}</div>
        <div class="ttd-space"></div>
        <div class="ttd-nama">${namaTtd}</div>
        <div>${pangkatTtd}</div>
      </div>
    `;
    document.getElementById('prevTtd2').innerHTML = `
      <div class="ttd-box">
        <div class="keep-spaces">${tempat}, ${tanggalSpaced}</div>
        <div style="margin-top:4px;">${jabTtd}</div>
        <div class="ttd-space"></div>
        <div class="ttd-nama">${namaTtd}</div>
        <div>${pangkatTtd}</div>
      </div>
    `;
  } else {
    document.getElementById('prevTtd1').innerHTML = '';
    document.getElementById('prevTtd2').innerHTML = '';
  }

  // 7. Lampiran Halaman 2 (nomor & tanggal mengikuti spasi di atas)
  const nomorLampiranRaw = nomorRaw.replace(/^NOMOR:\s*/i, '');
  document.getElementById('lampPejabat').textContent = document.getElementById('lampiranPejabat').value;
  document.getElementById('lampNomor').textContent = preserveExactSpaces(nomorLampiranRaw);
  document.getElementById('lampTanggal').textContent = tanggalSpaced;
  document.getElementById('prevJudulLampiran').textContent = document.getElementById('judulLampiran').value;

  const lampModel = document.getElementById('lampiranModel').value;
  const tabelLamp = document.getElementById('prevTabelLampiran');
  if (lampModel === 'panitia') {
    tabelLamp.innerHTML = `
      <thead>
        <tr>
          <th style="width:36px;">NO</th>
          <th>NAMA</th>
          <th>PANGKAT/GOL<br>NRP/NIP</th>
          <th>JABATAN</th>
          <th>JABATAN<br>DALAM TIM</th>
        </tr>
        <tr class="col-num-row"><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td></tr>
      </thead>
      <tbody>
        ${state.personel.map((p, i) => `
          <tr>
            <td class="text-center">${i + 1}</td>
            <td>${p.nama}</td>
            <td class="text-center">${formatMultiline(p.pangkat)}</td>
            <td>${p.jabatan}</td>
            <td class="text-center">${p.jabatanTim}</td>
          </tr>
        `).join('')}
      </tbody>
    `;
  } else {
    tabelLamp.innerHTML = `
      <thead>
        <tr>
          <th style="width:36px;">NO</th>
          <th>NAMA</th>
          <th>PANGKAT/GOL<br>NRP/NIP</th>
          <th>JABATAN</th>
        </tr>
        <tr class="col-num-row"><td>1</td><td>2</td><td>3</td><td>4</td></tr>
      </thead>
      <tbody>
        ${state.personel.map((p, i) => `
          <tr>
            <td class="text-center">${i + 1}</td>
            <td>${p.nama}</td>
            <td class="text-center">${formatMultiline(p.pangkat)}</td>
            <td>${p.jabatan}</td>
          </tr>
        `).join('')}
      </tbody>
    `;
  }
}

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

function saveGasUrl() {
  const url = document.getElementById('gasUrlInput').value.trim();
  localStorage.setItem(GAS_STORAGE_KEY, url);
  alert('URL Google Apps Script SIAP GAS HAN berhasil disimpan!');
  closeModal('modalSheets');
}

async function saveToSheets() {
  const gasUrl = localStorage.getItem(GAS_STORAGE_KEY);
  if (!gasUrl) {
    openModal('modalSheets');
    return;
  }

  const payload = {
    paperSize: document.getElementById('paperSize').value,
    kopPreset: document.getElementById('kopPreset').value,
    kopLine1: document.getElementById('kopLine1').value,
    kopLine2: document.getElementById('kopLine2').value,
    kopLine3: document.getElementById('kopLine3').value,
    kopAlign: document.getElementById('kopAlign').value,
    logoHeight: document.getElementById('logoHeight').value,
    judulSurat: document.getElementById('judulSurat').value,
    nomorSurat: document.getElementById('nomorSurat').value,
    pertimbangan: document.getElementById('pertimbangan').value,
    personelMode: document.getElementById('personelMode').value,
    lampiranModel: document.getElementById('lampiranModel').value,
    lampiranPejabat: document.getElementById('lampiranPejabat').value,
    judulLampiran: document.getElementById('judulLampiran').value,
    showTtd: document.getElementById('showTtd').checked,
    tempatSurat: document.getElementById('tempatSurat').value,
    tanggalSurat: document.getElementById('tanggalSurat').value,
    jabatanTtd: document.getElementById('jabatanTtd').value,
    namaTtd: document.getElementById('namaTtd').value,
    pangkatTtd: document.getElementById('pangkatTtd').value,
    state: state
  };

  try {
    const res = await fetch(gasUrl, {
      method: 'POST',
      body: JSON.stringify({
        action: 'saveSpt',
        nomor: payload.nomorSurat,
        tanggal: payload.tanggalSurat,
        kop: payload.kopPreset,
        judul: payload.judulSurat,
        tugas: state.untuk[0] || '',
        jumlah: state.personel.length + ' orang',
        payload: payload
      })
    });
    const json = await res.json();
    if (json.status === 'success') {
      alert('Berhasil disimpan ke Google Sheets! ID: ' + json.id);
    }
  } catch (err) {
    alert('Gagal menyimpan ke Google Sheets. Periksa URL Web App dan pengaturan akses "Anyone".');
  }
}

async function loadHistory() {
  const gasUrl = localStorage.getItem(GAS_STORAGE_KEY);
  if (!gasUrl) { openModal('modalSheets'); return; }
  openModal('modalHistory');
  const container = document.getElementById('historyContainer');
  container.innerHTML = 'Mengambil riwayat dari Google Sheets...';

  try {
    const res = await fetch(gasUrl + '?action=getAll');
    const json = await res.json();
    if (!json.data || json.data.length === 0) {
      container.innerHTML = '<p>Belum ada riwayat surat tersimpan.</p>';
      return;
    }
    window._historyCache = json.data;
    container.innerHTML = `
      <table class="lampiran-table" style="margin-top:10px;">
        <thead><tr><th>Waktu</th><th>Nomor Surat</th><th>Tanggal</th><th>Personel</th><th>Aksi</th></tr></thead>
        <tbody>
          ${json.data.map((row, idx) => `
            <tr>
              <td>${row.timestamp}</td>
              <td><strong>${row.nomor}</strong></td>
              <td>${row.tanggal}</td>
              <td>${row.jumlah}</td>
              <td><button class="btn btn-sm btn-primary" onclick="restoreHistory(${idx})">Muat Surat</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (e) {
    container.innerHTML = '<p>Gagal mengambil data dari Google Sheets.</p>';
  }
}

function restoreHistory(idx) {
  const data = JSON.parse(window._historyCache[idx].payload);
  document.getElementById('paperSize').value = data.paperSize || 'F4';
  document.getElementById('kopPreset').value = data.kopPreset || 'infohan';
  document.getElementById('kopLine1').value = data.kopLine1 || '';
  document.getElementById('kopLine2').value = data.kopLine2 || '';
  document.getElementById('kopLine3').value = data.kopLine3 || '';
  document.getElementById('kopAlign').value = data.kopAlign || 'left';
  if (data.logoHeight) document.getElementById('logoHeight').value = data.logoHeight;
  document.getElementById('judulSurat').value = data.judulSurat || '';
  document.getElementById('nomorSurat').value = data.nomorSurat || '';
  document.getElementById('pertimbangan').value = data.pertimbangan || '';
  document.getElementById('personelMode').value = data.personelMode || 'lampiran';
  document.getElementById('lampiranModel').value = data.lampiranModel || 'panitia';
  document.getElementById('lampiranPejabat').value = data.lampiranPejabat || 'Karo Infohan Setjen Kemhan';
  document.getElementById('judulLampiran').value = data.judulLampiran || '';
  document.getElementById('showTtd').checked = data.showTtd !== false;
  document.getElementById('tempatSurat').value = data.tempatSurat || '';
  document.getElementById('tanggalSurat').value = data.tanggalSurat || '';
  document.getElementById('jabatanTtd').value = data.jabatanTtd || '';
  document.getElementById('namaTtd').value = data.namaTtd || '';
  document.getElementById('pangkatTtd').value = data.pangkatTtd || '';
  state = data.state;

  updatePaperSize();
  renderEditors();
  render();
  closeModal('modalHistory');
}

async function openPegawaiPicker() {
  openModal('modalPegawai');
  const container = document.getElementById('pegawaiContainer');
  let list = JSON.parse(localStorage.getItem(PEGAWAI_LOCAL_KEY) || '[]');
  const gasUrl = localStorage.getItem(GAS_STORAGE_KEY);

  if (gasUrl) {
    try {
      const res = await fetch(gasUrl + '?action=getPegawai');
      const json = await res.json();
      if (json.data) {
        list = json.data;
        localStorage.setItem(PEGAWAI_LOCAL_KEY, JSON.stringify(list));
      }
    } catch (e) {}
  }

  window._pegawaiCache = list;
  if (list.length === 0) {
    container.innerHTML = '<p>Belum ada data pegawai. Tambahkan lewat form di atas atau isi tab Master_Pegawai di Google Sheets.</p>';
    return;
  }

  container.innerHTML = `
    <table class="lampiran-table">
      <thead><tr><th>Nama</th><th>Pangkat/Gol &amp; NRP/NIP</th><th>Jabatan</th><th>Aksi</th></tr></thead>
      <tbody>
        ${list.map((p, i) => `
          <tr>
            <td>${p.nama}</td>
            <td>${p.pangkat}</td>
            <td>${p.jabatan}</td>
            <td><button class="btn btn-sm btn-primary" onclick="pickPegawai(${i})">+ Pilih</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function pickPegawai(i) {
  const p = window._pegawaiCache[i];
  state.personel.push({
    nama: p.nama,
    pangkat: p.pangkat,
    jabatan: p.jabatan,
    jabatanTim: 'Anggota'
  });
  renderEditors();
  render();
  closeModal('modalPegawai');
}

async function saveNewPegawai() {
  const nama = document.getElementById('newPegNama').value.trim();
  const pangkat = document.getElementById('newPegPangkat').value.trim();
  const jabatan = document.getElementById('newPegJabatan').value.trim();
  if (!nama) return;

  const list = JSON.parse(localStorage.getItem(PEGAWAI_LOCAL_KEY) || '[]');
  list.push({ nama, pangkat, jabatan });
  localStorage.setItem(PEGAWAI_LOCAL_KEY, JSON.stringify(list));

  const gasUrl = localStorage.getItem(GAS_STORAGE_KEY);
  if (gasUrl) {
    await fetch(gasUrl, {
      method: 'POST',
      body: JSON.stringify({ action: 'savePegawai', nama, pangkat, jabatan })
    });
  }

  document.getElementById('newPegNama').value = '';
  document.getElementById('newPegPangkat').value = '';
  document.getElementById('newPegJabatan').value = '';
  openPegawaiPicker();
}
