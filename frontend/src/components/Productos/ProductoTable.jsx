import { Table, TableHead, TableRow, TableCell, TableBody, IconButton, Chip } from '@mui/material';
import { Edit, Delete } from '@mui/icons-material';

const ProductoTable = ({ productos, onEdit, onDelete }) => {
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableCell>Código</TableCell>
          <TableCell>Descripción</TableCell>
          <TableCell>Precio</TableCell>
          <TableCell>Rubro</TableCell>
          <TableCell>Balanza</TableCell> {/* 🔥 Nueva columna */}
          <TableCell>Acciones</TableCell>
        </TableRow>
      </TableHead>

      <TableBody>
        {productos.map((p) => (
          <TableRow key={p.id}>
            <TableCell>{p.codigo_producto}</TableCell>
            <TableCell>{p.descripcion}</TableCell>

            {/* Si es balanza → no mostrar precio */}
            <TableCell>
              {p.esBalanza ? "—" : `$${p.precio}`}
            </TableCell>

            <TableCell>{p.rubro?.descripcion}</TableCell>

            {/* Chip visual */}
            <TableCell>
              {p.esBalanza ? (
                <Chip label="Sí" color="success" size="small" />
              ) : (
                <Chip label="No" size="small" />
              )}
            </TableCell>

            <TableCell>
              <IconButton onClick={() => onEdit(p)}><Edit /></IconButton>
              <IconButton onClick={() => onDelete(p.id)}><Delete /></IconButton>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export default ProductoTable;
