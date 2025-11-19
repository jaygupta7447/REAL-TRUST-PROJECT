// public/js/admin.js
let cropper = null;
let currentFileTarget = null; // 'project' or 'client'
let croppedBlob = null;
let basicAuthHeader = null;

// Ask admin for credentials (cached)


// helper to call admin-protected endpoints
function authFetch(url, opts = {}) {
  const header = ensureAuth();
  if (!header) return Promise.reject(new Error('No auth provided.'));
  opts.headers = opts.headers || {};
  opts.headers['Authorization'] = header;
  return fetch(url, opts);
}

// tab UI
function showTab(tab) {
  document.querySelectorAll('.tab-content').forEach(s => s.style.display = 'none');
  const el = document.getElementById('tab-' + tab);
  if (el) el.style.display = 'block';
}

document.querySelectorAll('.tabs button')?.forEach(b => {
  b.addEventListener('click', () => {
    const tab = b.getAttribute('data-tab');
    showTab(tab);
    if (tab === 'projects') loadProjectsAdmin();
    if (tab === 'clients') loadClientsAdmin();
    if (tab === 'contacts') loadContacts();
    if (tab === 'subscribers') loadSubscribers();
  });
});
showTab('projects');
loadProjectsAdmin();

// Load projects (protected)
async function loadProjectsAdmin() {
  try {
    const res = await authFetch('/api/projects');
    const data = await res.json();
    const container = document.getElementById('projects-admin-list');
    if (!container) return;
    if (!data.length) container.innerHTML = '<p>No projects yet.</p>';
    else {
      container.innerHTML = data.map(p => `
        <div class="card">
          ${p.image ? `<img src="${p.image}" style="width:100%;height:150px;object-fit:cover;border-radius:6px">` : ''}
          <h3 style="margin-top:8px">${escapeHtml(p.name)}</h3>
          <p class="small-muted">${escapeHtml((p.description||'').slice(0,150))}</p>
        </div>
      `).join('');
    }
  } catch (err) {
    console.error('Failed to load projects', err);
  }
}

// Load clients (protected)
async function loadClientsAdmin() {
  try {
    const res = await authFetch('/api/clients');
    const data = await res.json();
    const container = document.getElementById('clients-admin-list');
    if (!container) return;
    if (!data.length) container.innerHTML = '<p>No clients yet.</p>';
    else {
      container.innerHTML = data.map(c => `
        <div class="card">
          ${c.image ? `<img src="${c.image}" style="width:100%;height:140px;object-fit:cover;border-radius:6px">` : ''}
          <h3 style="margin-top:8px">${escapeHtml(c.name)}</h3>
          <p class="small-muted designation">${escapeHtml(c.designation)}</p>
          <p class="small-muted">${escapeHtml((c.description||'').slice(0,120))}</p>
        </div>
      `).join('');
    }
  } catch (err) {
    console.error('Failed to load clients', err);
  }
}

// Load contacts (admin)
async function loadContacts(){
  try {
    const res = await authFetch('/api/contacts');
    const data = await res.json();
    const table = document.getElementById('contacts-table');
    if(!table) return;
    if(!data.length){ table.innerHTML = '<tr><td colspan="5">No responses yet</td></tr>'; return; }
    table.innerHTML = `<thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th>City</th><th>When</th></tr></thead><tbody>` +
      data.map(c => `<tr><td>${escapeHtml(c.fullName)}</td><td>${escapeHtml(c.email)}</td><td>${escapeHtml(c.mobile)}</td><td>${escapeHtml(c.city)}</td><td>${new Date(c.createdAt).toLocaleString()}</td></tr>`).join('') + `</tbody>`;
  } catch (err) {
    alert('Failed to load contacts: ' + err.message);
  }
}

// Load subscribers (admin)
async function loadSubscribers(){
  try {
    const res = await authFetch('/api/subscribers');
    const data = await res.json();
    const table = document.getElementById('subscribers-table');
    if(!table) return;
    if(!data.length){ table.innerHTML='<tr><td colspan="2">No subscribers yet</td></tr>'; return;}
    table.innerHTML = `<thead><tr><th>Email</th><th>When</th></tr></thead><tbody>` +
      data.map(s => `<tr><td>${escapeHtml(s.email)}</td><td>${new Date(s.createdAt).toLocaleString()}</td></tr>`).join('') + `</tbody>`;
  } catch (err) {
    alert('Failed to load subscribers: ' + err.message);
  }
}

