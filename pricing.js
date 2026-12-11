(function attachPricingCalculator(root, factory) {
  const calculator = factory();

  if (typeof module !== "undefined" && module.exports) {
    module.exports = calculator;
  }

  if (root) {
    root.PricingCalculator = calculator;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function createPricingCalculator() {
  "use strict";

  const UNITS = {
    g: { group: "mass", factor: 1 },
    kg: { group: "mass", factor: 1000 },
    ml: { group: "volume", factor: 1 },
    l: { group: "volume", factor: 1000 },
    m3: { group: "volume", factor: 1000000 },
    un: { group: "count", factor: 1 }
  };

  function parseNumber(value) {
    if (typeof value === "number") {
      return Number.isFinite(value) ? value : null;
    }

    const text = String(value == null ? "" : value).trim().replace(",", ".");
    if (!text) {
      return null;
    }

    const number = Number(text);
    return Number.isFinite(number) ? number : null;
  }

  function isBlank(value) {
    return value == null || String(value).trim() === "";
  }

  function normalizeUnit(unit) {
    return String(unit == null ? "" : unit).trim().toLowerCase().replace("³", "3");
  }

  function calculateIngredient(item) {
    const hasInput = [item.name, item.packagePrice, item.packageAmount, item.usedAmount]
      .some((value) => !isBlank(value));

    if (!hasInput) {
      return { status: "empty", cost: 0 };
    }

    const name = String(item.name || "").trim();
    const packagePrice = parseNumber(item.packagePrice);
    const packageAmount = parseNumber(item.packageAmount);
    const usedAmount = parseNumber(item.usedAmount);
    const packageUnit = UNITS[normalizeUnit(item.packageUnit)];
    const usedUnit = UNITS[normalizeUnit(item.usedUnit)];

    if (!name || packagePrice === null || packageAmount === null || usedAmount === null) {
      return { status: "incomplete", cost: 0 };
    }

    if (packagePrice < 0 || packageAmount <= 0 || usedAmount <= 0) {
      return { status: "invalid", cost: 0 };
    }

    if (!packageUnit || !usedUnit || packageUnit.group !== usedUnit.group) {
      return { status: "incompatible", cost: 0 };
    }

    const packageBaseAmount = packageAmount * packageUnit.factor;
    const usedBaseAmount = usedAmount * usedUnit.factor;
    return {
      status: "valid",
      cost: (packagePrice / packageBaseAmount) * usedBaseAmount
    };
  }

  function parseMargins(value) {
    const parts = String(value == null ? "" : value)
      .split(/[;,\s]+/)
      .map((part) => part.trim().replace(/%$/, "").replace(",", "."))
      .filter(Boolean);

    if (!parts.length) {
      return { valid: false, values: [] };
    }

    const values = parts.map(Number);
    const valid = values.every((value) => Number.isFinite(value) && value > 0 && value < 100)
      && new Set(values).size === values.length;
    return { valid, values: valid ? values : [] };
  }

  function calculateRecipe(recipe) {
    const ingredientResults = (recipe.ingredients || []).map((item) => ({
      id: item.id,
      name: item.name,
      sourceType: item.sourceType,
      ...calculateIngredient(item)
    }));
    const usedIngredients = ingredientResults.filter((item) => item.status !== "empty");
    const validIngredients = usedIngredients.filter((item) => item.status === "valid");
    const ingredientSubtotal = validIngredients.reduce((sum, item) => sum + item.cost, 0);
    const blockers = [];

    if (!usedIngredients.length) {
      blockers.push("Adicione ao menos um ingrediente ou insumo com preço e quantidade.");
    }
    if (usedIngredients.some((item) => item.status !== "valid")) {
      blockers.push("Complete ou corrija os dados de cada ingrediente ou insumo.");
    }

    const laborMinutes = parseNumber(recipe.laborMinutes);
    const hourlyRate = parseNumber(recipe.hourlyRate);
    const laborComplete = laborMinutes !== null && hourlyRate !== null
      && laborMinutes >= 0 && hourlyRate >= 0;
    const laborCost = laborComplete ? (laborMinutes / 60) * hourlyRate : 0;
    if (!laborComplete) {
      blockers.push("Informe tempo de trabalho e valor por hora; use 0 se não se aplicarem.");
    }

    const costFields = ["packagingCost", "deliveryCost", "otherCosts"];
    const extraCostsComplete = costFields.every((field) => {
      const value = parseNumber(recipe[field]);
      return value !== null && value >= 0;
    });
    const extraCosts = extraCostsComplete
      ? costFields.reduce((sum, field) => sum + parseNumber(recipe[field]), 0)
      : 0;
    if (!extraCostsComplete) {
      blockers.push("Informe os custos de embalagem, entrega e outros; use 0 quando não houver.");
    }

    const mode = recipe.unitMode === "yield" ? "yield" : "recipe";
    const yieldCount = mode === "recipe" ? 1 : parseNumber(recipe.yieldCount);
    const yieldComplete = yieldCount !== null && yieldCount > 0
      && (mode === "recipe" || Number.isInteger(yieldCount));
    if (!yieldComplete) {
      blockers.push("Informe quantas unidades vendáveis a receita rende.");
    }

    const totalComplete = usedIngredients.length > 0
      && usedIngredients.every((item) => item.status === "valid")
      && laborComplete && extraCostsComplete && yieldComplete;
    const recipeCost = totalComplete ? ingredientSubtotal + laborCost + extraCosts : null;
    const unitCost = totalComplete ? recipeCost / yieldCount : null;
    const currentPrice = parseNumber(recipe.currentPrice);
    const currentPriceValid = currentPrice !== null && currentPrice >= 0;
    const margins = parseMargins(recipe.marginScenarios);
    const scenarios = unitCost !== null && margins.valid
      ? margins.values.map((margin) => {
        const price = unitCost / (1 - margin / 100);
        return {
          margin,
          price,
          markup: unitCost > 0 ? ((price - unitCost) / unitCost) * 100 : 0
        };
      })
      : [];

    return {
      ingredientResults,
      ingredientSubtotal,
      validIngredientCount: validIngredients.length,
      estimateCount: validIngredients.filter((item) => item.sourceType === "estimate").length,
      laborCost,
      laborComplete,
      extraCostsComplete,
      extraCosts,
      yieldCount: yieldComplete ? yieldCount : null,
      recipeCost,
      unitCost,
      currentPrice: currentPriceValid ? currentPrice : null,
      currentBalance: currentPriceValid && unitCost !== null ? currentPrice - unitCost : null,
      marginsValid: margins.valid,
      scenarios,
      blockers
    };
  }

  return {
    calculateIngredient,
    calculateRecipe,
    parseMargins,
    parseNumber
  };
});
