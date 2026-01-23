import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAHmlwjJLzkJXaMIlYpQ3n8l1Kw-iwlp70",
  authDomain: "mapzy-b6350.firebaseapp.com",
  projectId: "mapzy-b6350",
  appId: "1:12116305307:web:1f6543ed6d17076cf36d3e",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const provider = new GoogleAuthProvider();
