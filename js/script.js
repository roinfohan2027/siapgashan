const DEFAULT_JABATAN_MASTER = [
  { nama: "Kepala Biro Infohan Setjen Kemhan", kategori: "Jabatan Organik" },
  { nama: "Kepala Bagian Pemberitaan Biro Infohan Setjen Kemhan", kategori: "Jabatan Organik" },
  { nama: "Kepala Subbagian TU Biro Infohan Setjen Kemhan", kategori: "Jabatan Organik" },
  { nama: "Penanggung Jawab", kategori: "Jabatan dalam Tim" },
  { nama: "Komandan Latihan", kategori: "Jabatan dalam Tim" },
  { nama: "Wakil Komandan Latihan", kategori: "Jabatan dalam Tim" },
  { nama: "Koordinator Pendamping Peserta", kategori: "Jabatan dalam Tim" },
  { nama: "Anggota", kategori: "Jabatan dalam Tim" }
];

const DEFAULT_USERS = [
  {
    id: "USR-ADMIN",
    nama: "Administrator SIAP GAS HAN",
    username: "admin",
    email: "admin@siapgashan.local",
    role: "Administrator",
    password: "kemhan2026",
    active: true
  }
];

let state = {
  logoSrc: "",
  dasar: [
    "Keputusan Sekretaris Jenderal Kemhan Nomor: KEP/2042.a/XII/2025 tanggal 25 Februari 2026 tentang Perubahan I Program Kerja dan Anggaran Biro Humas dan Infohan Setjen Kemhan Tahun 2026.",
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
const JABATAN_LOCAL_KEY = 'siap_gas_han_jabatan';
const USERS_LOCAL_KEY = 'siap_gas_han_users';
const RESET_CODES_KEY = 'siap_gas_han_reset_codes';
const LOGO_STORAGE_KEY = 'siap_gas_han_logo';
const AUTH_SESSION_KEY = 'siap_gas_han_session';
const LOCAL_JOBS_KEY = 'siap_gas_han_jobs';

let currentEditingDocId = null;
let insertPegawaiAtIndex = null;
let activeSessionUser = null;

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function preserveExactSpaces(str) {
  return (str || '').replace(/ /g, '\u00A0');
}

function getEffectiveGasUrl() {
  const saved = (localStorage.getItem(GAS_STORAGE_KEY) || '').trim();
  if (saved) return saved;
  const fromHtml = (document.body.getAttribute('data-default-gas-url') || '').trim();
  return fromHtml;
}

function getUsersList() {
  const raw = localStorage.getItem(USERS_LOCAL_KEY);
  if (!raw) {
    localStorage.setItem(USERS_LOCAL_KEY, JSON.stringify(DEFAULT_USERS));
    return [...DEFAULT_USERS];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_USERS];
  } catch (e) {
    return [...DEFAULT_USERS];
  }
}

function saveUsersList(list) {
  localStorage.setItem(USERS_LOCAL_KEY, JSON.stringify(list));
}

function getJabatanMasterList() {
  const raw = localStorage.getItem(JABATAN_LOCAL_KEY);
  if (!raw) {
    localStorage.setItem(JABATAN_LOCAL_KEY, JSON.stringify(DEFAULT_JABATAN_MASTER));
    return [...DEFAULT_JABATAN_MASTER];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_JABATAN_MASTER];
  } catch (e) {
    return [...DEFAULT_JABATAN_MASTER];
  }
}

function syncJabatanDatalist() {
  const dl = document.getElementById('masterJabatanList');
  if (!dl) return;
  const list = getJabatanMasterList();
  dl.innerHTML = list.map(j => `<option value="${escapeAttr(j.nama)}"></option>`).join('');
}

function handleLogin() {
  const identifier = (document.getElementById('loginUserInput').value || '').trim().toLowerCase();
  const pass = document.getElementById('loginPassInput').value || '';
  const errEl = document.getElementById('loginError');

  const users = getUsersList();
  const matched = users.find(u =>
    (u.username || '').toLowerCase() === identifier ||
    (u.email || '').toLowerCase() === identifier ||
    (u.nama || '').toLowerCase() === identifier
  );

  if (!matched || matched.active === false) {
    errEl.textContent = 'Akun tidak ditemukan atau sedang nonaktif.';
    return;
  }

  if (pass !== matched.password) {
    errEl.textContent = 'Sandi tidak sesuai. Gunakan menu Lupa Sandi bila perlu.';
    return;
  }

  errEl.textContent = '';
  const sessionObj = {
    id: matched.id,
    user: matched.nama || matched.username,
    username: matched.username,
    email: matched.email,
    role: matched.role || 'Operator',
    loggedIn: true
  };
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(sessionObj));
  showApp(sessionObj);
}

function logout() {
  activeSessionUser = null;
  localStorage.removeItem(AUTH_SESSION_KEY);
  document.getElementById('appShell').classList.add('hidden');
  document.getElementById('loginScreen').classList.remove('hidden');
  document.getElementById('loginPassInput').value = '';
}

function openPasswordModal() {
  document.getElementById('newPassInput').value = '';
  openModal('modalPassword');
}

function saveNewPassword() {
  const nextPass = (document.getElementById('newPassInput').value || '').trim();
  if (nextPass.length < 4) {
    alert('Sandi minimal 4 karakter.');
    return;
  }

  const users = getUsersList();
  const idx = users.findIndex(u =>
    (activeSessionUser && u.id === activeSessionUser.id) ||
    (activeSessionUser && u.username === activeSessionUser.username)
  );
  if (idx >= 0) {
    users[idx].password = nextPass;
    saveUsersList(users);
  }

  alert('Sandi akun aktif berhasil diperbarui!');
  closeModal('modalPassword');
}

function openResetEmailModal() {
  const loginIdent = (document.getElementById('loginUserInput').value || '').trim();
  document.getElementById('resetEmailInput').value = loginIdent.includes('@') ? loginIdent : '';
  document.getElementById('resetCodeInput').value = '';
  document.getElementById('resetNewPassInput').value = '';
  document.getElementById('resetStep2Box').classList.add('hidden');
  document.getElementById('resetEmailStatus').textContent = '';
  openModal('modalResetEmail');
}

async function sendResetCodeEmail() {
  const email = (document.getElementById('resetEmailInput').value || '').trim().toLowerCase();
  const statusEl = document.getElementById('resetEmailStatus');
  if (!email || !email.includes('@')) {
    statusEl.textContent = 'Masukkan alamat email yang valid.';
    return;
  }

  const users = getUsersList();
  const targetUser = users.find(u => (u.email || '').toLowerCase() === email);
  if (!targetUser) {
    statusEl.textContent = 'Email tidak terdaftar pada daftar akun.';
    return;
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codesMap = JSON.parse(localStorage.getItem(RESET_CODES_KEY) || '{}');
  codesMap[email] = { code, expiresAt: Date.now() + 15 * 60 * 1000 };
  localStorage.setItem(RESET_CODES_KEY, JSON.stringify(codesMap));

  document.getElementById('resetStep2Box').classList.remove('hidden');

  const gasUrl = getEffectiveGasUrl();
  if (gasUrl) {
    statusEl.textContent = 'Mengirim permintaan reset sandi ke ' + email + '...';
    try {
      const res = await fetch(gasUrl, {
        method: 'POST',
        body: JSON.stringify({
          action: 'requestPasswordReset',
          email: email,
          username: targetUser.username,
          code: code
        })
      });
      const json = await res.json();
      if (json.status === 'success') {
        statusEl.textContent = 'Kode reset telah diproses dan dikirim ke email ' + email + '. Masukkan kode dan sandi baru di bawah.';
        return;
      }
    } catch (err) {}
  }

  statusEl.textContent =
    'Kode reset lokal dibuat untuk ' + email + ': ' + code +
    ' (hubungkan /exec dengan aksi requestPasswordReset untuk pengiriman email otomatis dari server).';
}

function confirmResetPasswordWithCode() {
  const email = (document.getElementById('resetEmailInput').value || '').trim().toLowerCase();
  const codeInput = (document.getElementById('resetCodeInput').value || '').trim();
  const newPass = (document.getElementById('resetNewPassInput').value || '').trim();
  const statusEl = document.getElementById('resetEmailStatus');

  if (newPass.length < 4) {
    statusEl.textContent = 'Sandi baru minimal 4 karakter.';
    return;
  }

  const codesMap = JSON.parse(localStorage.getItem(RESET_CODES_KEY) || '{}');
  const savedReset = codesMap[email];
  if (!savedReset || savedReset.code !== codeInput || Date.now() > savedReset.expiresAt) {
    statusEl.textContent = 'Kode reset tidak valid atau sudah kedaluwarsa.';
    return;
  }

  const users = getUsersList();
  const idx = users.findIndex(u => (u.email || '').toLowerCase() === email);
  if (idx < 0) {
    statusEl.textContent = 'Akun email tidak ditemukan.';
    return;
  }

  users[idx].password = newPass;
  saveUsersList(users);
  delete codesMap[email];
  localStorage.setItem(RESET_CODES_KEY, JSON.stringify(codesMap));

  alert('Sandi berhasil direset! Silakan login dengan sandi baru.');
  closeModal('modalResetEmail');
}

async function openUserManagementModal() {
  if (!activeSessionUser || activeSessionUser.role !== 'Administrator') {
    alert('Menu ini khusus untuk peran Administrator.');
    return;
  }
  openModal('modalUsers');

  const gasUrl = getEffectiveGasUrl();
  if (gasUrl) {
    try {
      const res = await fetch(gasUrl + '?action=getUsers');
      const json = await res.json();
      if (json.status === 'success' && Array.isArray(json.data) && json.data.length > 0) {
        saveUsersList(json.data);
      }
    } catch (e) {}
  }

  renderUsersTable();
}

function renderUsersTable() {
  const container = document.getElementById('usersTableContainer');
  const users = getUsersList();

  container.innerHTML = `
    <table class="lampiran-table ">
      <thead>
        <tr>
          <th style="width:${ket?5:6}%;">NO</th>
          <th>NAMA</th>
          <th>USERNAME</th>
          <th>EMAIL</th>
          <th style="width:13%;">PERAN</th>
          <th style="width:11%;">STATUS</th>
          <th style="width:26%;">AKSI</th>
        </tr>
      </thead>
      <tbody>
        ${users.map((u, idx) => `
          <tr>
            <td class="text-center">${idx + 1}.</td>
            <td>${u.nama || '-'}</td>
            <td><strong>${u.username || '-'}</strong></td>
            <td>${u.email || '-'}</td>
            <td class="text-center">${u.role || 'Operator'}</td>
            <td class="text-center">${u.active === false ? 'Nonaktif' : 'Aktif'}</td>
            <td class="text-center">
              <button type="button" class="btn btn-sm btn-primary" onclick="editUserAccount(${idx})">Edit</button>
              <button type="button" class="btn btn-sm btn-secondary" onclick="toggleUserActive(${idx})">${u.active === false ? 'Aktifkan' : 'Nonaktif'}</button>
              ${u.username !== 'admin'
                ? `<button type="button" class="btn btn-sm btn-danger" onclick="deleteUserAccount(${idx})">Hapus</button>`
                : ''}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function editUserAccount(idx) {
  const users = getUsersList();
  const target = users[idx];
  if (!target) return;

  const nextNama = prompt('Nama Lengkap:', target.nama || '');
  if (nextNama === null) return;

  const nextEmail = prompt('Email Akun:', target.email || '');
  if (nextEmail === null) return;

  const cleanEmail = nextEmail.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    alert('Masukkan alamat email yang valid.');
    return;
  }

  const nextRole = target.username === 'admin'
    ? 'Administrator'
    : (prompt('Peran (Operator / Administrator):', target.role || 'Operator') || target.role || 'Operator');

  const nextPass = prompt('Sandi Baru (kosongkan jika tidak ingin mengubah sandi):', '');
  if (nextPass === null) return;

  target.nama = nextNama.trim() || target.nama;
  target.email = cleanEmail;
  target.role = (nextRole.trim() === 'Administrator') ? 'Administrator' : 'Operator';
  if (nextPass.trim().length >= 4) {
    target.password = nextPass.trim();
  }

  saveUsersList(users);

  if (activeSessionUser && (activeSessionUser.id === target.id || activeSessionUser.username === target.username)) {
    activeSessionUser.user = target.nama;
    activeSessionUser.email = target.email;
    activeSessionUser.role = target.role;
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(activeSessionUser));
    showApp(activeSessionUser);
  }

  const gasUrl = getEffectiveGasUrl();
  if (gasUrl) {
    try {
      await fetch(gasUrl, {
        method: 'POST',
        body: JSON.stringify({
          action: 'saveUser',
          id: target.id,
          nama: target.nama,
          username: target.username,
          email: target.email,
          role: target.role,
          password: target.password,
          active: target.active !== false
        })
      });
    } catch (e) {}
  }

  alert('Data akun berhasil diperbarui.');
  renderUsersTable();
}

