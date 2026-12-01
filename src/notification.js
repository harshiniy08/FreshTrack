
import { getToken, onMessage } from "firebase/messaging";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { messagingPromise, db } from "./firebase";

const VAPID_KEY =
  "BOtE0NYMGPXopUbfry9yZ73WDOrJJ7ba2JOzred9VmuV-PnK49mC0KSOGxEg4nQtJS2UsZXIPfEXO70XPY44My8";

export async function enableNotifications(userId) {
  try {
    if (
      typeof window === "undefined" ||
      !("Notification" in window) ||
      !("serviceWorker" in navigator)
    ) {
      alert("Notifications are not supported by this browser.");
      return null;
    }

    if (!userId) {
      alert("Please log in before enabling notifications.");
      return null;
    }

    let permission = Notification.permission;

    if (permission === "default") {
      permission = await Notification.requestPermission();
    }

    if (permission !== "granted") {
      alert("Please allow notifications in browser settings.");
      return null;
    }

    const messaging = await messagingPromise;

    if (!messaging) {
      alert("Firebase messaging is not supported.");
      return null;
    }

    const registration =
      await navigator.serviceWorker.register(
        "/firebase-messaging-sw.js",
        { updateViaCache: "none" }
      );

    await navigator.serviceWorker.ready;

    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    if (!token) {
      alert("Could not generate notification token.");
      return null;
    }

    // Save this browser's FCM token for the logged-in user.
    await setDoc(
      doc(db, "users", userId, "fcmTokens", "web"),
      {
        token,
        updatedAt: serverTimestamp(),
      }
    );

    console.log("FreshTrack FCM token saved successfully.");

    alert("FreshTrack notifications are ready! 🌱");

    return token;
  } catch (error) {
    console.error("Notification setup error:", error);
    alert("Could not enable notifications. Please try again.");
    return null;
  }
}

export function listenForNotifications(callback) {
  messagingPromise
    .then((messaging) => {
      if (messaging) {
        onMessage(messaging, callback);
      }
    })
    .catch((error) => {
      console.error("Notification listener error:", error);
    });
}
