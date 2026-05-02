const admin = require("firebase-admin");

try {
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

  // Fix: Hosting platforms store \n as literal strings — replace with real newlines
  if (serviceAccount.private_key) {
    serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  console.log("✅ Firebase Admin initialized for project:", serviceAccount.project_id);
} catch (err) {
  console.error("❌ Firebase Admin init failed:", err.message);
  // Initialize without credentials so the server doesn't crash,
  // but auth routes will fail with a clear error
  admin.initializeApp();
}

module.exports = admin;
