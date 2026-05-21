/**
 * PayPal Payouts API (sandbox o live).
 * Variables: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_MODE=sandbox|live
 */

const PAYPAL_SANDBOX = 'https://api-m.sandbox.paypal.com';
const PAYPAL_LIVE = 'https://api-m.paypal.com';

function getApiBase() {
  return process.env.PAYPAL_MODE === 'live' ? PAYPAL_LIVE : PAYPAL_SANDBOX;
}

function isConfigured() {
  return Boolean(
    process.env.PAYPAL_CLIENT_ID &&
    process.env.PAYPAL_CLIENT_SECRET
  );
}

function getModeLabel() {
  if (!isConfigured()) return 'demo';
  return process.env.PAYPAL_MODE === 'live' ? 'live' : 'sandbox';
}

async function getAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;
  const auth = Buffer.from(clientId + ':' + secret).toString('base64');

  const res = await fetch(getApiBase() + '/v1/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + auth,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error_description || data.message || 'Error OAuth PayPal');
  }
  return data.access_token;
}

/**
 * @param {{ email: string, amount: number, userId: string }[]} items
 */
async function sendPayoutBatch(items) {
  if (!items.length) {
    throw new Error('No hay pagos para procesar');
  }

  const token = await getAccessToken();
  const batchId = 'premio_' + Date.now();

  const body = {
    sender_batch_header: {
      sender_batch_id: batchId,
      email_subject: 'Has recibido tu premio',
      email_message: 'Gracias por participar en Premio Colectivo.'
    },
    items: items.map(function (item, i) {
      const value = Number(item.amount).toFixed(2);
      return {
        recipient_type: 'EMAIL',
        amount: { value, currency: 'USD' },
        receiver: item.email,
        note: 'Premio Colectivo',
        sender_item_id: item.userId || 'item_' + i
      };
    })
  };

  const res = await fetch(getApiBase() + '/v1/payments/payouts', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  const data = await res.json();
  if (!res.ok) {
    const detail = data.details?.[0]?.issue || data.message || JSON.stringify(data);
    throw new Error('PayPal: ' + detail);
  }

  return {
    batchId: data.batch_header?.payout_batch_id || batchId,
    status: data.batch_header?.batch_status || 'PENDING'
  };
}

module.exports = {
  isConfigured,
  getModeLabel,
  sendPayoutBatch
};
