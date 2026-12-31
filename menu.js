// Four-week office menu. Also editable from the Admin tab.
(function (root) {
  const beef = "(1kg Beef = 9 persons, Boneless)";
  const fish = "Plain Rice; Rui Fish & Egg Bhuna (70%/30%); Seasonal Vegetable / Mix Veg; Muri Ghonto with Fish Head; Seasonal Salad";
  const weekend = "Plain Rice; Chicken Curry; Vegetable; Plain Dal; Seasonal Salad";
  const dessert = "Dessert / MOJO / Payesh / Firni / Jorda";
  const friedRice = "Fried Rice; Fried Chicken; Chinese Veg; Cold Drinks";
  const curry = `Plain Rice; Beef Curry / Chicken Curry; Vegetable; Daal; Seasonal Salad; ${beef}`;
  // Each week: Mon, Tue, Wed, Thu, Fri, Sat & Sun
  const menu = [
    [`Polao; Beef Rezala / Chicken Roast; Seasonal Salad; Cold Drinks / Borphi / Shemai / Firni; ${beef}`,
     "Plain Rice; Chicken Jhal Fry + Vegetables; Dal; Salad",
     `Plain Rice; Beef Curry (60%), Chicken Jhal Fry (40%); Vegetable; Plain Dal; Seasonal Salad; ${beef}`,
     fish,
     `Beef Tehari (60%) / Polao; Roast with boiled egg (40%); Seasonal Salad; ${dessert}; ${beef}`,
     weekend],
    [curry, friedRice,
     "Plain Rice; Chicken Curry; Vegetable; Plain Dal; Seasonal Salad",
     fish,
     `Mutton Kacchi (100 gm Meat); Seasonal Salad; ${dessert}`,
     weekend],
    ["Bhuna Khichuri; Beef Rezala 3 pieces (70%), Chicken Curry (30%); Chatni; Seasonal Salad; Cold Drinks / Borphi / Shemai",
     "Plain Rice; Chicken Jhal Fry + Vegetables; Dal & Salad",
     `Plain Rice; Beef Curry (60%), Chicken Jhal Fry (40%); Vegetable; Plain Dal; Seasonal Salad; ${beef}`,
     fish,
     `Fried Rice; Fried Chicken; Chinese Vegetable; ${dessert}`,
     weekend],
    [curry, friedRice,
     "Plain Rice; Chicken Jhal Fry; Vegetable; Plain Dal; Seasonal Salad",
     fish,
     `Polao; Roast; Boiled Egg; Seasonal Salad; ${dessert}`,
     weekend]
  ];
  if (typeof module !== "undefined") module.exports = menu; else root.MENU = menu;
})(this);
