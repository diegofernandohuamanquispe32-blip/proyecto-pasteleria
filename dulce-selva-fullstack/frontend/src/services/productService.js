import connectDB from '../api/connectDB';

export const getProductos = async () => {
  const { data } = await connectDB.get('/productos');
  return data;
};

export const createProducto = async (producto) => {
  const { data } = await connectDB.post('/productos', producto);
  return data;
};