
importScripts(
  "https://www.gstatic.com/firebasejs/13.2.0/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/13.2.0/firebase-messaging-compat.js"
);

firebase.initializeApp({
  apiKey: "AIzaSyDwojl43HswS2WtvqQ5P6H1PjCQ8Kr3OtE",
  authDomain: "freshtrack-d5159.firebaseapp.com",
  projectId: "freshtrack-d5159",
  storageBucket: "freshtrack-d5159.firebasestorage.app",
  messagingSenderId: "362445858572",
  appId: "1:362445858572:web:b06622225a2d4bd9008b29"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title =
    payload.notification?.title || "FreshTrack Reminder";

  self.registration.showNotification(title, {
    body:
      payload.notification?.body || "Check your groceries!",
    icon: "/freshtrack-icon-192.png"
  });
});
