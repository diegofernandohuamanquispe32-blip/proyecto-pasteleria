import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";
import { auth, googleProvider } from "../firebase";

export const loginConGoogle = () => signInWithPopup(auth, googleProvider);

export const loginConCorreo = (email, password) =>
  signInWithEmailAndPassword(auth, email.trim(), password);

export const registrarCliente = (email, password) =>
  createUserWithEmailAndPassword(auth, email.trim(), password);

export const recuperarContrasena = (email) =>
  sendPasswordResetEmail(auth, email.trim());

export const cerrarSesion = () => signOut(auth);