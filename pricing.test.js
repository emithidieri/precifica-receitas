const test = require("node:test");
const assert = require("node:assert/strict");
const calculator = require("./pricing.js");

test("calcula o custo proporcional e converte kg para g", () => {
  const result = calculator.calculateIngredient({
    name: "Ingrediente",
    packagePrice: "18",
    packageAmount: "0.5",
    packageUnit: "kg",
    usedAmount: "300",
    usedUnit: "g"
  });

  assert.equal(result.status, "valid");
  assert.ok(Math.abs(result.cost - 10.8) < 1e-10);
});

test("converte m³ para mL", () => {
  const result = calculator.calculateIngredient({
    name: "Água",
    packagePrice: "6.4",
    packageAmount: "1",
    packageUnit: "m3",
    usedAmount: "500",
    usedUnit: "ml"
  });

  assert.equal(result.status, "valid");
  assert.ok(Math.abs(result.cost - 0.0032) < 1e-10);
});

test("não calcula quando as famílias de unidade são incompatíveis", () => {
  const result = calculator.calculateIngredient({
    name: "Ingrediente",
    packagePrice: "10",
    packageAmount: "1",
    packageUnit: "kg",
    usedAmount: "100",
    usedUnit: "ml"
  });

  assert.equal(result.status, "incompatible");
});

test("inclui mão de obra e custos diretos e separa margem de markup", () => {
  const result = calculator.calculateRecipe({
    ingredients: [{
      id: "flour",
      name: "Ingrediente",
      packagePrice: "10",
      packageAmount: "1000",
      packageUnit: "g",
      usedAmount: "200",
      usedUnit: "g",
      sourceType: "actual"
    }],
    laborMinutes: "30",
    hourlyRate: "20",
    packagingCost: "1",
    deliveryCost: "0",
    otherCosts: "0",
    unitMode: "recipe",
    currentPrice: "20",
    marginScenarios: "20, 40"
  });

  assert.equal(result.recipeCost, 13);
  assert.equal(result.unitCost, 13);
  assert.equal(result.currentBalance, 7);
  assert.equal(result.scenarios[0].price, 16.25);
  assert.equal(result.scenarios[0].markup, 25);
  assert.equal(result.scenarios[1].price, 21.666666666666668);
});

test("divide pelo rendimento escolhido, sem arredondar etapas intermediárias", () => {
  const result = calculator.calculateRecipe({
    ingredients: [{
      id: "item",
      name: "Ingrediente",
      packagePrice: "12",
      packageAmount: "1",
      packageUnit: "kg",
      usedAmount: "500",
      usedUnit: "g",
      sourceType: "actual"
    }],
    laborMinutes: "0",
    hourlyRate: "0",
    packagingCost: "0",
    deliveryCost: "0",
    otherCosts: "0",
    unitMode: "yield",
    yieldCount: "4",
    marginScenarios: "20"
  });

  assert.equal(result.recipeCost, 6);
  assert.equal(result.unitCost, 1.5);
  assert.equal(result.scenarios[0].price, 1.875);
});

test("não produz preço quando há dados obrigatórios incompletos", () => {
  const result = calculator.calculateRecipe({
    ingredients: [{
      id: "item",
      name: "Ingrediente",
      packagePrice: "12",
      packageAmount: "",
      packageUnit: "kg",
      usedAmount: "500",
      usedUnit: "g",
      sourceType: "estimate"
    }],
    laborMinutes: "30",
    hourlyRate: "20",
    packagingCost: "0",
    deliveryCost: "0",
    otherCosts: "0",
    unitMode: "recipe",
    marginScenarios: "20"
  });

  assert.equal(result.unitCost, null);
  assert.ok(result.blockers.some((message) => message.includes("ingrediente")));
});
