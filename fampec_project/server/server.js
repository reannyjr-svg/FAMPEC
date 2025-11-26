// server/server.js
require('dotenv').config();
const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// --- Nodemailer setup ---
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || '',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
});

// Contact endpoint (sends email)
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;
    if (!name || !email || !message) return res.status(400).send('Dados incompletos');

    const mailOptions = {
      from: `${process.env.FROM_NAME || 'FAMPEC'} <${process.env.FROM_EMAIL || 'contato@example.com'}>`,
      to: process.env.FROM_EMAIL || 'contato@example.com',
      subject: `Contacto FAMPEC — ${name}`,
      text: `Nome: ${name}\nEmail: ${email}\nTelefone: ${phone || '—'}\n\nMensagem:\n${message}`,
      html: `<p><strong>Nome:</strong> ${name}</p><p><strong>Email:</strong> ${email}</p><p><strong>Telefone:</strong> ${phone || '—'}</p><hr/><p>${message}</p>`,
    };

    await transporter.sendMail(mailOptions);
    console.log('Contacto recebido e email enviado:', { name, email, phone });
    return res.status(200).send('ok');
  } catch (err) {
    console.error('Erro ao enviar email:', err);
    return res.status(500).send('falha ao enviar email');
  }
});

// --- M-Pesa example (generic) ---
async function getMpesaToken() {
  const auth = Buffer.from(`${process.env.MPESA_CLIENT_ID || ''}:${process.env.MPESA_CLIENT_SECRET || ''}`).toString('base64');
  const url = `${process.env.MPESA_API_BASE || ''}/oauth/v1/generate?grant_type=client_credentials`;
  const res = await axios.post(url, null, { headers: { Authorization: `Basic ${auth}` } });
  return res.data.access_token;
}

app.post('/api/mpesa/pay', async (req, res) => {
  try {
    const { phone, amount, accountRef } = req.body;
    if (!phone || !amount) return res.status(400).send('Número e valor obrigatórios');

    const token = await getMpesaToken();
    const payload = {
      BusinessShortCode: process.env.MPESA_SHORTCODE || '',
      Amount: amount,
      PartyA: phone,
      PartyB: process.env.MPESA_SHORTCODE || '',
      PhoneNumber: phone,
      CallBackURL: process.env.MPESA_CALLBACK_URL || '',
      AccountReference: accountRef || 'FAMPEC',
      TransactionDesc: 'Pagamento FAMPEC'
    };

    const resp = await axios.post(`${process.env.MPESA_API_BASE || ''}/mpesa/stkpush/v1/processrequest`, payload, {
      headers: { Authorization: `Bearer ${token}` }
    });

    return res.status(200).json(resp.data);
  } catch (err) {
    console.error('Erro M-Pesa:', err?.response?.data || err.message);
    return res.status(500).send('falha na integração M-Pesa');
  }
});

app.post('/api/mpesa/callback', (req, res) => {
  console.log('MPesa callback recebido:', req.body);
  // aqui deveria validar e gravar a transação em BD
  res.status(200).send('ok');
});

// Fallback to SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
