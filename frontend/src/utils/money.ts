export const formatMad = (centimes: number) =>
  new Intl.NumberFormat("en-MA", { style: "currency", currency: "MAD" }).format(
    centimes / 100,
  );
