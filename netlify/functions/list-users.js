
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function getAdminAuth() {
  const serviceAccountJSON = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  if (!serviceAccountJSON) {
    throw new Error("Firebase service account is not configured.");
  }

  const serviceAccount = JSON.parse(serviceAccountJSON);

  const app =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          credential: cert(serviceAccount),
        });

  return getAuth(app);
}

export default async (request) => {
  if (request.method !== "GET") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      {
        status: 405,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  const adminUIDs = (process.env.ADMIN_UIDS || "")
    .split(",")
    .map((uid) => uid.trim())
    .filter(Boolean);

  const authorization = request.headers.get("Authorization");

  if (adminUIDs.length === 0 || !authorization?.startsWith("Bearer ")) {
    return new Response(
      JSON.stringify({ error: "Unauthorized access" }),
      { status: 401 }
    );
  }

  try {
    const idToken = authorization.slice(7);
    const adminAuth = getAdminAuth();

    const decodedToken = await adminAuth.verifyIdToken(idToken);

    if (!adminUIDs.includes(decodedToken.uid)) {
      return new Response(
        JSON.stringify({ error: "Admin access denied" }),
        { status: 403 }
      );
    }

    const users = [];
    let pageToken;

    do {
      const result = await adminAuth.listUsers(1000, pageToken);

      result.users.forEach((user) => {
        users.push({
          uid: user.uid,
          name: user.displayName || "Not provided",
          email: user.email || "No email",
          createdAt: user.metadata.creationTime,
          disabled: user.disabled,
        });
      });

      pageToken = result.pageToken;
    } while (pageToken);

    return new Response(JSON.stringify({ users }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Admin users error:", error);

    return new Response(
      JSON.stringify({ error: "Unable to retrieve users." }),
      { status: 500 }
    );
  }
};
