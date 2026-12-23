const admin = require('firebase-admin');

let database;

function getDatabase() {
  if (database) return database;
  if (!admin.apps.length) {
    const encoded = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
    if (!encoded) throw new Error('FIREBASE_SERVICE_ACCOUNT_BASE64 is not configured');
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'));
    } catch {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_BASE64 must contain base64 encoded service account JSON');
    }
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  }
  database = admin.firestore();
  return database;
}

module.exports = getDatabase;
