import { Table, TableHead, TableRow, TableCell, TableBody, IconButton } from '@mui/material';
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
          <TableCell>Acciones</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {productos.map(p => (
          <TableRow key={p.id}>
            <TableCell>{p.codigo_producto}</TableCell>
            <TableCell>{p.descripcion}</TableCell>
            <TableCell>${p.precio}</TableCell>
            <TableCell>{p.rubro?.descripcion}</TableCell>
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
