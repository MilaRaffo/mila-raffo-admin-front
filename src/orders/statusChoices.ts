export const orderStatusChoices = [
  { id: "pending", name: "Pendiente" },
  { id: "confirmed", name: "Confirmado" },
  { id: "processing", name: "En preparación" },
  { id: "shipped", name: "Enviado" },
  { id: "delivered", name: "Entregado" },
  { id: "cancelled", name: "Cancelado" },
  { id: "refunded", name: "Reembolsado" },
];

export const paymentStatusChoices = [
  { id: "pending", name: "Pendiente" },
  { id: "paid", name: "Pagado" },
  { id: "failed", name: "Fallido" },
  { id: "refunded", name: "Reembolsado" },
];

// The ids are the values stored by the backend.
export const shipmentStatusChoices = [
  { id: "En preparacion", name: "En preparación" },
  { id: "Enviado", name: "Enviado" },
  { id: "Entregado", name: "Entregado" },
];
