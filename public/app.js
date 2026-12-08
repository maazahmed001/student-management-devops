'use strict';

const form = document.getElementById('studentForm');
const formTitle = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const statusMessage = document.getElementById('statusMessage');
const studentsBody = document.getElementById('studentsBody');
const studentCount = document.getElementById('studentCount');
const versionBadge = document.getElementById('versionBadge');
const storageBadge = document.getElementById('storageBadge');

const studentIdInput = document.getElementById('studentId');
const rollNumberInput = document.getElementById('rollNumber');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const departmentInput = document.getElementById('department');

function setStatus(text, isError = false) {
  statusMessage.textContent = text;
  statusMessage.className = `status-message ${isError ? 'status-err' : 'status-ok'}`;
}

function resetForm() {
  studentIdInput.value = '';
  form.reset();
  formTitle.textContent = 'Add Student';
  submitBtn.textContent = 'Add Student';
  cancelBtn.classList.add('hidden');
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function loadHealth() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    versionBadge.textContent = `v${data.version}`;
    storageBadge.textContent = `DB: ${data.storage}`;
  } catch (_err) {
    storageBadge.textContent = 'Offline';
  }
}

async function loadStudents() {
  const res = await fetch('/api/students');
  const data = await res.json();
  const students = data.students || [];

  studentCount.textContent = `${students.length} total`;

  if (students.length === 0) {
    studentsBody.innerHTML =
      '<tr><td colspan="6" class="empty-state">No students added yet. Use the form to add one.</td></tr>';
    return;
  }

  studentsBody.innerHTML = students
    .map(
      (s) => `
      <tr>
        <td>${s.id}</td>
        <td>${escapeHtml(s.rollNumber)}</td>
        <td>${escapeHtml(s.name)}</td>
        <td>${escapeHtml(s.email)}</td>
        <td>${escapeHtml(s.department)}</td>
        <td class="action-cell">
          <button class="btn btn-small btn-edit" data-action="edit" data-id="${s.id}">Edit</button>
          <button class="btn btn-small btn-delete" data-action="delete" data-id="${s.id}">Delete</button>
        </td>
      </tr>`
    )
    .join('');

  studentsBody.querySelectorAll('button[data-action="edit"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = students.find((s) => s.id === Number(btn.dataset.id));
      if (!target) return;
      studentIdInput.value = String(target.id);
      rollNumberInput.value = target.rollNumber;
      nameInput.value = target.name;
      emailInput.value = target.email;
      departmentInput.value = target.department;
      formTitle.textContent = `Update Student #${target.id}`;
      submitBtn.textContent = 'Save Changes';
      cancelBtn.classList.remove('hidden');
      setStatus('');
    });
  });

  studentsBody.querySelectorAll('button[data-action="delete"]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const delRes = await fetch(`/api/students/${id}`, { method: 'DELETE' });
      if (delRes.ok) {
        setStatus(`Deleted student #${id}.`);
        if (studentIdInput.value === String(id)) {
          resetForm();
        }
        await loadStudents();
      } else {
        setStatus('Failed to delete student.', true);
      }
    });
  });
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = {
    rollNumber: rollNumberInput.value.trim(),
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    department: departmentInput.value.trim()
  };

  const editingId = studentIdInput.value;
  const endpoint = editingId ? `/api/students/${editingId}` : '/api/students';
  const method = editingId ? 'PUT' : 'POST';

  const res = await fetch(endpoint, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  if (!res.ok) {
    setStatus(data.error || 'Operation failed.', true);
    return;
  }

  setStatus(editingId ? `Updated student #${editingId} successfully.` : 'Student added successfully.');
  resetForm();
  await loadStudents();
});

cancelBtn.addEventListener('click', () => {
  resetForm();
  setStatus('Edit cancelled.');
});

loadHealth();
loadStudents();
