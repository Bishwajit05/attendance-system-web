document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const submitBtn = e.target.querySelector('button[type="submit"]');

  submitBtn.disabled = true;
  submitBtn.textContent = 'Signing in...';

  try {
    const data = await api.request('/login', 'POST', { email, password });

    // Save to local storage
    localStorage.setItem('token', data.accessToken);
    localStorage.setItem('user', JSON.stringify({
      id: data.id,
      name: data.name,
      role: data.role,
      email: data.email
    }));

    ui.showToast('Login successful!', 'success');

    // Redirect based on role
    setTimeout(() => {
      if (data.role === 'admin') {
        window.location.href = './pages/admin.html';
      } else if (data.role === 'teacher') {
        window.location.href = './pages/teacher.html';
      } else {
        window.location.href = './pages/student.html';
      }
    }, 1000);

  } catch (error) {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Sign In';
    // Error is handled by api.js
  }
});

// If already logged in, redirect
window.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  if (token && user) {
    if (user.role === 'admin') window.location.href = './pages/admin.html';
    else if (user.role === 'teacher') window.location.href = './pages/teacher.html';
    else window.location.href = './pages/student.html';
  }
});


