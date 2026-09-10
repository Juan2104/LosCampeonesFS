// Genera e imprime un ticket de venta en una impresora térmica de 80mm
// (ej. HPRT TP80C instalada como impresora de Windows) usando el diálogo
// de impresión del navegador sobre un iframe oculto.

const metodoPagoLabel = {
  efectivo: "Efectivo",
  mercadolibre: "Transferencia / MercadoLibre",
  mixto: "Mixto",
};

const formatoMoneda = (valor) =>
  `$${Number(valor || 0).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatoFecha = (fecha) => {
  const d = fecha ? new Date(fecha) : new Date();
  if (isNaN(d.getTime())) return String(fecha);
  return d.toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" });
};

const generarHtmlTicket = ({ id, fecha, items, pagos, total }) => {
  const filas = items
    .map(
      (item) => `
        <tr>
          <td class="cant">${item.cantidad}</td>
          <td class="desc">${item.descripcion}</td>
          <td class="num">${formatoMoneda(item.preciounitario)}</td>
          <td class="num">${formatoMoneda(item.preciototal)}</td>
        </tr>`
    )
    .join("");

  const filasPagos = (pagos || [])
    .map(
      (p) => `
        <div class="linea">
          <span>${metodoPagoLabel[p.metodo] || p.metodo}</span>
          <span>${formatoMoneda(p.monto)}</span>
        </div>`
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>Ticket ${id || ""}</title>
<style>
  @page { size: 80mm auto; margin: 0; }
  * { box-sizing: border-box; }
  body {
    width: 76mm;
    margin: 0 auto;
    padding: 4mm 2mm;
    font-family: "Courier New", monospace;
    font-size: 12px;
    color: #000;
  }
  .centro { text-align: center; }
  h1 { font-size: 16px; margin: 0 0 2px; }
  .sub { font-size: 11px; margin: 0 0 6px; }
  hr { border: none; border-top: 1px dashed #000; margin: 6px 0; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 11px; border-bottom: 1px dashed #000; padding-bottom: 2px; }
  td { font-size: 11px; padding: 2px 0; vertical-align: top; }
  .cant { width: 10%; }
  .desc { width: 50%; }
  .num { width: 20%; text-align: right; }
  .linea { display: flex; justify-content: space-between; font-size: 12px; }
  .total { font-size: 14px; font-weight: bold; margin-top: 4px; }
  .footer { margin-top: 10px; font-size: 10px; text-align: center; }
</style>
</head>
<body>
  <div class="centro">
    <h1>LOS CAMPEONES</h1>
    <div class="sub">Comprobante no válido como factura</div>
  </div>
  <hr />
  <div class="linea"><span>Fecha:</span><span>${formatoFecha(fecha)}</span></div>
  ${id ? `<div class="linea"><span>Venta N°:</span><span>${id}</span></div>` : ""}
  <hr />
  <table>
    <thead>
      <tr>
        <th class="cant">Cant</th>
        <th class="desc">Descripción</th>
        <th class="num">P.Unit</th>
        <th class="num">Subt.</th>
      </tr>
    </thead>
    <tbody>
      ${filas}
    </tbody>
  </table>
  <hr />
  <div class="linea total"><span>TOTAL</span><span>${formatoMoneda(total)}</span></div>
  <hr />
  ${filasPagos}
  <div class="footer">¡Gracias por su compra!</div>
</body>
</html>`;
};

export const imprimirTicket = (venta) => {
  const html = generarHtmlTicket(venta);

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  let limpiado = false;
  const limpiar = () => {
    if (limpiado) return;
    limpiado = true;
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 500);
  };

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();

  iframe.contentWindow.onafterprint = limpiar;
  iframe.onload = () => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(limpiar, 5000); // por si el navegador no dispara onafterprint
  };
};
