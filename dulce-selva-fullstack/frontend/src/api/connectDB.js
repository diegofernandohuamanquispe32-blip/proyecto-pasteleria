import axios from 'axios';

const connectDB = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

export default connectDB;