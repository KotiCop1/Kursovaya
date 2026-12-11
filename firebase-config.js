// firebase-config.js
// Подключение Firebase SDK и экспорт сервисов для использования в других файлах

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// Конфигурация Firebase проекта
const firebaseConfig = {
  apiKey: "AIzaSyCOlGr7qSZXm-irJMRkh6F1oo9ylUakgzM",
  authDomain: "kursovaya-c7868.firebaseapp.com",
  projectId: "kursovaya-c7868",
  storageBucket: "kursovaya-c7868.firebasestorage.app",
  messagingSenderId: "740011612985",
  appId: "1:740011612985:web:5a219586299f9fff5f66e8",
  measurementId: "G-Y0BM5BEHQQ"
};

// Инициализация Firebase
const app = initializeApp(firebaseConfig);

// Экспорт сервисов для использования в других модулях
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export { app };