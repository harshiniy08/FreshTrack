
const nonPerishableItems = [
  "masala",
  "spice",
  "turmeric",
  "chilli powder",
  "chili powder",
  "pepper",
  "cumin",
  "coriander powder",
  "salt",
  "sugar",
  "rice",
  "wheat",
  "flour",
  "dal",
  "lentils",
  "pulses",
  "dry beans",
  "cooking oil",
  "oil",
];

const shelfLife = {
  spinach: 3,
  tomato: 5,
  potato: 21,
  onion: 21,
  carrot: 14,
  cucumber: 7,
  cabbage: 10,
  banana: 5,
  apple: 14,
  orange: 10,
  mango: 5,
  grapes: 7,
  milk: 7,
  curd: 5,
  yogurt: 5,
  paneer: 4,
  cheese: 14,
  butter: 30,
  chicken: 2,
  fish: 2,
  meat: 2,
  bread: 5,
  eggs: 21,
};

export function getExpiryInfo(name, purchaseDate) {
  const itemName = name.toLowerCase().trim();

  const isNonPerishable = nonPerishableItems.some((item) =>
    itemName.includes(item)
  );

  if (isNonPerishable) {
    return {
      trackExpiry: false,
      expiryDate: null,
      days: null,
    };
  }

  const matchedItem = Object.keys(shelfLife).find((item) =>
    itemName.includes(item)
  );

  // Use a cautious 7-day estimate for unrecognized groceries.
  const days = matchedItem ? shelfLife[matchedItem] : 7;

  const expiry = new Date(`${purchaseDate}T12:00:00`);
  expiry.setDate(expiry.getDate() + days);

  return {
    trackExpiry: true,
    expiryDate: `${expiry.getFullYear()}-${String(
      expiry.getMonth() + 1
    ).padStart(2, "0")}-${String(expiry.getDate()).padStart(2, "0")}`,
    days,
  };
}

export function getTodayDate() {
  const today = new Date();

  return `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}