async function createUserAccount() {
  const nama = (document.getElementById('newUserNama').value || '').trim();
  const username = (document.getElementById('newUserUsername').value || '').trim();
  const email = (document.getElementById('newUserEmail').value || '').trim().toLowerCase();
  const role = document.getElementById('newUserRole').value || 'Operator';
  const password = (document.getElementById('newUserPass').value || '').trim();

  if (!nama || !username || !email || password.length < 4) {
    alert('Lengkapi Nama, Username, Email, dan Sandi minimal 4 karakter.');
    return;
  }

  const users = getUsersList();
  if (users.some(u => u.username.toLowerCase() === username.toLowerCase() || (u.email || '').toLowerCase() === email)) {
    alert('Username atau Email sudah terdaftar.');
    return;
  }

  const newAccount = {
    id: 'USR-' + Date.now(),
    nama,
    username,
    email,
    role,
    password,
    active: true
  };

  users.push(newAccount);
  saveUsersList(users);

  const gasUrl = getEffectiveGasUrl();
  if (gasUrl) {
    try {
      await fetch(gasUrl, {
        method: 'POST',
        body: JSON.stringify({
          action: 'saveUser',
          id: newAccount.id,
          nama: newAccount.nama,
          username: newAccount.username,
          email: newAccount.email,
          role: newAccount.role,
          password: newAccount.password,
          active: true
        })
      });
    } catch (e) {}
  }

  document.getElementById('newUserNama').value = '';
  document.getElementById('newUserUsername').value = '';
  document.getElementById('newUserEmail').value = '';
  document.getElementById('newUserPass').value = '';
  renderUsersTable();
}

function toggleUserActive(idx) {
  const users = getUsersList();
  if (!users[idx]) return;
  if (users[idx].username === 'admin') {
    alert('Akun Administrator utama tidak dapat dinonaktifkan.');
    return;
  }
  users[idx].active = users[idx].active === false ? true : false;
  saveUsersList(users);
  renderUsersTable();
}

function deleteUserAccount(idx) {
  const users = getUsersList();
  if (!users[idx] || users[idx].username === 'admin') return;
  if (!confirm('Hapus akun login ini?')) return;
  users.splice(idx, 1);
  saveUsersList(users);
  renderUsersTable();
}

function showApp(sessionObj) {
  activeSessionUser = sessionObj;
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('appShell').classList.remove('hidden');
  document.getElementById('activeOperatorLabel').textContent =
    sessionObj.user + ' (' + (sessionObj.role || 'Operator') + ') • Sistem Informasi Administrasi Penugasan Pertahanan';

  const adminBtn = document.getElementById('btnManageUsers');
  if (adminBtn) {
    if ((sessionObj.role || '') === 'Administrator') {
      adminBtn.classList.remove('hidden');
    } else {
      adminBtn.classList.add('hidden');
    }
  }

  syncJabatanDatalist();
  updateEditingBanner();
  updatePaperSize();
  renderEditors();
  render();
}

function updateEditingBanner() {
  const banner = document.getElementById('editingBanner');
  const idEl = document.getElementById('editingDocId');
  if (currentEditingDocId) {
    idEl.textContent = currentEditingDocId;
    banner.classList.remove('hidden');
  } else {
    idEl.textContent = '-';
    banner.classList.add('hidden');
  }
}

function detachEditingDoc() {
  currentEditingDocId = null;
  updateEditingBanner();
  alert('Mode edit dilepas. Menyimpan berikutnya akan membuat ID surat baru.');
}

window.onload = () => {
  getUsersList();
  const effectiveUrl = getEffectiveGasUrl();
  document.getElementById('gasUrlInput').value = effectiveUrl;

  const savedLogo = localStorage.getItem(LOGO_STORAGE_KEY) || '';
  if (savedLogo) {
    state.logoSrc = savedLogo;
    if (savedLogo.startsWith('http')) {
      document.getElementById('logoUrlInput').value = savedLogo;
    }
  }

  const session = JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || 'null');
  if (session && session.loggedIn) {
    document.getElementById('loginUserInput').value = session.username || session.user || 'admin';
    showApp(session);
  } else {
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('appShell').classList.add('hidden');
  }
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

function switchTab(tabId, btn) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  btn.classList.add('active');
}

