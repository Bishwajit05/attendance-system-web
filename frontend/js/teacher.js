const user = ui.checkAuth(['admin', 'teacher']);
if (user) {
  document.getElementById('welcome-message').textContent = `Welcome, ${user.name}`;
  initTeacherDashboard();
}

let assignedClasses = [];
let loadedStudents = [];

function initTeacherDashboard() {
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

  // Set today's date by default
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('attendanceDateTake').value = today;

  loadAssignedClasses();
}

async function loadAssignedClasses() {
  try {
    assignedClasses = await api.request('/teacher/classes');
    
    let options = '<option value="">Select Class</option>';
    assignedClasses.forEach(c => {
      options += `<option value="${c.id}">${c.name}</option>`;
    });

    document.getElementById('classSelectTake').innerHTML = options;
    document.getElementById('classSelectView').innerHTML = options;
  } catch (e) {
    console.error(e);
  }
}

async function loadStudentsForAttendance() {
  const classId = document.getElementById('classSelectTake').value;
  if (!classId) return ui.showToast('Select a class first', 'error');

  try {
    // get students
    loadedStudents = await api.request(`/teacher/classes/${classId}/students`);
    
    const studentsListArea = document.getElementById('studentsListArea');
    const studentsList = document.getElementById('studentsList');
    const noStudentsMsg = document.getElementById('noStudentsMsg');

    if (loadedStudents.length === 0) {
      studentsListArea.classList.add('hidden');
      noStudentsMsg.classList.remove('hidden');
      return;
    }

    noStudentsMsg.classList.add('hidden');
    studentsListArea.classList.remove('hidden');
    
    studentsList.innerHTML = '';
    loadedStudents.forEach(st => {
      studentsList.innerHTML += `
        <div class="attendance-row">
          <div>
            <strong>${st.name}</strong> <span class="text-muted">(${st.email})</span>
          </div>
          <div class="status-toggle">
            <label>
              <input type="radio" name="status_${st.id}" value="present" checked> Present
            </label>
            <label>
              <input type="radio" name="status_${st.id}" value="absent"> Absent
            </label>
          </div>
        </div>
      `;
    });

  } catch (e) {}
}

async function submitAttendance() {
  const classId = document.getElementById('classSelectTake').value;
  const date = document.getElementById('attendanceDateTake').value;
  
  if (!date) return ui.showToast('Select a date', 'error');

  const records = [];
  loadedStudents.forEach(st => {
    const radio = document.querySelector(`input[name="status_${st.id}"]:checked`);
    if(radio) {
      records.push({ student_id: st.id, status: radio.value });
    }
  });

  try {
    await api.request('/teacher/attendance', 'POST', {
      class_id: parseInt(classId),
      date,
      records
    });
    ui.showToast('Attendance submitted successfully');
    
    // reset
    document.getElementById('studentsListArea').classList.add('hidden');
  } catch (e) {}
}

async function fetchPastAttendance() {
  const classId = document.getElementById('classSelectView').value;
  const dateObj = document.getElementById('attendanceDateView').value;

  if (!classId) return ui.showToast('Please select a class', 'error');

  try {
    let url = `/teacher/attendance/${classId}`;
    if (dateObj) url += `?date=${dateObj}`;

    const records = await api.request(url);
    const tbody = document.querySelector('#pastAttendanceTable tbody');
    tbody.innerHTML = '';
    
    if(records.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">No records found.</td></tr>';
      return;
    }

    records.forEach(r => {
      const badge = r.status === 'present' ? 'badge-success' : 'badge-danger';
      tbody.innerHTML += `
        <tr>
          <td>${r.date}</td>
          <td>${r.student_name}</td>
          <td><span class="badge ${badge}">${r.status.toUpperCase()}</span></td>
        </tr>
      `;
    });
  } catch(e) {}
}
