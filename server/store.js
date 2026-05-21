const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

const DEFAULT_STATE = {
  prize: 0,
  endTime: null,
  eventActive: false,
  eventId: null,
  participants: [],
  userEmails: {},
  userPayPalEmails: {},
  accountCodes: {},
  withdrawnUsers: [],
  withdrawalRequests: [],
  adminPin: 'admin123'
};

function getAdminPinFromEnv() {
  return process.env.ADMIN_PIN || DEFAULT_STATE.adminPin;
}

function defaultState() {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultState(), null, 2), 'utf8');
  }
}

function readState() {
  ensureDataFile();
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  const state = { ...defaultState(), ...JSON.parse(raw) };
  if (!state.withdrawalRequests) state.withdrawalRequests = [];
  return state;
}

function writeState(state) {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf8');
}

function getSharePerParticipant(state) {
  const count = state.participants.length;
  if (count === 0 || state.prize <= 0) return 0;
  return state.prize / count;
}

function checkEventExpiry(state) {
  if (!state.eventActive || !state.endTime) return false;
  if (Date.now() >= state.endTime) {
    state.eventActive = false;
    writeState(state);
    return true;
  }
  return false;
}

function generateAccountCode() {
  return 'PC-' + Math.random().toString(36).substring(2, 10).toUpperCase();
}

function findUserIdByAccountCode(state, code) {
  const normalized = (code || '').trim().toUpperCase();
  for (const [userId, accountCode] of Object.entries(state.accountCodes)) {
    if (accountCode.toUpperCase() === normalized) return userId;
  }
  return null;
}

module.exports = {
  readState,
  writeState,
  defaultState,
  getAdminPinFromEnv,
  getSharePerParticipant,
  checkEventExpiry,
  generateAccountCode,
  findUserIdByAccountCode,
  MIN_WITHDRAWAL: 5
};