// Prepare image inputs
function prepareImageInput(id, target) {
  const input = document.getElementById(id);
  if (!input) return;
  input.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    currentFileTarget = target;
    openCropModal(file);
  });
}
prepareImageInput('project-image-input', 'project');
prepareImageInput('client-image-input', 'client');

// Crop modal logic
const cropModal = document.getElementById('crop-modal');
const cropImageEl = document.getElementById('crop-image');
const cropCancel = document.getElementById('crop-cancel');
const cropApply = document.getElementById('crop-apply');

function openCropModal(file) {
  if (!cropModal || !cropImageEl) return;
  const reader = new FileReader();
  reader.onload = () => {
    cropImageEl.src = reader.result;
    cropModal.style.display = 'flex';
    if (cropper) cropper.destroy();
    cropper = new Cropper(cropImageEl, {
      aspectRatio: 450/350,
      viewMode: 1,
      autoCropArea: 1,
      responsive: true,
      background: false
    });
  };
  reader.readAsDataURL(file);
}

cropCancel?.addEventListener('click', () => {
  cropModal.style.display = 'none';
  cropper?.destroy();
  cropper = null;
  if (currentFileTarget === 'project') document.getElementById('project-image-input').value = '';
  if (currentFileTarget === 'client') document.getElementById('client-image-input').value = '';
  currentFileTarget = null;
});

cropApply?.addEventListener('click', () => {
  if (!cropper) return;
  cropper.getCroppedCanvas({ width:450, height:350 }).toBlob((blob) => {
    croppedBlob = blob;
    cropModal.style.display = 'none';
    cropper.destroy();
    cropper = null;
    alert('Image cropped. Now click Add Project/Client to upload.');
  }, 'image/jpeg', 0.9);
});

// Add project form submit
document.getElementById('add-project')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  if (!f) return;
  try {
    const fd = new FormData();
    fd.append('name', f.name.value);
    fd.append('description', f.description.value || '');
    if (croppedBlob && currentFileTarget === 'project') fd.append('image', croppedBlob, 'project.jpg');
    else {
      const fileInput = document.getElementById('project-image-input');
      if (fileInput.files?.[0]) fd.append('image', fileInput.files[0]);
    }
    const res = await authFetch('/api/projects', { method:'POST', body: fd });
    const r = await res.json();
    if (r.success) {
      alert('Project added.');
      f.reset();
      croppedBlob = null;
      currentFileTarget = null;
      loadProjectsAdmin();
    } else {
      alert('Error: ' + (r.error || JSON.stringify(r)));
    }
  } catch (err) {
    alert('Failed to add project: ' + err.message);
  }
});

// Add client form submit
document.getElementById('add-client')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  if (!f) return;
  try {
    const fd = new FormData();
    fd.append('name', f.name.value);
    fd.append('designation', f.designation.value);
    fd.append('description', f.description.value || '');
    if (croppedBlob && currentFileTarget === 'client') fd.append('image', croppedBlob, 'client.jpg');
    else {
      const fileInput = document.getElementById('client-image-input');
      if (fileInput.files?.[0]) fd.append('image', fileInput.files[0]);
    }
    const res = await authFetch('/api/clients', { method:'POST', body: fd });
    const r = await res.json();
    if (r.success) {
      alert('Client added.');
      f.reset();
      croppedBlob = null;
      currentFileTarget = null;
      loadClientsAdmin();
    } else {
      alert('Error: ' + (r.error || JSON.stringify(r)));
    }
  } catch (err) {
    alert('Failed to add client: ' + err.message);
  }
});

// logout
document.getElementById('logoutBtn')?.addEventListener('click', () => {
  basicAuthHeader = null;
  alert('Cleared stored admin credentials. Reloading...');
  location.reload();
});

// escape HTML helper
function escapeHtml(s){ if(!s) return ''; return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }
