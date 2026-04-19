// Check Auth
const user = ui.checkAuth(['admin']);
if (user) {
  document.getElementById('welcome-message').textContent = `Welcome, Admin ${user.name}`;
  initAdminDashboard();
}

// Substate caching
let cachedUsers = [];
let cachedClasses = [];

function initAdminDashboard() {
  // Navigation handling
  const links = document.querySelectorAll('.sidebar-nav a');
  const sections = document.querySelectorAll('.section-content');

  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      links.forEach(l => l.classList.remove('active'));
      sections.forEach(s => s.classList.remove('active'));
      
      link.classList.add('active');
      const sectionId = `${link.getAttribute('data-section')}-section`;
      document.getElementById(sectionId).classList.add('active');
    });
  });

  // Initial loads
  loadUsers();
  loadClasses();
  loadTimetable();
  loadCirculars();

  // Bind forms
  document.getElementById('addUserForm').addEventListener('submit', handleAddUser);
  document.getElementById('addClassForm').addEventListener('submit', handleAddClass);
  document.getElementById('addTimetableForm').addEventListener('submit', handleAddTimetable);
  document.getElementById('addCircularForm').addEventListener('submit', handleAddCircular);
}

// ==========================
// Users Management
// ==========================
async function loadUsers() {
  try {
    const users = await api.request('/users');
    cachedUsers = users; // store globally for other form dropdowns
    
    // update table
    const tbody = document.querySelector('#usersTable tbody');
    tbody.innerHTML = '';
    
    users.forEach(u => {
      tbody.innerHTML += `
        <tr>
          <td>${u.id}</td>
          <td>${u.name}</td>
          <td>${u.email}</td>
          <td><span class="badge ${u.role === 'admin' ? 'badge-danger' : 'badge-success'}">${u.role.toUpperCase()}</span></td>
          <td>
            <button class="btn btn-danger" style="padding:0.3rem 0.6rem; font-size:0.8rem;" onclick="deleteUser(${u.id})">Delete</button>
          </td>
        </tr>
      `;
    });

    populateTeacherDropdowns();
  } catch (e) {
    console.error('Failed to view users', e);
  }
}

async function handleAddUser(e) {
  e.preventDefault();
  const name = document.getElementById('addUserName').value;
  const email = document.getElementById('addUserEmail').value;
  const password = document.getElementById('addUserPassword').value;
  const role = document.getElementById('addUserRole').value;

  try {
    await api.request('/users', 'POST', { name, email, password, role });
    ui.showToast('User created successfully');
    document.getElementById('addUserForm').reset();
    loadUsers();
  } catch (e) {
    // error shown by api
  }
}

async function deleteUser(id) {
  if(!confirm('Are you sure you want to delete this user?')) return;
  try {
    await api.request(`/users/${id}`, 'DELETE');
    ui.showToast('User deleted');
    loadUsers();
  } catch(e) {}
}

// ==========================
// Classes Management
// ==========================
function populateTeacherDropdowns() {
  const teachers = cachedUsers.filter(u => u.role === 'teacher');
  let teacherOpts = '<option value="">Select Teacher</option>';
  teachers.forEach(t => { teacherOpts += `<option value="${t.id}">${t.name}</option>`; });
  
  document.getElementById('addClassTeacher').innerHTML = teacherOpts;
  document.getElementById('addTimetableTeacher').innerHTML = teacherOpts;
}

async function loadClasses() {
  try {
    const classes = await api.request('/classes');
    cachedClasses = classes;

    const tbody = document.querySelector('#classesTable tbody');
    tbody.innerHTML = '';
    
    let classOpts = '<option value="">Select Class</option>';

    classes.forEach(c => {
      tbody.innerHTML += `
        <tr>
          <td>${c.id}</td>
          <td>${c.name}</td>
          <td>${c.teacher_name || 'Unassigned'}</td>
          <td>
            <button class="btn btn-danger" style="padding:0.3rem 0.6rem; font-size:0.8rem;" onclick="deleteClass(${c.id})">Delete</button>
          </td>
        </tr>
      `;
      classOpts += `<option value="${c.id}">${c.name}</option>`;
    });

    document.getElementById('addTimetableClass').innerHTML = classOpts;
  } catch(e) {}
}

async function handleAddClass(e) {
  e.preventDefault();
  const name = document.getElementById('addClassName').value;
  const teacher_id = document.getElementById('addClassTeacher').value;

  try {
    await api.request('/classes', 'POST', { name, teacher_id: parseInt(teacher_id) });
    ui.showToast('Class created successfully');
    document.getElementById('addClassForm').reset();
    loadClasses();
  } catch(e) {}
}

async function deleteClass(id) {
  if(!confirm('Delete this class?')) return;
  try {
    await api.request(`/classes/${id}`, 'DELETE');
    ui.showToast('Class deleted');
    loadClasses();
  } catch(e) {}
}

// ==========================
// Timetable Management
// ==========================
async function loadTimetable() {
  try {
    const timetable = await api.request('/timetable');
    const tbody = document.querySelector('#timetableTable tbody');
    tbody.innerHTML = '';
    
    timetable.forEach(t => {
      tbody.innerHTML += `
        <tr>
          <td>${t.class_name}</td>
          <td>${t.subject}</td>
          <td>${t.time}</td>
          <td>${t.teacher_name || 'N/A'}</td>
        </tr>
      `;
    });
  } catch(e) {}
}

async function handleAddTimetable(e) {
  e.preventDefault();
  const class_id = parseInt(document.getElementById('addTimetableClass').value);
  const subject = document.getElementById('addTimetableSubject').value;
  const time = document.getElementById('addTimetableTime').value;
  const teacher_id = parseInt(document.getElementById('addTimetableTeacher').value);

  try {
    await api.request('/timetable', 'POST', { class_id, subject, time, teacher_id });
    ui.showToast('Timetable row added');
    document.getElementById('addTimetableForm').reset();
    loadTimetable();
  } catch(e) {}
}

// ==========================
// Circulars Management
// ==========================
async function loadCirculars() {
  try {
    const circulars = await api.request('/circulars');
    const tbody = document.querySelector('#circularsTable tbody');
    tbody.innerHTML = '';
    
    circulars.forEach(c => {
      tbody.innerHTML += `
        <tr>
          <td>${c.date}</td>
          <td><b>${c.title}</b></td>
          <td>${c.message}</td>
          <td>
            <button class="btn btn-danger" style="padding:0.3rem 0.6rem; font-size:0.8rem;" onclick="deleteCircular(${c.id})">Delete</button>
          </td>
        </tr>
      `;
    });
  } catch(e) {}
}

async function handleAddCircular(e) {
  e.preventDefault();
  const title = document.getElementById('addCircularTitle').value;
  const message = document.getElementById('addCircularMessage').value;

  try {
    await api.request('/circulars', 'POST', { title, message });
    ui.showToast('Circular posted');
    document.getElementById('addCircularForm').reset();
    loadCirculars();
  } catch(e) {}
}

async function deleteCircular(id) {
  if(!confirm('Delete this circular?')) return;
  try {
    await api.request(`/circulars/${id}`, 'DELETE');
    ui.showToast('Circular deleted');
    loadCirculars();
  } catch(e) {}
}
