const user = ui.checkAuth(['student', 'admin']); // Admin can view it potentially if navigating manually
if (user) {
  document.getElementById('welcome-message').textContent = `Welcome, ${user.name}`;
  initStudentDashboard();
}

function initStudentDashboard() {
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

  loadAttendance();
  loadTimetable();
  loadCirculars();
}

async function loadAttendance() {
  try {
    const data = await api.request('/student/attendance');
    
    // Update Stats
    document.getElementById('attendancePercentage').textContent = `${data.summary.percentage}%`;
    document.getElementById('attendanceRatio').textContent = `${data.summary.present} present out of ${data.summary.total} total classes`;

    // Update Table
    const tbody = document.querySelector('#studentRecordsTable tbody');
    tbody.innerHTML = '';
    
    if(data.records.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">No attendance marked yet.</td></tr>';
      return;
    }

    data.records.forEach(r => {
      const badge = r.status === 'present' ? 'badge-success' : 'badge-danger';
      tbody.innerHTML += `
        <tr>
          <td>${r.date}</td>
          <td>${r.class_name}</td>
          <td><span class="badge ${badge}">${r.status.toUpperCase()}</span></td>
        </tr>
      `;
    });
  } catch (e) {}
}

async function loadTimetable() {
  try {
    // Calling general timetable. In a robust system, this filters by classes the student is enrolled in.
    const timetable = await api.request('/timetable');
    const tbody = document.querySelector('#studentTimetableTable tbody');
    tbody.innerHTML = '';
    
    if (timetable.length === 0) {
       tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No timetable available.</td></tr>';
       return;
    }

    timetable.forEach(t => {
      tbody.innerHTML += `
        <tr>
          <td>${t.class_name || 'N/A'}</td>
          <td>${t.subject}</td>
          <td>${t.time}</td>
          <td>${t.teacher_name || 'N/A'}</td>
        </tr>
      `;
    });
  } catch(e) {}
}

async function loadCirculars() {
  try {
    const circulars = await api.request('/circulars');
    const container = document.getElementById('studentCircularsList');
    container.innerHTML = '';
    
    if (circulars.length === 0) {
      container.innerHTML = '<p class="text-muted">No circulars posted.</p>';
      return;
    }

    circulars.forEach(c => {
      container.innerHTML += `
        <div style="padding: 1.5rem; background: var(--bg-color); border: 1px solid var(--border); border-radius: var(--radius-md);">
          <div class="flex justify-between items-center mb-2">
            <h4 style="margin:0">${c.title}</h4>
            <span class="text-muted" style="font-size: 0.85rem">${c.date}</span>
          </div>
          <p class="text-muted" style="margin:0">${c.message}</p>
        </div>
      `;
    });
  } catch(e) {}
}