function newDocument() {
  if (!confirm('Buat draf surat perintah baru?')) return;
  currentEditingDocId = null;
  updateEditingBanner();
  document.getElementById('nomorSurat').value = 'NOMOR: SPRIN/      /      /2026';
  document.getElementById('pertimbangan').value = 'bahwa dalam rangka ... perlu dikeluarkan Surat Perintah.';
  document.getElementById('tanggalSurat').value = '      Desember 2026';
  state.dasar = [''];
  state.personel = [{ nama: '', pangkat: '', jabatan: '', jabatanTim: '', keterangan: '' }];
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
        <button type="button" class="btn btn-sm btn-danger" onclick="removeDasar(${idx})">Hapus</button>
      </div>
      <textarea rows="2" oninput="state.dasar[${idx}]=this.value; render()">${item}</textarea>
    </div>
  `).join('');

  document.getElementById('personelList').innerHTML = state.personel.map((p, idx) => `
    <div class="card-item">
      <div class="row-between">
        <small><strong>Personel #${idx + 1}</strong></small>
        <div class="card-actions-inline">
          <button type="button" class="btn btn-sm btn-secondary" onclick="openPegawaiPicker(${idx + 1})">📒 Sisip</button>
          <button type="button" class="btn btn-sm btn-primary" onclick="insertPersonelAt(${idx + 1})">+ Sisip Bawah</button>
          <button type="button" class="btn btn-sm btn-danger" onclick="removePersonel(${idx})">Hapus</button>
        </div>
      </div>
      <input type="text" placeholder="Nama & Gelar" value="${escapeAttr(p.nama)}" oninput="state.personel[${idx}].nama=this.value; render()" />
      <textarea rows="2" placeholder="Pangkat/Gol & NRP/NIP" oninput="state.personel[${idx}].pangkat=this.value; render()">${p.pangkat}</textarea>
      <input type="text" list="masterJabatanList" placeholder="Jabatan Organik" value="${escapeAttr(p.jabatan)}" oninput="state.personel[${idx}].jabatan=this.value; render()" />
      <input type="text" list="masterJabatanList" placeholder="Jabatan dalam Tim / Panitia" value="${escapeAttr(p.jabatanTim)}" oninput="state.personel[${idx}].jabatanTim=this.value; render()" />
      <input type="text" placeholder="Keterangan (opsional)" value="${escapeAttr(p.keterangan||'')}" oninput="state.personel[${idx}].keterangan=this.value; render()" />
    </div>
  `).join('');

  const footerEl = document.getElementById('personelListFooter');
  if (footerEl) {
    footerEl.innerHTML = state.personel.length > 0 ? `
      <div class="row-between" style="margin-top:10px; padding-top:8px; border-top:1px dashed var(--border);">
        <small>Tambah personel lagi:</small>
        <div>
          <button type="button" class="btn btn-sm btn-secondary" onclick="openPegawaiPicker()">📒 Pilih Pegawai</button>
          <button type="button" class="btn btn-sm btn-primary" onclick="addPersonel()">+ Tambah</button>
        </div>
      </div>
    ` : '';
  }

  document.getElementById('untukList').innerHTML = state.untuk.map((u, idx) => `
    <div class="card-item">
      <div class="row-between">
        <small><strong>Poin ${idx + 1}</strong></small>
        <button type="button" class="btn btn-sm btn-danger" onclick="removeUntuk(${idx})">Hapus</button>
      </div>
      <textarea rows="2" oninput="state.untuk[${idx}]=this.value; render()">${u}</textarea>
    </div>
  `).join('');
}

function addDasar() { state.dasar.push(''); renderEditors(); render(); }
function removeDasar(i) { state.dasar.splice(i, 1); renderEditors(); render(); }
function addPersonel() { state.personel.push({ nama: '', pangkat: '', jabatan: '', jabatanTim: '', keterangan: '' }); renderEditors(); render(); }
function insertPersonelAt(index) {
  const safeIdx = Math.max(0, Math.min(state.personel.length, index));
  state.personel.splice(safeIdx, 0, { nama: '', pangkat: '', jabatan: '', jabatanTim: '', keterangan: '' });
  renderEditors();
  render();
}
function removePersonel(i) { state.personel.splice(i, 1); renderEditors(); render(); }
function addUntuk() { state.untuk.push(''); renderEditors(); render(); }
function removeUntuk(i) { state.untuk.splice(i, 1); renderEditors(); render(); }

function formatMultiline(str) {
  return (str || '').replace(/\n/g, '<br>');
}

function formatNextPersonPreview(item) {
  if (!item || !item.p) return '';
  const cleanName = String(item.p.nama || '').trim();
  const firstWord = cleanName.split(/\s+/)[0] || '';
  return `${item.num}. ${firstWord}...`;
}

function buildLampiranTableHtml(rowsWithIndex, lampModel) {
  const ket = document.getElementById('showKeterangan') && document.getElementById('showKeterangan').checked;
  if (lampModel === 'panitia') {
    return `
      <table class="lampiran-table ">
        <thead>
          <tr>
            <th style="width:${ket?5:6}%;">NO</th>
            <th style="width:${ket?19:23}%;">NAMA</th>
            <th style="width:${ket?20:21}%;">PANGKAT/GOL<br>NRP/NIP</th>
            <th style="width:${ket?23:30}%;">JABATAN</th>
            <th style="width:${ket?18:20}%;">${(document.getElementById('judulJabatanTim')||{}).value||'JABATAN DALAM TIM'}</th>${ket?'<th class="col-keterangan" style="width:15%;">KET</th>':''}
          </tr>
          <tr class="col-num-row"><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td>${ket?'<td>6</td>':''}</tr>
        </thead>
        <tbody>
          ${rowsWithIndex.map(({ p, num }) => `
            <tr>
              <td class="text-center">${num}.</td>
              <td>${p.nama}</td>
              <td class="text-center col-pangkat">${formatMultiline(p.pangkat)}</td>
              <td class="text-justify">${p.jabatan}</td>
              <td class="text-center">${p.jabatanTim}</td>${ket?`<td class="col-keterangan">${p.keterangan||''}</td>`:''}
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  return `
    <table class="lampiran-table ">
      <thead>
        <tr>
          <th style="width:${ket?5:6}%;">NO</th>
          <th style="width:27%;">NAMA</th>
          <th style="width:24%;">PANGKAT/GOL<br>NRP/NIP</th>
          <th style="width:43%;">JABATAN</th>${ket?'<th class="col-keterangan" style="width:15%;">KET</th>':''}
        </tr>
        <tr class="col-num-row"><td>1</td><td>2</td><td>3</td><td>4</td>${ket?'<td>5</td>':''}</tr>
      </thead>
      <tbody>
        ${rowsWithIndex.map(({ p, num }) => `
          <tr>
            <td class="text-center">${num}.</td>
            <td>${p.nama}</td>
            <td class="text-center col-pangkat">${formatMultiline(p.pangkat)}</td>
            <td class="text-justify">${p.jabatan}</td>${ket?`<td class="col-keterangan">${p.keterangan||''}</td>`:''}
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function splitRowsByDirectDomBounds(rowsWithIndex, lampModel, bottomReservePx) {
  if (rowsWithIndex.length === 0) return [];

  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-99999px';
  host.style.top = '0';
  host.style.width = '177mm';
  host.style.fontFamily = 'Arial, Helvetica, sans-serif';
  host.style.fontSize = '11pt';
  host.style.lineHeight = '1.35';
  host.innerHTML = buildLampiranTableHtml(rowsWithIndex, lampModel);
  document.body.appendChild(host);

  const trList = Array.from(host.querySelectorAll('tbody tr'));
  const chunks = [];
  let startIdx = 0;
  let pageTop = trList[0] ? trList[0].getBoundingClientRect().top : 0;

  for (let i = 0; i < trList.length; i++) {
    const trBottom = trList[i].getBoundingClientRect().bottom;
    if (trBottom - pageTop > bottomReservePx && i > startIdx) {
      chunks.push(rowsWithIndex.slice(startIdx, i));
      startIdx = i;
      pageTop = trList[i].getBoundingClientRect().top;
    }
  }

  if (startIdx < rowsWithIndex.length) {
    chunks.push(rowsWithIndex.slice(startIdx));
  }

  document.body.removeChild(host);

  if (chunks.length > 1 && chunks[chunks.length - 1].length === 1) {
    const lone = chunks.pop()[0];
    chunks[chunks.length - 1].push(lone);
  }

  return chunks;
}

function render() {
  const _pp=document.getElementById('previewPanel'); const _st=_pp?_pp.scrollTop:0;
  const paperSize = document.getElementById('paperSize').value.toLowerCase();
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

  const judul = document.getElementById('judulSurat').value;
  const nomorRaw = document.getElementById('nomorSurat').value;
  document.getElementById('prevJudul').textContent = judul;
  document.getElementById('prevNomor').textContent = preserveExactSpaces(nomorRaw);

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

  const mode = document.getElementById('personelMode').value;
  const lampOptions = document.getElementById('lampiranOptions');
  const page2 = document.getElementById('page2');
  const lampMainFlow = document.getElementById('lampiranMainFlow');
  const lampContContainer = document.getElementById('lampiranContinuationContainer');
  const prevNextNote1 = document.getElementById('prevNextNote1');
  const prevKepada = document.getElementById('prevKepada');

  const showTtd = document.getElementById('showTtd').checked;
  document.getElementById('ttdFields').style.display = showTtd ? 'block' : 'none';
  const tempat = document.getElementById('tempatSurat').value;
  const tanggalRaw = document.getElementById('tanggalSurat').value;
  const tanggalSpaced = preserveExactSpaces(tanggalRaw);
  let jabTtd = document.getElementById('jabatanTtd').value.trim(); if(jabTtd && !jabTtd.endsWith(',')) jabTtd += ',';
  const namaTtd = document.getElementById('namaTtd').value;
  const pangkatTtd = document.getElementById('pangkatTtd').value;

  const parafLines=(document.getElementById('parafList2')?.value||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const parafHtml=!document.getElementById('parafHidden2')?.checked&&parafLines.length?`<div style="margin-left:${document.getElementById('parafPosisi2')?.value||0}%;font-size:${document.getElementById('parafUkuran2')?.value||11}pt;text-align:left;margin-top:${document.getElementById('parafAtas2')?.value||18}px">Paraf:<br><table style="border-collapse:collapse">${parafLines.map((x,i)=>`<tr><td style="padding:0 6px 0 0">${i+1}. ${x}</td><td style="padding:0">:</td></tr>`).join('')}</table></div>`:'';
  const paraf1Lines=(document.getElementById('parafList')?.value||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const paraf1Html=!document.getElementById('parafHidden')?.checked&&paraf1Lines.length?`<div style="margin-left:${document.getElementById('parafPosisi')?.value||0}%;font-size:${document.getElementById('parafUkuran')?.value||11}pt;text-align:left;margin-top:${document.getElementById('parafAtas')?.value||18}px">Paraf:<br><table style="border-collapse:collapse">${paraf1Lines.map((x,i)=>`<tr><td style="padding:0 6px 0 0">${i+1}. ${x}</td><td style="padding:0">:</td></tr>`).join('')}</table></div>`:'';
  const tembLines=(document.getElementById('tembusanList')?.value||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const tembusanHtml=tembLines.length?`<div style="margin-left:${document.getElementById('tembusanPosisi')?.value||0}%;margin-top:${document.getElementById('tembusanAtas')?.value||36}px;text-align:left">Tembusan:<div style="height:14px"></div><table style="border-collapse:collapse;border-bottom:1px solid #000;width:fit-content;max-width:340px">${tembLines.map((x,i)=>`<tr><td style="padding:0 18px 0 0;vertical-align:top;">${i+1}.</td><td style="padding:0;">${x}${i===tembLines.length-1&&!x.endsWith('.')?'.':''}</td></tr>`).join('')}</table></div>`:'';
  const ttdBlockHtml = showTtd ? `
    <div class="ttd-box">
      <div class="keep-spaces">${tempat}, ${tanggalSpaced}</div>
      <div style="margin-top:4px;">${jabTtd}</div>
      <div class="ttd-space"></div>
      <div class="ttd-nama">${namaTtd}</div>
      <div>${pangkatTtd}</div>
    </div>${parafHtml}
  ` : '';

  if (mode === 'lampiran') {
    lampOptions.style.display = 'block';
    page2.style.display = 'block';
    lampContContainer.innerHTML = '';
    lampContContainer.style.display = 'none';
    if (prevNextNote1) prevNextNote1.innerHTML = `<div style="margin-left:${document.getElementById('penyambungPosisi')?.value||65}%;margin-top:${document.getElementById('penyambungAtas')?.value||0}px;text-align:left">${const DEFAULT_JABATAN_MASTER = [
  { nama: "Kepala Biro Infohan Setjen Kemhan", kategori: "Jabatan Organik" },
  { nama: "Kepala Bagian Pemberitaan Biro Infohan Setjen Kemhan", kategori: "Jabatan Organik" },
  { nama: "Kepala Subbagian TU Biro Infohan Setjen Kemhan", kategori: "Jabatan Organik" },
  { nama: "Penanggung Jawab", kategori: "Jabatan dalam Tim" },
  { nama: "Komandan Latihan", kategori: "Jabatan dalam Tim" },
  { nama: "Wakil Komandan Latihan", kategori: "Jabatan dalam Tim" },
  { nama: "Koordinator Pendamping Peserta", kategori: "Jabatan dalam Tim" },
  { nama: "Anggota", kategori: "Jabatan dalam Tim" }
];

const DEFAULT_USERS = [
  {
    id: "USR-ADMIN",
    nama: "Administrator SIAP GAS HAN",
    username: "admin",
    email: "admin@siapgashan.local",
    role: "Administrator",
    password: "kemhan2026",
    active: true
  }
];

let state = {
  logoSrc: "",
  dasar: [
    "Keputusan Sekretaris Jenderal Kemhan Nomor: KEP/2042.a/XII/2025 tanggal 25 Februari 2026 tentang Perubahan I Program Kerja dan Anggaran Biro Humas dan Infohan Setjen Kemhan Tahun 2026.",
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
const JABATAN_LOCAL_KEY = 'siap_gas_han_jabatan';
const USERS_LOCAL_KEY = 'siap_gas_han_users';
const RESET_CODES_KEY = 'siap_gas_han_reset_codes';
const LOGO_STORAGE_KEY = 'siap_gas_han_logo';
const AUTH_SESSION_KEY = 'siap_gas_han_session';
const LOCAL_JOBS_KEY = 'siap_gas_han_jobs';

let currentEditingDocId = null;
let insertPegawaiAtIndex = null;
let activeSessionUser = null;

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function preserveExactSpaces(str) {
  return (str || '').replace(/ /g, '\u00A0');
}

function getEffectiveGasUrl() {
  const saved = (localStorage.getItem(GAS_STORAGE_KEY) || '').trim();
  if (saved) return saved;
  const fromHtml = (document.body.getAttribute('data-default-gas-url') || '').trim();
  return fromHtml;
}

function getUsersList() {
  const raw = localStorage.getItem(USERS_LOCAL_KEY);
  if (!raw) {
    localStorage.setItem(USERS_LOCAL_KEY, JSON.stringify(DEFAULT_USERS));
    return [...DEFAULT_USERS];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_USERS];
  } catch (e) {
    return [...DEFAULT_USERS];
  }
}

function saveUsersList(list) {
  localStorage.setItem(USERS_LOCAL_KEY, JSON.stringify(list));
}

function getJabatanMasterList() {
  const raw = localStorage.getItem(JABATAN_LOCAL_KEY);
  if (!raw) {
    localStorage.setItem(JABATAN_LOCAL_KEY, JSON.stringify(DEFAULT_JABATAN_MASTER));
    return [...DEFAULT_JABATAN_MASTER];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_JABATAN_MASTER];
  } catch (e) {
    return [...DEFAULT_JABATAN_MASTER];
  }
}

function syncJabatanDatalist() {
  const dl = document.getElementById('masterJabatanList');
  if (!dl) return;
  const list = getJabatanMasterList();
  dl.innerHTML = list.map(j => `<option value="${escapeAttr(j.nama)}"></option>`).join('');
}

function handleLogin() {
  const identifier = (document.getElementById('loginUserInput').value || '').trim().toLowerCase();
  const pass = document.getElementById('loginPassInput').value || '';
  const errEl = document.getElementById('loginError');

  const users = getUsersList();
  const matched = users.find(u =>
    (u.username || '').toLowerCase() === identifier ||
    (u.email || '').toLowerCase() === identifier ||
    (u.nama || '').toLowerCase() === identifier
  );

  if (!matched || matched.active === false) {
    errEl.textContent = 'Akun tidak ditemukan atau sedang nonaktif.';
    return;
  }

  if (pass !== matched.password) {
    errEl.textContent = 'Sandi tidak sesuai. Gunakan menu Lupa Sandi bila perlu.';
    return;
  }

  errEl.textContent = '';
  const sessionObj = {
    id: matched.id,
    user: matched.nama || matched.username,
    username: matched.username,
    email: matched.email,
    role: matched.role || 'Operator',
    loggedIn: true
  };
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(sessionObj));
  showApp(sessionObj);
}

function logout() {
  activeSessionUser = null;
  localStorage.removeItem(AUTH_SESSION_KEY);
  document.getElementById('appShell').classList.add('hidden');
  document.getElementById('loginScreen').classList.remove('hidden');
  document.getElementById('loginPassInput').value = '';
}

function openPasswordModal() {
  document.getElementById('newPassInput').value = '';
  openModal('modalPassword');
}

function saveNewPassword() {
  const nextPass = (document.getElementById('newPassInput').value || '').trim();
  if (nextPass.length < 4) {
    alert('Sandi minimal 4 karakter.');
    return;
  }

  const users = getUsersList();
  const idx = users.findIndex(u =>
    (activeSessionUser && u.id === activeSessionUser.id) ||
    (activeSessionUser && u.username === activeSessionUser.username)
  );
  if (idx >= 0) {
    users[idx].password = nextPass;
    saveUsersList(users);
  }

  alert('Sandi akun aktif berhasil diperbarui!');
  closeModal('modalPassword');
}

function openResetEmailModal() {
  const loginIdent = (document.getElementById('loginUserInput').value || '').trim();
  document.getElementById('resetEmailInput').value = loginIdent.includes('@') ? loginIdent : '';
  document.getElementById('resetCodeInput').value = '';
  document.getElementById('resetNewPassInput').value = '';
  document.getElementById('resetStep2Box').classList.add('hidden');
  document.getElementById('resetEmailStatus').textContent = '';
  openModal('modalResetEmail');
}

async function sendResetCodeEmail() {
  const email = (document.getElementById('resetEmailInput').value || '').trim().toLowerCase();
  const statusEl = document.getElementById('resetEmailStatus');
  if (!email || !email.includes('@')) {
    statusEl.textContent = 'Masukkan alamat email yang valid.';
    return;
  }

  const users = getUsersList();
  const targetUser = users.find(u => (u.email || '').toLowerCase() === email);
  if (!targetUser) {
    statusEl.textContent = 'Email tidak terdaftar pada daftar akun.';
    return;
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codesMap = JSON.parse(localStorage.getItem(RESET_CODES_KEY) || '{}');
  codesMap[email] = { code, expiresAt: Date.now() + 15 * 60 * 1000 };
  localStorage.setItem(RESET_CODES_KEY, JSON.stringify(codesMap));

  document.getElementById('resetStep2Box').classList.remove('hidden');

  const gasUrl = getEffectiveGasUrl();
  if (gasUrl) {
    statusEl.textContent = 'Mengirim permintaan reset sandi ke ' + email + '...';
    try {
      const res = await fetch(gasUrl, {
        method: 'POST',
        body: JSON.stringify({
          action: 'requestPasswordReset',
          email: email,
          username: targetUser.username,
          code: code
        })
      });
      const json = await res.json();
      if (json.status === 'success') {
        statusEl.textContent = 'Kode reset telah diproses dan dikirim ke email ' + email + '. Masukkan kode dan sandi baru di bawah.';
        return;
      }
    } catch (err) {}
  }

  statusEl.textContent =
    'Kode reset lokal dibuat untuk ' + email + ': ' + code +
    ' (hubungkan /exec dengan aksi requestPasswordReset untuk pengiriman email otomatis dari server).';
}

function confirmResetPasswordWithCode() {
  const email = (document.getElementById('resetEmailInput').value || '').trim().toLowerCase();
  const codeInput = (document.getElementById('resetCodeInput').value || '').trim();
  const newPass = (document.getElementById('resetNewPassInput').value || '').trim();
  const statusEl = document.getElementById('resetEmailStatus');

  if (newPass.length < 4) {
    statusEl.textContent = 'Sandi baru minimal 4 karakter.';
    return;
  }

  const codesMap = JSON.parse(localStorage.getItem(RESET_CODES_KEY) || '{}');
  const savedReset = codesMap[email];
  if (!savedReset || savedReset.code !== codeInput || Date.now() > savedReset.expiresAt) {
    statusEl.textContent = 'Kode reset tidak valid atau sudah kedaluwarsa.';
    return;
  }

  const users = getUsersList();
  const idx = users.findIndex(u => (u.email || '').toLowerCase() === email);
  if (idx < 0) {
    statusEl.textContent = 'Akun email tidak ditemukan.';
    return;
  }

  users[idx].password = newPass;
  saveUsersList(users);
  delete codesMap[email];
  localStorage.setItem(RESET_CODES_KEY, JSON.stringify(codesMap));

  alert('Sandi berhasil direset! Silakan login dengan sandi baru.');
  closeModal('modalResetEmail');
}

async function openUserManagementModal() {
  if (!activeSessionUser || activeSessionUser.role !== 'Administrator') {
    alert('Menu ini khusus untuk peran Administrator.');
    return;
  }
  openModal('modalUsers');

  const gasUrl = getEffectiveGasUrl();
  if (gasUrl) {
    try {
      const res = await fetch(gasUrl + '?action=getUsers');
      const json = await res.json();
      if (json.status === 'success' && Array.isArray(json.data) && json.data.length > 0) {
        saveUsersList(json.data);
      }
    } catch (e) {}
  }

  renderUsersTable();
}

function renderUsersTable() {
  const container = document.getElementById('usersTableContainer');
  const users = getUsersList();

  container.innerHTML = `
    <table class="lampiran-table ">
      <thead>
        <tr>
          <th style="width:${ket?5:6}%;">NO</th>
          <th>NAMA</th>
          <th>USERNAME</th>
          <th>EMAIL</th>
          <th style="width:13%;">PERAN</th>
          <th style="width:11%;">STATUS</th>
          <th style="width:26%;">AKSI</th>
        </tr>
      </thead>
      <tbody>
        ${users.map((u, idx) => `
          <tr>
            <td class="text-center">${idx + 1}.</td>
            <td>${u.nama || '-'}</td>
            <td><strong>${u.username || '-'}</strong></td>
            <td>${u.email || '-'}</td>
            <td class="text-center">${u.role || 'Operator'}</td>
            <td class="text-center">${u.active === false ? 'Nonaktif' : 'Aktif'}</td>
            <td class="text-center">
              <button type="button" class="btn btn-sm btn-primary" onclick="editUserAccount(${idx})">Edit</button>
              <button type="button" class="btn btn-sm btn-secondary" onclick="toggleUserActive(${idx})">${u.active === false ? 'Aktifkan' : 'Nonaktif'}</button>
              ${u.username !== 'admin'
                ? `<button type="button" class="btn btn-sm btn-danger" onclick="deleteUserAccount(${idx})">Hapus</button>`
                : ''}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function editUserAccount(idx) {
  const users = getUsersList();
  const target = users[idx];
  if (!target) return;

  const nextNama = prompt('Nama Lengkap:', target.nama || '');
  if (nextNama === null) return;

  const nextEmail = prompt('Email Akun:', target.email || '');
  if (nextEmail === null) return;

  const cleanEmail = nextEmail.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    alert('Masukkan alamat email yang valid.');
    return;
  }

  const nextRole = target.username === 'admin'
    ? 'Administrator'
    : (prompt('Peran (Operator / Administrator):', target.role || 'Operator') || target.role || 'Operator');

  const nextPass = prompt('Sandi Baru (kosongkan jika tidak ingin mengubah sandi):', '');
  if (nextPass === null) return;

  target.nama = nextNama.trim() || target.nama;
  target.email = cleanEmail;
  target.role = (nextRole.trim() === 'Administrator') ? 'Administrator' : 'Operator';
  if (nextPass.trim().length >= 4) {
    target.password = nextPass.trim();
  }

  saveUsersList(users);

  if (activeSessionUser && (activeSessionUser.id === target.id || activeSessionUser.username === target.username)) {
    activeSessionUser.user = target.nama;
    activeSessionUser.email = target.email;
    activeSessionUser.role = target.role;
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(activeSessionUser));
    showApp(activeSessionUser);
  }

  const gasUrl = getEffectiveGasUrl();
  if (gasUrl) {
    try {
      await fetch(gasUrl, {
        method: 'POST',
        body: JSON.stringify({
          action: 'saveUser',
          id: target.id,
          nama: target.nama,
          username: target.username,
          email: target.email,
          role: target.role,
          password: target.password,
          active: target.active !== false
        })
      });
    } catch (e) {}
  }

  alert('Data akun berhasil diperbarui.');
  renderUsersTable();
}

async function createUserAccount() {
  const nama = (document.getElementById('newUserNama').value || '').trim();
  const username = (document.getElementById('newUserUsername').value || '').trim();
  const email = (document.getElementById('newUserEmail').value || '').trim().toLowerCase();
  const role = document.getElementById('newUserRole').value || 'Operator';
  const password = (document.getElementById('newUserPass').value || '').trim();

  if (!nama || !username || !email || password.length < 4) {
    alert('Lengkapi Nama, Username, Email, dan Sandi minimal 4 karakter.');
    return;
  }

  const users = getUsersList();
  if (users.some(u => u.username.toLowerCase() === username.toLowerCase() || (u.email || '').toLowerCase() === email)) {
    alert('Username atau Email sudah terdaftar.');
    return;
  }

  const newAccount = {
    id: 'USR-' + Date.now(),
    nama,
    username,
    email,
    role,
    password,
    active: true
  };

  users.push(newAccount);
  saveUsersList(users);

  const gasUrl = getEffectiveGasUrl();
  if (gasUrl) {
    try {
      await fetch(gasUrl, {
        method: 'POST',
        body: JSON.stringify({
          action: 'saveUser',
          id: newAccount.id,
          nama: newAccount.nama,
          username: newAccount.username,
          email: newAccount.email,
          role: newAccount.role,
          password: newAccount.password,
          active: true
        })
      });
    } catch (e) {}
  }

  document.getElementById('newUserNama').value = '';
  document.getElementById('newUserUsername').value = '';
  document.getElementById('newUserEmail').value = '';
  document.getElementById('newUserPass').value = '';
  renderUsersTable();
}

function toggleUserActive(idx) {
  const users = getUsersList();
  if (!users[idx]) return;
  if (users[idx].username === 'admin') {
    alert('Akun Administrator utama tidak dapat dinonaktifkan.');
    return;
  }
  users[idx].active = users[idx].active === false ? true : false;
  saveUsersList(users);
  renderUsersTable();
}

function deleteUserAccount(idx) {
  const users = getUsersList();
  if (!users[idx] || users[idx].username === 'admin') return;
  if (!confirm('Hapus akun login ini?')) return;
  users.splice(idx, 1);
  saveUsersList(users);
  renderUsersTable();
}

function showApp(sessionObj) {
  activeSessionUser = sessionObj;
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('appShell').classList.remove('hidden');
  document.getElementById('activeOperatorLabel').textContent =
    sessionObj.user + ' (' + (sessionObj.role || 'Operator') + ') • Sistem Informasi Administrasi Penugasan Pertahanan';

  const adminBtn = document.getElementById('btnManageUsers');
  if (adminBtn) {
    if ((sessionObj.role || '') === 'Administrator') {
      adminBtn.classList.remove('hidden');
    } else {
      adminBtn.classList.add('hidden');
    }
  }

  syncJabatanDatalist();
  updateEditingBanner();
  updatePaperSize();
  renderEditors();
  render();
}

function updateEditingBanner() {
  const banner = document.getElementById('editingBanner');
  const idEl = document.getElementById('editingDocId');
  if (currentEditingDocId) {
    idEl.textContent = currentEditingDocId;
    banner.classList.remove('hidden');
  } else {
    idEl.textContent = '-';
    banner.classList.add('hidden');
  }
}

function detachEditingDoc() {
  currentEditingDocId = null;
  updateEditingBanner();
  alert('Mode edit dilepas. Menyimpan berikutnya akan membuat ID surat baru.');
}

window.onload = () => {
  getUsersList();
  const effectiveUrl = getEffectiveGasUrl();
  document.getElementById('gasUrlInput').value = effectiveUrl;

  const savedLogo = localStorage.getItem(LOGO_STORAGE_KEY) || '';
  if (savedLogo) {
    state.logoSrc = savedLogo;
    if (savedLogo.startsWith('http')) {
      document.getElementById('logoUrlInput').value = savedLogo;
    }
  }

  const session = JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || 'null');
  if (session && session.loggedIn) {
    document.getElementById('loginUserInput').value = session.username || session.user || 'admin';
    showApp(session);
  } else {
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('appShell').classList.add('hidden');
  }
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

function switchTab(tabId, btn) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  btn.classList.add('active');
}

function newDocument() {
  if (!confirm('Buat draf surat perintah baru?')) return;
  currentEditingDocId = null;
  updateEditingBanner();
  document.getElementById('nomorSurat').value = 'NOMOR: SPRIN/      /      /2026';
  document.getElementById('pertimbangan').value = 'bahwa dalam rangka ... perlu dikeluarkan Surat Perintah.';
  document.getElementById('tanggalSurat').value = '      Desember 2026';
  state.dasar = [''];
  state.personel = [{ nama: '', pangkat: '', jabatan: '', jabatanTim: '', keterangan: '' }];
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
        <button type="button" class="btn btn-sm btn-danger" onclick="removeDasar(${idx})">Hapus</button>
      </div>
      <textarea rows="2" oninput="state.dasar[${idx}]=this.value; render()">${item}</textarea>
    </div>
  `).join('');

  document.getElementById('personelList').innerHTML = state.personel.map((p, idx) => `
    <div class="card-item">
      <div class="row-between">
        <small><strong>Personel #${idx + 1}</strong></small>
        <div class="card-actions-inline">
          <button type="button" class="btn btn-sm btn-secondary" onclick="openPegawaiPicker(${idx + 1})">📒 Sisip</button>
          <button type="button" class="btn btn-sm btn-primary" onclick="insertPersonelAt(${idx + 1})">+ Sisip Bawah</button>
          <button type="button" class="btn btn-sm btn-danger" onclick="removePersonel(${idx})">Hapus</button>
        </div>
      </div>
      <input type="text" placeholder="Nama & Gelar" value="${escapeAttr(p.nama)}" oninput="state.personel[${idx}].nama=this.value; render()" />
      <textarea rows="2" placeholder="Pangkat/Gol & NRP/NIP" oninput="state.personel[${idx}].pangkat=this.value; render()">${p.pangkat}</textarea>
      <input type="text" list="masterJabatanList" placeholder="Jabatan Organik" value="${escapeAttr(p.jabatan)}" oninput="state.personel[${idx}].jabatan=this.value; render()" />
      <input type="text" list="masterJabatanList" placeholder="Jabatan dalam Tim / Panitia" value="${escapeAttr(p.jabatanTim)}" oninput="state.personel[${idx}].jabatanTim=this.value; render()" />
      <input type="text" placeholder="Keterangan (opsional)" value="${escapeAttr(p.keterangan||'')}" oninput="state.personel[${idx}].keterangan=this.value; render()" />
    </div>
  `).join('');

  const footerEl = document.getElementById('personelListFooter');
  if (footerEl) {
    footerEl.innerHTML = state.personel.length > 0 ? `
      <div class="row-between" style="margin-top:10px; padding-top:8px; border-top:1px dashed var(--border);">
        <small>Tambah personel lagi:</small>
        <div>
          <button type="button" class="btn btn-sm btn-secondary" onclick="openPegawaiPicker()">📒 Pilih Pegawai</button>
          <button type="button" class="btn btn-sm btn-primary" onclick="addPersonel()">+ Tambah</button>
        </div>
      </div>
    ` : '';
  }

  document.getElementById('untukList').innerHTML = state.untuk.map((u, idx) => `
    <div class="card-item">
      <div class="row-between">
        <small><strong>Poin ${idx + 1}</strong></small>
        <button type="button" class="btn btn-sm btn-danger" onclick="removeUntuk(${idx})">Hapus</button>
      </div>
      <textarea rows="2" oninput="state.untuk[${idx}]=this.value; render()">${u}</textarea>
    </div>
  `).join('');
}

function addDasar() { state.dasar.push(''); renderEditors(); render(); }
function removeDasar(i) { state.dasar.splice(i, 1); renderEditors(); render(); }
function addPersonel() { state.personel.push({ nama: '', pangkat: '', jabatan: '', jabatanTim: '', keterangan: '' }); renderEditors(); render(); }
function insertPersonelAt(index) {
  const safeIdx = Math.max(0, Math.min(state.personel.length, index));
  state.personel.splice(safeIdx, 0, { nama: '', pangkat: '', jabatan: '', jabatanTim: '', keterangan: '' });
  renderEditors();
  render();
}
function removePersonel(i) { state.personel.splice(i, 1); renderEditors(); render(); }
function addUntuk() { state.untuk.push(''); renderEditors(); render(); }
function removeUntuk(i) { state.untuk.splice(i, 1); renderEditors(); render(); }

function formatMultiline(str) {
  return (str || '').replace(/\n/g, '<br>');
}

function formatNextPersonPreview(item) {
  if (!item || !item.p) return '';
  const cleanName = String(item.p.nama || '').trim();
  const firstWord = cleanName.split(/\s+/)[0] || '';
  return `${item.num}. ${firstWord}...`;
}

function buildLampiranTableHtml(rowsWithIndex, lampModel) {
  const ket = document.getElementById('showKeterangan') && document.getElementById('showKeterangan').checked;
  if (lampModel === 'panitia') {
    return `
      <table class="lampiran-table ">
        <thead>
          <tr>
            <th style="width:${ket?5:6}%;">NO</th>
            <th style="width:${ket?19:23}%;">NAMA</th>
            <th style="width:${ket?20:21}%;">PANGKAT/GOL<br>NRP/NIP</th>
            <th style="width:${ket?23:30}%;">JABATAN</th>
            <th style="width:${ket?18:20}%;">${(document.getElementById('judulJabatanTim')||{}).value||'JABATAN DALAM TIM'}</th>${ket?'<th class="col-keterangan" style="width:15%;">KET</th>':''}
          </tr>
          <tr class="col-num-row"><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td>${ket?'<td>6</td>':''}</tr>
        </thead>
        <tbody>
          ${rowsWithIndex.map(({ p, num }) => `
            <tr>
              <td class="text-center">${num}.</td>
              <td>${p.nama}</td>
              <td class="text-center col-pangkat">${formatMultiline(p.pangkat)}</td>
              <td class="text-justify">${p.jabatan}</td>
              <td class="text-center">${p.jabatanTim}</td>${ket?`<td class="col-keterangan">${p.keterangan||''}</td>`:''}
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  return `
    <table class="lampiran-table ">
      <thead>
        <tr>
          <th style="width:${ket?5:6}%;">NO</th>
          <th style="width:27%;">NAMA</th>
          <th style="width:24%;">PANGKAT/GOL<br>NRP/NIP</th>
          <th style="width:43%;">JABATAN</th>${ket?'<th class="col-keterangan" style="width:15%;">KET</th>':''}
        </tr>
        <tr class="col-num-row"><td>1</td><td>2</td><td>3</td><td>4</td>${ket?'<td>5</td>':''}</tr>
      </thead>
      <tbody>
        ${rowsWithIndex.map(({ p, num }) => `
          <tr>
            <td class="text-center">${num}.</td>
            <td>${p.nama}</td>
            <td class="text-center col-pangkat">${formatMultiline(p.pangkat)}</td>
            <td class="text-justify">${p.jabatan}</td>${ket?`<td class="col-keterangan">${p.keterangan||''}</td>`:''}
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function splitRowsByDirectDomBounds(rowsWithIndex, lampModel, bottomReservePx) {
  if (rowsWithIndex.length === 0) return [];

  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-99999px';
  host.style.top = '0';
  host.style.width = '177mm';
  host.style.fontFamily = 'Arial, Helvetica, sans-serif';
  host.style.fontSize = '11pt';
  host.style.lineHeight = '1.35';
  host.innerHTML = buildLampiranTableHtml(rowsWithIndex, lampModel);
  document.body.appendChild(host);

  const trList = Array.from(host.querySelectorAll('tbody tr'));
  const chunks = [];
  let startIdx = 0;
  let pageTop = trList[0] ? trList[0].getBoundingClientRect().top : 0;

  for (let i = 0; i < trList.length; i++) {
    const trBottom = trList[i].getBoundingClientRect().bottom;
    if (trBottom - pageTop > bottomReservePx && i > startIdx) {
      chunks.push(rowsWithIndex.slice(startIdx, i));
      startIdx = i;
      pageTop = trList[i].getBoundingClientRect().top;
    }
  }

  if (startIdx < rowsWithIndex.length) {
    chunks.push(rowsWithIndex.slice(startIdx));
  }

  document.body.removeChild(host);

  if (chunks.length > 1 && chunks[chunks.length - 1].length === 1) {
    const lone = chunks.pop()[0];
    chunks[chunks.length - 1].push(lone);
  }

  return chunks;
}

function render() {
  const _pp=document.getElementById('previewPanel'); const _st=_pp?_pp.scrollTop:0;
  const paperSize = document.getElementById('paperSize').value.toLowerCase();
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

  const judul = document.getElementById('judulSurat').value;
  const nomorRaw = document.getElementById('nomorSurat').value;
  document.getElementById('prevJudul').textContent = judul;
  document.getElementById('prevNomor').textContent = preserveExactSpaces(nomorRaw);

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

  const mode = document.getElementById('personelMode').value;
  const lampOptions = document.getElementById('lampiranOptions');
  const page2 = document.getElementById('page2');
  const lampMainFlow = document.getElementById('lampiranMainFlow');
  const lampContContainer = document.getElementById('lampiranContinuationContainer');
  const prevNextNote1 = document.getElementById('prevNextNote1');
  const prevKepada = document.getElementById('prevKepada');

  const showTtd = document.getElementById('showTtd').checked;
  document.getElementById('ttdFields').style.display = showTtd ? 'block' : 'none';
  const tempat = document.getElementById('tempatSurat').value;
  const tanggalRaw = document.getElementById('tanggalSurat').value;
  const tanggalSpaced = preserveExactSpaces(tanggalRaw);
  let jabTtd = document.getElementById('jabatanTtd').value.trim(); if(jabTtd && !jabTtd.endsWith(',')) jabTtd += ',';
  const namaTtd = document.getElementById('namaTtd').value;
  const pangkatTtd = document.getElementById('pangkatTtd').value;

  const parafLines=(document.getElementById('parafList2')?.value||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const parafHtml=!document.getElementById('parafHidden2')?.checked&&parafLines.length?`<div style="margin-left:${document.getElementById('parafPosisi2')?.value||0}%;font-size:${document.getElementById('parafUkuran2')?.value||11}pt;text-align:left;margin-top:${document.getElementById('parafAtas2')?.value||18}px">Paraf:<br><table style="border-collapse:collapse">${parafLines.map((x,i)=>`<tr><td style="padding:0 6px 0 0">${i+1}. ${x}</td><td style="padding:0">:</td></tr>`).join('')}</table></div>`:'';
  const paraf1Lines=(document.getElementById('parafList')?.value||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const paraf1Html=!document.getElementById('parafHidden')?.checked&&paraf1Lines.length?`<div style="margin-left:${document.getElementById('parafPosisi')?.value||0}%;font-size:${document.getElementById('parafUkuran')?.value||11}pt;text-align:left;margin-top:${document.getElementById('parafAtas')?.value||18}px">Paraf:<br><table style="border-collapse:collapse">${paraf1Lines.map((x,i)=>`<tr><td style="padding:0 6px 0 0">${i+1}. ${x}</td><td style="padding:0">:</td></tr>`).join('')}</table></div>`:'';
  const tembLines=(document.getElementById('tembusanList')?.value||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const tembusanHtml=tembLines.length?`<div style="margin-left:${document.getElementById('tembusanPosisi')?.value||0}%;margin-top:${document.getElementById('tembusanAtas')?.value||36}px;text-align:left">Tembusan:<div style="height:14px"></div><table style="border-collapse:collapse;border-bottom:1px solid #000;width:fit-content;max-width:340px">${tembLines.map((x,i)=>`<tr><td style="padding:0 18px 0 0;vertical-align:top;">${i+1}.</td><td style="padding:0;">${x}${i===tembLines.length-1&&!x.endsWith('.')?'.':''}</td></tr>`).join('')}</table></div>`:'';
  const ttdBlockHtml = showTtd ? `
    <div class="ttd-box">
      <div class="keep-spaces">${tempat}, ${tanggalSpaced}</div>
      <div style="margin-top:4px;">${jabTtd}</div>
      <div class="ttd-space"></div>
      <div class="ttd-nama">${namaTtd}</div>
      <div>${pangkatTtd}</div>
    </div>${parafHtml}
  ` : '';

  if (mode === 'lampiran') {
    lampOptions.style.display = 'block';
    page2.style.display = 'block';
    lampContContainer.innerHTML = '';
    lampContContainer.style.display = 'none';
    if (prevNextNote1) prevNextNote1.innerHTML = `<div style="margin-left:${document.getElementById('penyambungPosisi')?.value||65}%;margin-top:${document.getElementById('penyambungAtas')?.value||0}px;text-align:left">${(document.getElementById('penyambung1')?.value||'').replace(/\n/g,'<br>')}</div>`;

    prevKepada.innerHTML = `
      <table class="kurung-table">
        <tr><td class="kurung-label">Nama</td><td class="kurung-mark">:)</td><td></td></tr>
        <tr><td class="kurung-label">Pangkat/Korp/Gol/NRP/NIP</td><td class="kurung-mark">:)</td><td>sesuai daftar terlampir</td></tr>
        <tr><td class="kurung-label">Jabatan</td><td class="kurung-mark">:)</td><td></td></tr>
      </table>
    `;

    document.getElementById('prevTtd1').innerHTML = showTtd ? `
      <div class="ttd-box">
        <div>Dikeluarkan di ${tempat}</div>
        <div class="keep-spaces">pada tanggal ${tanggalSpaced}</div>
        <div style="margin-top:6px;">${jabTtd}</div>
        <div class="ttd-space"></div>
        <div class="ttd-nama">${namaTtd}</div>
        <div>${pangkatTtd}</div>
      </div><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:24px">${tembusanHtml}${paraf1Html}</div>
    ` : '';

    const nomorLampiranRaw = nomorRaw.replace(/^NOMOR:\s*/i, '');
    document.getElementById('lampPejabat').textContent = document.getElementById('lampiranPejabat').value;
    document.getElementById('lampNomor').textContent = preserveExactSpaces(nomorLampiranRaw);
    document.getElementById('lampTanggal').textContent = tanggalSpaced;
    document.getElementById('prevJudulLampiran').innerHTML = formatMultiline(
      document.getElementById('judulLampiran').value
    );

    const lampModel = document.getElementById('lampiranModel').value;
    const allIndexed = state.personel.map((p, idx) => ({ p, num: idx + 1 }));

    const pageMmH = paperSize === 'a4' ? 267 : 300;
    const firstBudgetPx = Math.round((pageMmH - 38) * 3.7795);
    const contBudgetPx = Math.round((pageMmH - 62) * 3.7795);

    const firstSplit = splitRowsByDirectDomBounds(allIndexed, lampModel, firstBudgetPx);

    if (firstSplit.length <= 1) {
      lampMainFlow.innerHTML = buildLampiranTableHtml(allIndexed, lampModel);
      document.getElementById('prevTtd2').innerHTML = ttdBlockHtml;
    } else {
      const firstPageRows = firstSplit[0];
      const remainingRows = allIndexed.slice(firstPageRows.length);

      lampMainFlow.innerHTML = buildLampiranTableHtml(firstPageRows, lampModel);
      document.getElementById('prevTtd2').innerHTML = '';

      const contChunks = splitRowsByDirectDomBounds(remainingRows, lampModel, contBudgetPx);

      if (prevNextNote1 && contChunks[0] && contChunks[0][0]) {
        const note1 = formatNextPersonPreview(contChunks[0][0]);
        prevNextNote1.innerHTML = `<div style="margin-left:${document.getElementById('penyambungPosisi')?.value||65}%;margin-top:${document.getElementById('penyambungAtas')?.value||0}px;text-align:left">${.replace(/\n/g,'<br>')}</div>`;
      }

      lampContContainer.style.display = 'block';
      lampContContainer.innerHTML = contChunks.map((chunk, idx) => {
        const lampPageNum = idx + 2;
        const isLast = idx === contChunks.length - 1;
        const nextChunk = !isLast ? contChunks[idx + 1] : null;
        const nextFirst = nextChunk && nextChunk[0] ? nextChunk[0] : null;
        const nextLabel = formatNextPersonPreview(nextFirst);
        const nextNoteHtml = nextLabel
          ? `<div class="lampiran-next-note">${nextLabel}</div>`
          : '';

        return `
          <div class="paper ${paperSize}">
            <div class="page-number-top">${lampPageNum}</div>
            ${buildLampiranTableHtml(chunk, lampModel)}
            <div class="ttd-wrapper">${isLast ? ttdBlockHtml : ''}</div><div style="margin-left:${document.getElementById('penyambungPosisi')?.value||65}%;margin-top:${document.getElementById('penyambungAtas')?.value||0}px;text-align:left">${(document.getElementById('penyambung'+(idx+2))?.value||'').replace(/\n/g,'<br>')}</div>
            
          </div>
        `;
      }).join('');
    }
  } else {
    lampOptions.style.display = 'none';
    page2.style.display = 'none';
    lampContContainer.style.display = 'none';
    lampContContainer.innerHTML = '';
    if (prevNextNote1) prevNextNote1.innerHTML = `<div style="margin-left:${document.getElementById('penyambungPosisi')?.value||65}%;margin-top:${document.getElementById('penyambungAtas')?.value||0}px;text-align:left">${(document.getElementById('penyambung'+(idx+2))?.value||'').replace(/\n/g,'<br>')}</div>`;
    prevKepada.innerHTML = state.personel.map((p, idx) => `
      <table class="sub-table" style="margin-bottom:6px;">
        ${state.personel.length > 1
          ? `<tr><td class="sub-no" rowspan="3">${idx + 1}.</td><td style="width:185px;">Nama</td><td style="width:12px;">:</td><td><strong>${p.nama}</strong></td></tr>`
          : `<tr><td style="width:195px;">Nama</td><td style="width:12px;">:</td><td><strong>${p.nama}</strong></td></tr>`}
        <tr><td>Pangkat/Korp/Gol/NRP/NIP</td><td>:</td><td>${p.pangkat.replace(/\n/g, ' / ')}</td></tr>
        <tr><td class="text-justify">Jabatan</td><td>:</td><td class="text-justify">${p.jabatan}</td></tr>
      </table>
    `).join('');

    document.getElementById('prevTtd1').innerHTML = showTtd ? `
      <div class="ttd-box">
        <div>Dikeluarkan di ${tempat}</div>
        <div class="keep-spaces">pada tanggal ${tanggalSpaced}</div>
        <div style="margin-top:6px;">${jabTtd}</div>
        <div class="ttd-space"></div>
        <div class="ttd-nama">${namaTtd}</div>
        <div>${pangkatTtd}</div>
      </div><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:24px">${tembusanHtml}${paraf1Html}</div>
    ` : '';
  }

  if(_pp) _pp.scrollTop=_st;
  document.getElementById('prevUntuk').innerHTML = `<table class="sub-table">` + state.untuk.map((u, i) => `
    <tr>
      <td class="sub-no">${i + 1}.</td>
      <td class="justify">${u}</td>
    </tr>
  `).join('') + `</table>`;
}

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

function openJabatanModal() {
  openModal('modalJabatan');
  renderJabatanList();
}

function renderJabatanList() {
  const container = document.getElementById('jabatanContainer');
  const list = getJabatanMasterList();
  if (list.length === 0) {
    container.innerHTML = '<p>Belum ada data jabatan tersimpan.</p>';
    return;
  }
  container.innerHTML = `
    <table class="lampiran-table ">
      <thead>
        <tr>
          <th style="width:8%;">NO</th>
          <th>NAMA JABATAN</th>
          <th style="width:24%;">KATEGORI</th>
          <th style="width:22%;">AKSI</th>
        </tr>
      </thead>
      <tbody>
        ${list.map((j, idx) => `
          <tr>
            <td class="text-center">${idx + 1}.</td>
            <td>${j.nama}</td>
            <td class="text-center">${j.kategori || 'Umum'}</td>
            <td class="text-center">
              <button type="button" class="btn btn-sm btn-primary" onclick="applyJabatanToLastPersonel(${idx})">Pakai</button>
              <button type="button" class="btn btn-sm btn-danger" onclick="deleteJabatan(${idx})">Hapus</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function saveNewJabatan() {
  const nama = (document.getElementById('newJabNama').value || '').trim();
  const kategori = document.getElementById('newJabKategori').value || 'Organik & Tim';
  if (!nama) return;

  const list = getJabatanMasterList();
  if (!list.some(item => item.nama.toLowerCase() === nama.toLowerCase())) {
    list.push({ nama, kategori });
    localStorage.setItem(JABATAN_LOCAL_KEY, JSON.stringify(list));
  }

  document.getElementById('newJabNama').value = '';
  syncJabatanDatalist();
  renderJabatanList();
}

function deleteJabatan(idx) {
  const list = getJabatanMasterList();
  list.splice(idx, 1);
  localStorage.setItem(JABATAN_LOCAL_KEY, JSON.stringify(list));
  syncJabatanDatalist();
  renderJabatanList();
}

function applyJabatanToLastPersonel(idx) {
  const list = getJabatanMasterList();
  const jab = list[idx];
  if (!jab) return;
  if (state.personel.length === 0) {
    state.personel.push({ nama: '', pangkat: '', jabatan: jab.nama, jabatanTim: '' });
  } else {
    const target = state.personel[state.personel.length - 1];
    if ((jab.kategori || '').includes('Tim')) {
      target.jabatanTim = jab.nama;
    } else {
      target.jabatan = jab.nama;
    }
  }
  renderEditors();
  render();
  closeModal('modalJabatan');
}

function saveGasUrl() {
  const url = document.getElementById('gasUrlInput').value.trim();
  localStorage.setItem(GAS_STORAGE_KEY, url);
  alert('URL /exec Google Apps Script SIAP GAS HAN berhasil disimpan!');
  closeModal('modalSheets');
}

function buildPayload() {
  const stateWithoutHeavyLogo = { ...state };
  return {
    paperSize: document.getElementById('paperSize').value,
    kopPreset: document.getElementById('kopPreset').value,
    kopLine1: document.getElementById('kopLine1').value,
    kopLine2: document.getElementById('kopLine2').value,
    kopLine3: document.getElementById('kopLine3').value,
    kopAlign: document.getElementById('kopAlign').value,
    logoHeight: document.getElementById('logoHeight').value,
    kopFontSize: document.getElementById('kopFontSize').value,
    judulSurat: document.getElementById('judulSurat').value,
    nomorSurat: document.getElementById('nomorSurat').value,
    pertimbangan: document.getElementById('pertimbangan').value,
    personelMode: document.getElementById('personelMode').value,
    lampiranModel: document.getElementById('lampiranModel').value,
      showKeterangan: document.getElementById('showKeterangan').checked,
    lampiranPejabat: document.getElementById('lampiranPejabat').value,
    judulLampiran: document.getElementById('judulLampiran').value,
    showTtd: document.getElementById('showTtd').checked,
    tempatSurat: document.getElementById('tempatSurat').value,
    tanggalSurat: document.getElementById('tanggalSurat').value,
    jabatanTtd: document.getElementById('jabatanTtd').value,
    namaTtd: document.getElementById('namaTtd').value,
    pangkatTtd: document.getElementById('pangkatTtd').value,
    judulJabatanTim: document.getElementById('judulJabatanTim')?.value || 'JABATAN DALAM TIM',
    parafList: document.getElementById('parafList')?.value || '',
    parafHidden: !!document.getElementById('parafHidden')?.checked,
    parafPosisi: document.getElementById('parafPosisi')?.value || '0',
    parafAtas: document.getElementById('parafAtas')?.value || '18',
    parafUkuran: document.getElementById('parafUkuran')?.value || '11',
    parafList2: document.getElementById('parafList2')?.value || '',
    parafHidden2: !!document.getElementById('parafHidden2')?.checked,
    parafPosisi2: document.getElementById('parafPosisi2')?.value || '0',
    parafAtas2: document.getElementById('parafAtas2')?.value || '18',
    parafUkuran2: document.getElementById('parafUkuran2')?.value || '11',
    tembusanList: document.getElementById('tembusanList')?.value || '',
    tembusanPosisi: document.getElementById('tembusanPosisi')?.value || '0',
    tembusanAtas: document.getElementById('tembusanAtas')?.value || '36',
    state: stateWithoutHeavyLogo
  };
}

function upsertLocalJob(jobEntry) {
  const jobs = JSON.parse(localStorage.getItem(LOCAL_JOBS_KEY) || '[]');
  const idx = jobs.findIndex(item => item.id === jobEntry.id);
  if (idx >= 0) {
    jobs[idx] = jobEntry;
  } else {
    jobs.unshift(jobEntry);
  }
  try {
    localStorage.setItem(LOCAL_JOBS_KEY, JSON.stringify(jobs));
  } catch (e) {
    const lightEntry = {
      ...jobEntry,
      payload: JSON.stringify({
        ...JSON.parse(jobEntry.payload),
        state: { ...state, logoSrc: '' }
      })
    };
    if (idx >= 0) jobs[idx] = lightEntry;
    else jobs[0] = lightEntry;
    localStorage.setItem(LOCAL_JOBS_KEY, JSON.stringify(jobs));
  }
}

function saveAsNew(){currentEditingDocId=null;updateEditingBanner();saveToSheets();}
async function saveToSheets() {
  const payload = buildPayload();
  const docId = currentEditingDocId || ('SPRIN-' + Date.now());
  const jobRecord = {
    id: docId,
    timestamp: new Date().toLocaleString('id-ID'),
    nomor: payload.nomorSurat,
    tanggal: payload.tanggalSurat,
    kop: payload.kopPreset,
    judul: payload.judulSurat,
    tugas: state.untuk[0] || '',
    jumlah: state.personel.length + ' orang',
    payload: JSON.stringify(payload)
  };

  upsertLocalJob(jobRecord);
  currentEditingDocId = docId;
  updateEditingBanner();

  const gasUrl = getEffectiveGasUrl();
  if (!gasUrl) {
    alert('Pekerjaan tersimpan di riwayat lokal browser (ID: ' + docId + '). Bisa langsung dibuka/diedit lagi di menu Riwayat & Edit.');
    return;
  }

  try {
    const res = await fetch(gasUrl, {
      method: 'POST', mode:'no-cors', headers:{'Content-Type':'text/plain;charset=utf-8'},
      body: JSON.stringify({
        action: 'saveSpt',
        id: docId,
        nomor: payload.nomorSurat,
        tanggal: payload.tanggalSurat,
        kop: payload.kopPreset,
        judul: payload.judulSurat,
        tugas: state.untuk[0] || '',
        jumlah: state.personel.length + ' orang',
        payload: payload
      })
    });
    alert('Pekerjaan terkirim ke Google Sheet! ID: ' + docId);
  } catch (err) {
    alert('Tersimpan di riwayat lokal (ID: ' + docId + '), namun gagal mengirim ke Google Sheets. Periksa URL /exec & akses "Anyone".');
  }
}

async function loadHistory() {
  openModal('modalHistory');
  const container = document.getElementById('historyContainer');
  container.innerHTML = 'Memuat daftar pekerjaan tersimpan...';

  let list = JSON.parse(localStorage.getItem(LOCAL_JOBS_KEY) || '[]');
  const gasUrl = getEffectiveGasUrl();

  if (gasUrl) {
    try {
      const res = await fetch(gasUrl + '?action=getAll');
      const json = await res.json();
      if (json.data && Array.isArray(json.data)) {
        const mergedMap = new Map();
        list.forEach(item => mergedMap.set(item.id || item.nomor + item.timestamp, item));
        json.data.forEach(item => {
          const key = item.id || item.nomor + item.timestamp;
          if (!mergedMap.has(key)) mergedMap.set(key, item);
        });
        list = Array.from(mergedMap.values());
      }
    } catch (e) {}
  }

  if (list.length === 0) {
    container.innerHTML = '<p>Belum ada pekerjaan tersimpan. Klik <strong>Simpan Pekerjaan</strong> di atas untuk menyimpan draf.</p>';
    return;
  }

  window._historyCache = list;
  container.innerHTML = `
    <table class="lampiran-table" style="margin-top:10px;">
      <thead>
        <tr>
          <th>Waktu</th>
          <th>Nomor Surat</th>
          <th>Tanggal</th>
          <th>Personel</th>
          <th>Aksi</th>
        </tr>
      </thead>
      <tbody>
        ${list.map((row, idx) => `
          <tr>
            <td>${row.timestamp || '-'}</td>
            <td><strong>${row.nomor || '-'}</strong></td>
            <td>${row.tanggal || '-'}</td>
            <td>${row.jumlah || '-'}</td>
            <td>
              <button type="button" class="btn btn-sm btn-primary" onclick="restoreHistory(${idx})">✏️ Buka &amp; Edit</button>
              <button type="button" class="btn btn-sm btn-danger" onclick="deleteLocalJob(${idx})">Hapus</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function deleteLocalJob(idx) {
  const target = window._historyCache[idx];
  if (!target || !confirm('Hapus pekerjaan ini dari riwayat lokal?')) return;
  const jobs = JSON.parse(localStorage.getItem(LOCAL_JOBS_KEY) || '[]');
  const filtered = jobs.filter(j => j.id !== target.id);
  localStorage.setItem(LOCAL_JOBS_KEY, JSON.stringify(filtered));
  if (currentEditingDocId === target.id) {
    currentEditingDocId = null;
    updateEditingBanner();
  }
  loadHistory();
}

function restoreHistory(idx) {
  const row = window._historyCache[idx];
  let data = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload; if(typeof data==='string') data=JSON.parse(data); if(!data){alert('Data pekerjaan ini belum ada di Spreadsheet. Simpan lagi dari komputer pertama ya.');return;}

  currentEditingDocId = row.id || ('SPRIN-' + Date.now());
  updateEditingBanner();

  document.getElementById('paperSize').value = data.paperSize || 'F4';
  document.getElementById('kopPreset').value = data.kopPreset || 'infohan';
  document.getElementById('kopLine1').value = data.kopLine1 || '';
  document.getElementById('kopLine2').value = data.kopLine2 || '';
  document.getElementById('kopLine3').value = data.kopLine3 || '';
  document.getElementById('kopAlign').value = data.kopAlign || 'tepi';
  if (data.logoHeight) document.getElementById('logoHeight').value = data.logoHeight;
  if (data.kopFontSize) document.getElementById('kopFontSize').value = data.kopFontSize;
  document.getElementById('judulSurat').value = data.judulSurat || '';
  document.getElementById('nomorSurat').value = data.nomorSurat || '';
  document.getElementById('pertimbangan').value = data.pertimbangan || '';
  document.getElementById('personelMode').value = data.personelMode || 'lampiran';
  document.getElementById('lampiranModel').value = data.lampiranModel || 'panitia';
  document.getElementById('showKeterangan').checked = !!data.showKeterangan;
  document.getElementById('lampiranPejabat').value = data.lampiranPejabat || 'Karo Infohan Setjen Kemhan';
  document.getElementById('judulLampiran').value = data.judulLampiran || '';
  document.getElementById('showTtd').checked = data.showTtd !== false;
  document.getElementById('tempatSurat').value = data.tempatSurat || '';
  document.getElementById('tanggalSurat').value = data.tanggalSurat || '';
  document.getElementById('jabatanTtd').value = data.jabatanTtd || '';
  document.getElementById('namaTtd').value = data.namaTtd || '';
  document.getElementById('pangkatTtd').value = data.pangkatTtd || '';
  if (document.getElementById('judulJabatanTim')) document.getElementById('judulJabatanTim').value = data.judulJabatanTim || 'JABATAN DALAM TIM';
  if (document.getElementById('parafList')) document.getElementById('parafList').value = data.parafList || '';
  if (document.getElementById('parafHidden')) document.getElementById('parafHidden').checked = !!data.parafHidden;
  if (document.getElementById('parafPosisi')) document.getElementById('parafPosisi').value = data.parafPosisi ?? '0';
  if (document.getElementById('parafAtas')) document.getElementById('parafAtas').value = data.parafAtas ?? '18';
  if (document.getElementById('parafUkuran')) document.getElementById('parafUkuran').value = data.parafUkuran ?? '11';
  if (document.getElementById('parafList2')) document.getElementById('parafList2').value = data.parafList2 ?? data.parafList ?? '';
  if (document.getElementById('parafHidden2')) document.getElementById('parafHidden2').checked = !!data.parafHidden2;
  if (document.getElementById('parafPosisi2')) document.getElementById('parafPosisi2').value = data.parafPosisi2 ?? '0';
  if (document.getElementById('parafAtas2')) document.getElementById('parafAtas2').value = data.parafAtas2 ?? '18';
  if (document.getElementById('parafUkuran2')) document.getElementById('parafUkuran2').value = data.parafUkuran2 ?? '11';
  if (document.getElementById('tembusanList')) document.getElementById('tembusanList').value = data.tembusanList || '';
  if (document.getElementById('tembusanPosisi')) document.getElementById('tembusanPosisi').value = data.tembusanPosisi ?? '0';
  if (document.getElementById('tembusanAtas')) document.getElementById('tembusanAtas').value = data.tembusanAtas ?? '36';

  const previousLogo = state.logoSrc;
  state = data.state || state;
  if (!state.logoSrc && previousLogo) {
    state.logoSrc = previousLogo;
  }

  updatePaperSize();
  renderEditors();
  render();
  closeModal('modalHistory');
}

function closePegawaiModal() {
  insertPegawaiAtIndex = null;
  closeModal('modalPegawai');
}

async function openPegawaiPicker(targetIndex = null) {
  insertPegawaiAtIndex = targetIndex;
  const titleEl = document.getElementById('pegawaiModalTitle');
  if (titleEl) {
    titleEl.textContent = targetIndex !== null
      ? `Database Master Pegawai (Sisip ke Urutan #${targetIndex + 1})`
      : 'Database Master Pegawai';
  }

  openModal('modalPegawai');
  const container = document.getElementById('pegawaiContainer');
  let list = JSON.parse(localStorage.getItem(PEGAWAI_LOCAL_KEY) || '[]');
  const gasUrl = getEffectiveGasUrl();

  if (gasUrl) {
    try {
      const res = await fetch(gasUrl + '?action=getPegawai');
      const json = await res.json();
      if (Array.isArray(json.data) && json.data.length) {
        // Gabung data Spreadsheet + data tersimpan di browser ini.
        // Balasan kosong dari Spreadsheet tidak boleh menghapus data lokal
        // yang sudah disimpan, supaya data tetap terlihat di layar.
        const seen = new Set();
        list = [...json.data, ...list].filter(p => {
          const key = `${(p.nama || '').trim().toLowerCase()}|${(p.pangkat || '').trim().toLowerCase()}`;
          if (!p.nama || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        localStorage.setItem(PEGAWAI_LOCAL_KEY, JSON.stringify(list));
      }
    } catch (e) {}
  }

  window._pegawaiCache = list;
  if (list.length === 0) {
    container.innerHTML = '<p>Belum ada data pegawai yang tampil.</p><button type="button" class="btn btn-primary" onclick="seedPegawaiDariPersonel()">Ambil dari personel saat ini & simpan ke database</button>';
    return;
  }

  container.innerHTML = `
    <p><strong>${list.length} pegawai tampil.</strong> <button type="button" class="btn btn-sm btn-primary" onclick="seedPegawaiDariPersonel()">Perbarui dari personel saat ini</button></p>
    <table class="lampiran-table">
      <thead><tr><th>Nama</th><th>Pangkat/Gol &amp; NRP/NIP</th><th>Jabatan</th><th>Aksi</th></tr></thead>
      <tbody>
        ${list.map((p, i) => `
          <tr>
            <td>${p.nama}</td>
            <td>${p.pangkat}</td>
            <td class="text-justify">${p.jabatan}</td>
            <td class="text-center"><button type="button" class="btn btn-sm btn-primary" onclick="pickPegawai(${i})">+ Pilih</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function pickPegawai(i) {
  const p = window._pegawaiCache[i];
  const entry = {
    nama: p.nama,
    pangkat: p.pangkat,
    jabatan: p.jabatan,
    jabatanTim: 'Anggota'
  };

  if (insertPegawaiAtIndex !== null) {
    const safeIdx = Math.max(0, Math.min(state.personel.length, insertPegawaiAtIndex));
    state.personel.splice(safeIdx, 0, entry);
  } else {
    state.personel.push(entry);
  }

  insertPegawaiAtIndex = null;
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

  const gasUrl = getEffectiveGasUrl();
  if (gasUrl) {
    await fetch(gasUrl, {
      method: 'POST',
      body: JSON.stringify({ action: 'savePegawai', nama, pangkat, jabatan })
    });
  }

  document.getElementById('newPegNama').value = '';
  document.getElementById('newPegPangkat').value = '';
  document.getElementById('newPegJabatan').value = '';
  openPegawaiPicker(insertPegawaiAtIndex);
}

function saveToWord(){
  const isi=document.getElementById('previewPanel').innerHTML;
  const html='<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>body{font-family:Arial}table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:4px}</style></head><body>'+isi+'</body></html>';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+html],{type:'application/msword'}));a.download='SPRIN-Siap-Gas-Han.doc';a.click();URL.revokeObjectURL(a.href);
}

async function seedPegawaiDariPersonel(){
  const list=state.personel.filter(p=>p.nama).map(p=>({nama:p.nama,pangkat:p.pangkat,jabatan:p.jabatan}));
  localStorage.setItem(PEGAWAI_LOCAL_KEY,JSON.stringify(list));
  const gasUrl=getEffectiveGasUrl();
  if(gasUrl){for(const p of list){try{await fetch(gasUrl,{method:'POST',body:JSON.stringify({action:'savePegawai',...p})});}catch(e){}}}
  await openPegawaiPicker(insertPegawaiAtIndex);
  alert(list.length + ' pegawai tersimpan dan sekarang tampil di Database Master Pegawai.');
}
