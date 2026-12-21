import axios from 'axios';

import { loginConGoogle } from '../services/authService';
const connectDB = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

export default connectDB;
