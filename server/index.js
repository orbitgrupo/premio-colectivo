require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
const {
  readState,
  writeState,
  defaultState,
  getAdminPinFromEnv,
  getSharePerParticipant,
  checkEventExpiry,
  generateAccountCode,
  findUserIdByAccountCode,
  MIN_WITHDRAWAL
} = require('./store');
const PayPal = require('./paypal');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = path.join(__dirname, '..');

const adminTokens = new Map();

app.use(cors());
app.use(express.json());
app.use(express.static(ROOT));

function formatMoney(amount) {
  const n = Number(amount);
  if (n > 0 && n < 0.01) return Number(n.toFixed(4));
  return Number(n.toFixed(2));
}

function verifyAdminPin(pin, state) {
  const envPin = process.env.ADMIN_PIN;
  if (envPin && pin === envPin) return true;
  return pin === state.adminPin;
}

function publicEventPayload(state, userId) {
  const count = state.participants.length;
  const share = getSharePerParticipant(state);
  const participated = userId ? state.participants.includes(userId) : false;
  const withdrawn = userId ? state.withdrawnUsers.includes(userId) : false;
  let balance = 0;
  if (participated && !withdrawn) balance = share;

  return {
    prize: state.prize,
    endTime: state.endTime,
    eventActive: state.eventActive,
    eventId: state.eventId,
    participantCount: count,
    sharePerParticipant: formatMoney(share),
    hasParticipated: participated,
    userBalance: formatMoney(balance),
    canWithdraw: balance >= MIN_WITHDRAWAL
  };
}

function requireAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token || !adminTokens.has(token)) {
    return res.status(401).json({ error: 'No autorizado' });
  }
  next();
}

function createToken() {
  return crypto.randomBytes(32).toString('hex');
}

// --- Público ---

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    paypal: PayPal.getModeLabel(),
    paypalConfigured: PayPal.isConfigured()
  });
});

app.get('/api/config', (req, res) => {
  res.json({
    paypalMode: PayPal.getModeLabel(),
    paypalConfigured: PayPal.isConfigured(),
    minWithdrawal: MIN_WITHDRAWAL
  });
});

app.get('/api/event', (req, res) => {
  const state = readState();
  checkEventExpiry(state);
  const userId = req.query.userId || null;
  res.json(publicEventPayload(state, userId));
});

app.post('/api/participate', (req, res) => {
  const { userId } = req.body || {};
  if (!userId) return res.status(400).json({ error: 'userId requerido' });

  const state = readState();
  checkEventExpiry(state);

  if (!state.eventActive) {
    return res.status(400).json({ error: 'No hay evento activo' });
  }
  if (state.participants.includes(userId)) {
    return res.status(400).json({ error: 'Ya participaste en este evento' });
  }

  state.participants.push(userId);
  if (!state.accountCodes[userId]) {
    state.accountCodes[userId] = generateAccountCode();
  }
  writeState(state);

  res.json({
    ok: true,
    ...publicEventPayload(state, userId),
    accountCode: state.accountCodes[userId]
  });
});

app.get('/api/user/:userId', (req, res) => {
  const state = readState();
  checkEventExpiry(state);
  const userId = req.params.userId;

  res.json({
    userId,
    accountCode: state.accountCodes[userId] || null,
    email: state.userEmails[userId] || null,
    paypal: state.userPayPalEmails[userId] || null,
    ...publicEventPayload(state, userId)
  });
});

app.put('/api/user/profile', (req, res) => {
  const { userId, email, paypal } = req.body || {};
  if (!userId) return res.status(400).json({ error: 'userId requerido' });

  const state = readState();
  if (!state.accountCodes[userId]) {
    state.accountCodes[userId] = generateAccountCode();
  }
  if (email) state.userEmails[userId] = email.trim();
  if (paypal) state.userPayPalEmails[userId] = paypal.trim();
  writeState(state);

  res.json({ ok: true, accountCode: state.accountCodes[userId] });
});

app.post('/api/user/link', (req, res) => {
  const { accountCode } = req.body || {};
  const state = readState();
  const userId = findUserIdByAccountCode(state, accountCode);
  if (!userId) return res.status(404).json({ error: 'Código de cuenta no válido' });
  res.json({ ok: true, userId, accountCode: state.accountCodes[userId] });
});

app.post('/api/withdraw', (req, res) => {
  const { userId, paypalEmail } = req.body || {};
  if (!userId || !paypalEmail) {
    return res.status(400).json({ error: 'userId y paypalEmail requeridos' });
  }

  const state = readState();
  checkEventExpiry(state);
  const share = getSharePerParticipant(state);

  if (!state.participants.includes(userId)) {
    return res.status(400).json({ error: 'No participaste en este evento' });
  }
  if (state.withdrawnUsers.includes(userId)) {
    return res.status(400).json({ error: 'Retiro ya solicitado' });
  }
  if (share < MIN_WITHDRAWAL) {
    return res.status(400).json({ error: 'El retiro mínimo es de $5.00' });
  }

  const email = paypalEmail.trim();
  state.userPayPalEmails[userId] = email;
  state.withdrawnUsers.push(userId);

  const request = {
    id: 'wd_' + Date.now() + '_' + userId.slice(0, 6),
    userId,
    paypalEmail: email,
    amount: formatMoney(share),
    status: 'pending',
    payoutBatchId: null,
    createdAt: Date.now(),
    eventId: state.eventId
  };
  state.withdrawalRequests.push(request);
  writeState(state);

  const mode = PayPal.isConfigured() ? 'pending' : 'demo';
  res.json({
    ok: true,
    amount: request.amount,
    paypalEmail: email,
    requestId: request.id,
    status: request.status,
    message: PayPal.isConfigured()
      ? 'Retiro registrado. El admin procesará el pago por PayPal.'
      : 'Retiro registrado (modo demo). Configura PayPal en el servidor para pagos reales.'
  });
});

