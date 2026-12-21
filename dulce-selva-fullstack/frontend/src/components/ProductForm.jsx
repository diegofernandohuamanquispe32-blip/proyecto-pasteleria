import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { createProducto } from '../services/productService';

export default function ProductForm({ onProductoCreado }) {
  const { register, handleSubmit, reset, setValue, watch } = useForm({
    defaultValues: {
      categoria: 'Tortas Finas',
      destacado: false,
      imagen: '',
    },
  });

  const [modoImagen, setModoImagen] = useState('archivo');
  const [nombreArchivo, setNombreArchivo] = useState('');
  const imagenActual = watch('imagen');

  const manejarArchivo = (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    setNombreArchivo(archivo.name);
    const lector = new FileReader();
    lector.onloadend = () => {
      setValue('imagen', lector.result, { shouldValidate: true });
    };
    lector.readAsDataURL(archivo);
  };

  const cambiarModo = (nuevoModo) => {
    setModoImagen(nuevoModo);
    setNombreArchivo('');
    setValue('imagen', '');
  };

  const onSubmit = async (data) => {
    if (!data.imagen) {
      alert('Selecciona una imagen o pega una dirección URL');
      return;
    }

    try {
      await createProducto({
        ...data,
        precio: parseFloat(data.precio),
        stock: parseInt(data.stock, 10),
        destacado: Boolean(data.destacado),
      });
      reset();
      setNombreArchivo('');
      if (typeof onProductoCreado === 'function') {
        onProductoCreado();
      }
      alert('Producto registrado en Dulce Selva');
    } catch (error) {
      console.error(error);
      alert('Error al guardar el producto');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="admin-form">
      <div className="admin-form__header">
        <h3>Registrar Nuevo Producto</h3>
        <label className="admin-form__check">
          <input type="checkbox" {...register('destacado')} />
          <span>Destacar en vitrina</span>
        </label>
      </div>

      <div className="admin-form__grid">
        <div className="admin-form__field">
          <label>Nombre del producto</label>
          <input
            placeholder="Ej. Torta de Mango Amazónico"
            {...register('nombre', { required: true })}
          />
        </div>

        <div className="admin-form__field">
          <label>Categoría</label>
          <select {...register('categoria', { required: true })}>
            <option value="Tortas Finas">Tortas Finas</option>
            <option value="Paiss & Tartas">Paiss &amp; Tartas</option>
            <option value="Cupcakes & Bocaditos">Cupcakes &amp; Bocaditos</option>
            <option value="Postres Fríos">Postres Fríos</option>
          </select>
        </div>

        <div className="admin-form__field">
          <label>Precio (S/)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="75.00"
            {...register('precio', { required: true })}
          />
        </div>

        <div className="admin-form__field">
          <label>Stock inicial</label>
          <input
            type="number"
            min="0"
            placeholder="5"
            {...register('stock', { required: true })}
          />
        </div>

        <div className="admin-form__field admin-form__field--wide">
          <div className="admin-form__img-top">
            <label>Imagen del producto</label>
            <div className="admin-form__mode-switch">
              <button
                type="button"
                className={modoImagen === 'archivo' ? 'activo' : ''}
                onClick={() => cambiarModo('archivo')}
              >
                Subir archivo
              </button>
              <button
                type="button"
                className={modoImagen === 'url' ? 'activo' : ''}
                onClick={() => cambiarModo('url')}
              >
                Pegar URL
              </button>
            </div>
          </div>

          {modoImagen === 'archivo' ? (
            <label className="admin-form__file-box">
              <input
                type="file"
                accept="image/*"
                onChange={manejarArchivo}
                hidden
              />
              <span>
                {nombreArchivo
                  ? `Archivo cargado: ${nombreArchivo}`
                  : 'Haz clic para elegir una foto (JPG, PNG, WEBP)'}
              </span>
            </label>
          ) : (
            <input
              type="text"
              placeholder="https://ejemplo.com/torta.jpg o /imagen/tortas-finas/torta.jpg"
              {...register('imagen', { required: true })}
            />
          )}

          {imagenActual && (
            <div className="admin-form__preview">
              <img src={imagenActual} alt="Vista previa" />
              <span>Vista previa</span>
            </div>
          )}
        </div>

        <div className="admin-form__field admin-form__field--full">
          <label>Descripción</label>
          <textarea
            placeholder="Ingredientes, relleno y presentación..."
            {...register('descripcion')}
          />
        </div>
      </div>

      <div className="admin-form__actions">
        <button type="submit" className="btn-admin btn-admin--primary">
          Guardar Producto
        </button>
      </div>
    </form>
  );
}