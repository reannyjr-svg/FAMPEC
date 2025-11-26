document.getElementById('year').textContent = new Date().getFullYear();

const form = document.getElementById('contactForm');
const status = document.getElementById('formStatus');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  status.textContent = 'Enviando...';
  const data = {
    name: form.name.value,
    email: form.email.value,
    phone: form.phone.value,
    message: form.message.value,
  };
  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (res.ok) {
      status.textContent = 'Mensagem enviada — obrigado!';
      form.reset();
    } else {
      const err = await res.text();
      status.textContent = 'Erro: ' + err;
    }
  } catch (err) {
    status.textContent = 'Erro ao enviar. Verifique a ligação.';
  }
});
