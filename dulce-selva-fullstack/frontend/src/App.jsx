import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import Catalogo from './pages/Catalogo';
import Carrito from './pages/Carrito';
import Login from './pages/login';
import Admin from './pages/admin';
import PagoResultado from './pages/PagoResultado';
import './App.css';

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Catalogo />} />
          <Route path="/carrito" element={<Carrito />} />
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/pago-resultado" element={<PagoResultado />} />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}
