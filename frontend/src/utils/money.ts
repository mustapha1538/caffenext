// Prices are shown the way Moroccan shoppers read them: "119,00 DH".
const dirhams = new Intl.NumberFormat("fr-MA", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const formatMad = (centimes: number) =>
  `${dirhams.format(centimes / 100)} DH`;

// Round amounts without decimals for headlines: 50000 -> "500 DH", 4990 -> "49,90 DH".
export const formatMadShort = (centimes: number) =>
  centimes % 100 === 0
    ? `${new Intl.NumberFormat("fr-MA").format(centimes / 100)} DH`
    : formatMad(centimes);
