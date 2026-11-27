
import { getToken, onMessage } from "firebase/messaging";
import { messagingPromise } from "./firebase";

const VAPID_KEY =
  "BOtE0NYMGPXopUbfry9yZ73WDOrJJ7ba2JOzred9VmuV-PnK49mC0KSOGxEg4nQtJS2UsZXIPfEXO70XPY44My8";

export async function enableNotifications() {
  try {
    // Check browser support
    if (
      typeof window === "undefined" ||
      !("Notification" in window) ||
      !("serviceWorker" in navigator)
    ) {
      alert("Notifications are not supported by this browser.");
      return null;
    }

    // Check existing notification permission
    let permission = Notification.permission;

    // Ask only if permission has not been decided before
    if (permission === "default") {
      permission = await Notification.requestPermission();
    }

    if (permission !== "granted") {
      if (permission === "denied") {
        alert(
          "Notifications are blocked. Please allow them in your browser site settings."
        );
      } else {
        alert("Notification permission was not granted.");
      }

      return null;
    }

    // Get Firebase messaging
    const messaging = await messagingPromise;

    if (!messaging) {
      alert("Firebase notifications are not supported by this browser.");
      return null;
    }

    // Register the Firebase service worker
    const registration = await navigator.serviceWorker.register(
      "/firebase-messaging-sw.js",
      { updateViaCache: "none" }
    );

    // Wait until the service worker is ready
    await navigator.serviceWorker.ready;

    if (!registration.active) {
      throw new Error("Service worker is not active.");
    }

    // Get Firebase notification token
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    if (token) {
      console.log("FreshTrack notification token:", token);
      alert("FreshTrack notifications are ready! 🌱");
      return token;
    }

    alert("Could not generate notification token.");
    return null;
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