// --- Admin ---

app.post('/api/admin/login', (req, res) => {
  const { pin } = req.body || {};
  const state = readState();
  if (!verifyAdminPin(pin, state)) {
    return res.status(401).json({ error: 'PIN incorrecto' });
  }
  const token = createToken();
  adminTokens.set(token, { createdAt: Date.now() });
  res.json({
    ok: true,
    token,
    paypalMode: PayPal.getModeLabel(),
    paypalConfigured: PayPal.isConfigured()
  });
});

app.post('/api/admin/change-pin', requireAdmin, (req, res) => {
  if (process.env.ADMIN_PIN) {
    return res.status(400).json({
      error: 'El PIN está definido por ADMIN_PIN en el servidor. Cámbialo en las variables de entorno.'
    });
  }
  const { currentPin, newPin } = req.body || {};
  const state = readState();

  if (currentPin !== state.adminPin) {
    return res.status(401).json({ error: 'PIN actual incorrecto' });
  }
  if (!newPin || String(newPin).length < 4) {
    return res.status(400).json({ error: 'El PIN nuevo debe tener al menos 4 caracteres' });
  }

  state.adminPin = String(newPin);
  writeState(state);
  res.json({ ok: true });
});

app.get('/api/admin/event', requireAdmin, (req, res) => {
  const state = readState();
  checkEventExpiry(state);
  const share = getSharePerParticipant(state);

  res.json({
    prize: state.prize,
    endTime: state.endTime,
    eventActive: state.eventActive,
    eventId: state.eventId,
    participantCount: state.participants.length,
    sharePerParticipant: formatMoney(share),
    paypalMode: PayPal.getModeLabel(),
    paypalConfigured: PayPal.isConfigured(),
    participants: state.participants.map((id) => ({
      id,
      email: state.userEmails[id] || null,
      paypal: state.userPayPalEmails[id] || null,
      accountCode: state.accountCodes[id] || null,
      withdrawn: state.withdrawnUsers.includes(id),
      share: formatMoney(share)
    })),
    withdrawals: (state.withdrawalRequests || []).slice().reverse()
  });
});

app.get('/api/admin/withdrawals', requireAdmin, (req, res) => {
  const state = readState();
  const pending = (state.withdrawalRequests || []).filter((w) => w.status === 'pending');
  res.json({
    paypalConfigured: PayPal.isConfigured(),
    paypalMode: PayPal.getModeLabel(),
    pending,
    all: (state.withdrawalRequests || []).slice().reverse()
  });
});

app.post('/api/admin/process-payouts', requireAdmin, async (req, res) => {
  const state = readState();
  const pending = (state.withdrawalRequests || []).filter((w) => w.status === 'pending');

  if (pending.length === 0) {
    return res.status(400).json({ error: 'No hay retiros pendientes' });
  }

  if (!PayPal.isConfigured()) {
    pending.forEach(function (w) {
      w.status = 'demo_paid';
      w.processedAt = Date.now();
    });
    writeState(state);
    return res.json({
      ok: true,
      mode: 'demo',
      processed: pending.length,
      message: 'Marcados como pagados (demo). Configura PAYPAL_CLIENT_ID y PAYPAL_CLIENT_SECRET para pagos reales.'
    });
  }

  try {
    const items = pending.map(function (w) {
      return {
        email: w.paypalEmail,
        amount: w.amount,
        userId: w.userId
      };
    });

    const result = await PayPal.sendPayoutBatch(items);

    pending.forEach(function (w) {
      w.status = 'paid';
      w.payoutBatchId = result.batchId;
      w.processedAt = Date.now();
    });
    writeState(state);

    res.json({
      ok: true,
      mode: PayPal.getModeLabel(),
      processed: pending.length,
      batchId: result.batchId,
      batchStatus: result.status
    });
  } catch (err) {
    res.status(502).json({ error: err.message || 'Error al procesar PayPal' });
  }
});

app.post('/api/admin/start-event', requireAdmin, (req, res) => {
  const prize = parseFloat(req.body?.prize);
  const duration = parseInt(req.body?.duration, 10);

  if (!prize || !duration || prize <= 0 || duration <= 0) {
    return res.status(400).json({ error: 'Premio y duración inválidos' });
  }

  const state = readState();
  const prevCount = state.participants.length;

  state.prize = prize;
  state.endTime = Date.now() + duration * 60 * 1000;
  state.eventActive = true;
  state.eventId = 'evt_' + Date.now();
  state.participants = [];
  state.withdrawnUsers = [];
  writeState(state);

  res.json({
    ok: true,
    clearedParticipants: prevCount,
    ...publicEventPayload(state, null)
  });
});

app.post('/api/admin/end-event', requireAdmin, (req, res) => {
  const state = readState();
  state.eventActive = false;
  writeState(state);
  res.json({ ok: true, participantCount: state.participants.length });
});

app.post('/api/admin/reset', requireAdmin, (req, res) => {
  const fresh = defaultState();
  if (process.env.ADMIN_PIN) {
    fresh.adminPin = process.env.ADMIN_PIN;
  }
  writeState(fresh);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  const pinSource = process.env.ADMIN_PIN ? 'variable ADMIN_PIN' : 'store.json (default admin123)';
  console.log('');
  console.log('  Premio Colectivo — servidor activo');
  console.log('  http://localhost:' + PORT);
  console.log('  PayPal: ' + (PayPal.isConfigured() ? PayPal.getModeLabel() : 'no configurado (modo demo)'));
  console.log('  PIN admin: ' + pinSource);
  console.log('');
});
