
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

// Run every day at 9:00 AM Indian Standard Time
export const config = {
  schedule: "30 3 * * *"
};

// Initialize Firebase Admin
function getFirebaseAdmin() {
  const serviceAccountJSON =
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  if (!serviceAccountJSON) {
    throw new Error(
      "Firebase service account is not configured."
    );
  }

  const serviceAccount = JSON.parse(serviceAccountJSON);

  const app =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          credential: cert(serviceAccount)
        });

  return {
    db: getFirestore(app),
    messaging: getMessaging(app)
  };
}

// Get today's date in India
function getIndiaDate() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const values = {};

  parts.forEach((part) => {
    values[part.type] = part.value;
  });

  return `${values.year}-${values.month}-${values.day}`;
}

// Calculate remaining days
function getDaysRemaining(expiryDate, today) {
  if (
    typeof expiryDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)
  ) {
    return null;
  }

  const expiry = new Date(`${expiryDate}T00:00:00Z`);
  const current = new Date(`${today}T00:00:00Z`);

  if (
    Number.isNaN(expiry.getTime()) ||
    Number.isNaN(current.getTime())
  ) {
    return null;
  }

  return Math.round(
    (expiry.getTime() - current.getTime()) /
      (1000 * 60 * 60 * 24)
  );
}

// Scheduled notification function
export default async () => {
  try {
    const { db, messaging } = getFirebaseAdmin();

    const today = getIndiaDate();

    const usersSnapshot = await db
      .collection("users")
      .get();

    let sentCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    for (const userDoc of usersSnapshot.docs) {
      const uid = userDoc.id;

      try {
        // Get user's notification token
        const tokenDoc = await db
          .collection("users")
          .doc(uid)
          .collection("fcmTokens")
          .doc("web")
          .get();

        if (!tokenDoc.exists) {
          skippedCount++;
          continue;
        }

        const token = tokenDoc.data()?.token;

        if (!token) {
          skippedCount++;
          continue;
        }

        // Get user's groceries
        const groceriesSnapshot = await db
          .collection("users")
          .doc(uid)
          .collection("groceries")
          .get();

        for (const groceryDoc of groceriesSnapshot.docs) {
          const grocery = groceryDoc.data();

          // Ignore used groceries and groceries
          // that do not have expiry tracking enabled
          if (
            grocery.used === true ||
            grocery.trackExpiry !== true ||
            !grocery.expiryDate
          ) {
            continue;
          }

          const daysRemaining = getDaysRemaining(
            grocery.expiryDate,
            today
          );

          // Notify only within the final 3 days
          if (
            daysRemaining === null ||
            daysRemaining < 0 ||
            daysRemaining > 3
          ) {
            continue;
          }

          // Avoid duplicate notification on the same day
          if (grocery.lastNotifiedDate === today) {
            continue;
          }

          let expiryMessage;

          if (daysRemaining === 0) {
            expiryMessage = "expires today!";
          } else if (daysRemaining === 1) {
            expiryMessage = "will expire tomorrow!";
          } else {
            expiryMessage = `will expire in ${daysRemaining} days!`;
          }

          try {
            // Send push notification
            await messaging.send({
              token,

              notification: {
                title: "FreshTrack Expiry Reminder 🌱",
                body: `${grocery.name} ${expiryMessage} It is still unused. Use it soon!`
              },

              webpush: {
                notification: {
                  icon: "/freshtrack-icon-192.png",
                  tag: `freshtrack-${groceryDoc.id}`
                }
              }
            });

            // Record that today's notification was sent
            await groceryDoc.ref.update({
              lastNotifiedDate: today
            });

            sentCount++;

          } catch (error) {
            errorCount++;

            console.error(
              `Notification failed for ${grocery.name}:`,
              error
            );

            // Remove invalid notification token
            if (
              error.code ===
                "messaging/registration-token-not-registered" ||
              error.code ===
                "messaging/invalid-registration-token"
            ) {
              await tokenDoc.ref.delete();
              break;
            }
          }
        }

      } catch (error) {
        errorCount++;

        console.error(
          `Error processing user ${uid}:`,
          error
        );
      }
    }

    console.log("FreshTrack notification job completed:", {
      date: today,
      sentCount,
      skippedCount,
      errorCount
    });

    return new Response(
      JSON.stringify({
        success: true,
        sentCount,
        skippedCount,
        errorCount
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json"
        }
      }
    );

  } catch (error) {
    console.error(
      "Scheduled notification error:",
      error
    );

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json"
        }
      }
    );
  }
};
