const firebaseConfig = {
    apiKey: "AIzaSyBEY8ASQpOHxl_yDV0D6S2-h9yHFPjLtho",
    authDomain: "player-goals-tracker.firebaseapp.com",
    projectId: "player-goals-tracker",
    storageBucket: "player-goals-tracker.firebasestorage.app",
    messagingSenderId: "132423536178",
    appId: "1:132423536178:web:b5f67085cce046baadb62b"
};

// Initialize Firebase
const app = firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Expose to window for store access
window.App.db = db;
