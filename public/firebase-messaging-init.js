// public/firebase-messaging-init.js

importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js');

const firebaseConfig = {
    apiKey: "AIzaSyDiQXTO48jCMTg16EbbGyFC7SvR7jRArOk",
    authDomain: "petlife-njkd8.firebaseapp.com",
    projectId: "petlife-njkd8",
    storageBucket: "petlife-njkd8.appspot.com",
    messagingSenderId: "376073478091",
    appId: "1:376073478091:web:1091b96a54023e39af604e",
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[Service Worker] Received background message ', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/icon-192x192.png'
  };
  self.registration.showNotification(notificationTitle, notificationOptions);
});
