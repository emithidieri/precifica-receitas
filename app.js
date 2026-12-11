(function startApp() {
  "use strict";

  const STORAGE_KEY = "preco-da-receita-v1";
  const calculator = window.PricingCalculator;
  const currency = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
  const numberFormat = new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2
  });

  const elements = {
    recipeSelect: document.getElementById("recipe-select"),
    newRecipe: document.getElementById("new-recipe"),
    deleteRecipe: document.getElementById("delete-recipe"),
    exportData: document.getElementById("export-data"),
    importData: document.getElementById("import-data"),
    importFile: document.getElementById("import-file"),
    recipeName: document.getElementById("recipe-name"),
    currentPrice: document.getElementById("current-price"),
    yieldField: document.getElementById("yield-field"),
    yieldCount: document.getElementById("yield-count"),
    ingredientsList: document.getElementById("ingredients-list"),
    addIngredient: document.getElementById("add-ingredient"),
    laborMinutes: document.getElementById("labor-minutes"),
    hourlyRate: document.getElementById("hourly-rate"),
    packagingCost: document.getElementById("packaging-cost"),
    deliveryCost: document.getElementById("delivery-cost"),
    otherCosts: document.getElementById("other-costs"),
    marginScenarios: document.getElementById("margin-scenarios"),
    unitCost: document.getElementById("unit-cost"),
    currentPriceResult: document.getElementById("current-price-result"),
    currentResultLabel: document.getElementById("current-result-label"),
    currentBalance: document.getElementById("current-balance"),
    completionMessage: document.getElementById("completion-message"),
    estimateWarning: document.getElementById("estimate-warning"),
    scenarioResults: document.getElementById("scenario-results"),
    saveStatus: document.getElementById("save-status")
  };

  function makeId() {
    return `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  }

  function newIngredient() {
    return {
      id: makeId(),
      name: "",
      packagePrice: "",
      packageAmount: "",
      packageUnit: "g",
      usedAmount: "",
      usedUnit: "g",
      sourceType: "estimate",
      sourceNote: ""
    };
  }

  function newRecipe() {
    return {
      id: makeId(),
      name: "",
      unitMode: "recipe",
      yieldCount: "",
      currentPrice: "",
      laborMinutes: "",
      hourlyRate: "",
      packagingCost: "",
      deliveryCost: "",
      otherCosts: "",
      marginScenarios: "20, 30, 40, 60",
      ingredients: [newIngredient()]
    };
  }

  function normalizeRecipe(value) {
    if (!value || typeof value !== "object") {
      throw new Error("Uma receita importada está em formato inválido.");
    }

    const recipe = newRecipe();
    recipe.id = String(value.id || recipe.id);
    recipe.name = String(value.name || "");
    recipe.unitMode = value.unitMode === "yield" ? "yield" : "recipe";

    [
      "yieldCount",
      "currentPrice",
      "laborMinutes",
      "hourlyRate",
      "packagingCost",
      "deliveryCost",
      "otherCosts",
      "marginScenarios"
    ].forEach((field) => {
      if (value[field] != null) {
        recipe[field] = String(value[field]);
      }
    });

    if (Array.isArray(value.ingredients)) {
      recipe.ingredients = value.ingredients.map((item) => ({
        ...newIngredient(),
        ...item,
        id: String(item.id || makeId()),
        name: String(item.name || ""),
        sourceType: item.sourceType === "actual" ? "actual" : "estimate",
        sourceNote: String(item.sourceNote || "")
      }));
    }

    return recipe;
  }

  function defaultData() {
    const recipe = newRecipe();
    return { recipes: [recipe], activeRecipeId: recipe.id };
  }

  function loadData() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        return defaultData();
      }

      const parsed = JSON.parse(stored);
      if (!parsed || !Array.isArray(parsed.recipes) || !parsed.recipes.length) {
        throw new Error("Os dados salvos não têm uma lista de receitas válida.");
      }

      const recipes = parsed.recipes.map(normalizeRecipe);
      const activeRecipeId = recipes.some((recipe) => recipe.id === parsed.activeRecipeId)
        ? parsed.activeRecipeId
        : recipes[0].id;
      return { recipes, activeRecipeId };
    } catch (error) {
      setSaveStatus(`Não foi possível ler os dados salvos: ${error.message}`, true);
      return defaultData();
    }
  }

  let data = loadData();

  function activeRecipe() {
    return data.recipes.find((recipe) => recipe.id === data.activeRecipeId) || data.recipes[0];
  }

  function setSaveStatus(message, isError) {
    elements.saveStatus.textContent = message;
    elements.saveStatus.classList.toggle("is-error", Boolean(isError));
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setSaveStatus("Salvo automaticamente neste navegador.", false);
    } catch (error) {
      setSaveStatus(`Não foi possível salvar neste navegador: ${error.message}. Exporte um backup.`, true);
    }
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function unitOptions(selected) {
    const units = [
      ["g", "g"],
      ["kg", "kg"],
      ["ml", "mL"],
      ["l", "L"],
      ["m3", "m³"],
      ["un", "un."]
    ];
    return units.map(([value, label]) =>
      `<option value="${value}"${selected === value ? " selected" : ""}>${label}</option>`
    ).join("");
  }

  function renderRecipeList() {
    const currentId = data.activeRecipeId;
    elements.recipeSelect.replaceChildren();
    data.recipes.forEach((recipe, index) => {
      const option = document.createElement("option");
      option.value = recipe.id;
      option.textContent = recipe.name.trim() || `Receita sem nome ${index + 1}`;
      option.selected = recipe.id === currentId;
      elements.recipeSelect.append(option);
    });
  }

  function renderIngredientRows(recipe) {
    elements.ingredientsList.replaceChildren();

    recipe.ingredients.forEach((ingredient, index) => {
      const row = document.createElement("article");
      row.className = "ingredient-row";
      row.dataset.ingredientId = ingredient.id;
      row.innerHTML = `
        <div class="ingredient-row-top">
          <h3>Item ${index + 1}</h3>
          <span class="item-kind">Custo proporcional</span>
        </div>
        <div class="ingredient-fields">
          <label class="field-name">Ingrediente ou insumo
            <input data-field="name" type="text" maxlength="60" placeholder="Ex.: farinha" value="${escapeHtml(ingredient.name)}">
          </label>
          <label>Preço da embalagem (R$)
            <input data-field="packagePrice" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0,00" value="${escapeHtml(ingredient.packagePrice)}">
          </label>
          <label>Quantidade comprada
            <input data-field="packageAmount" type="number" min="0" step="any" inputmode="decimal" placeholder="Ex.: 1" value="${escapeHtml(ingredient.packageAmount)}">
          </label>
          <label>Unidade comprada
            <select data-field="packageUnit">${unitOptions(ingredient.packageUnit)}</select>
          </label>
          <label>Quantidade usada
            <input data-field="usedAmount" type="number" min="0" step="any" inputmode="decimal" placeholder="Ex.: 250" value="${escapeHtml(ingredient.usedAmount)}">
          </label>
          <label>Unidade usada
            <select data-field="usedUnit">${unitOptions(ingredient.usedUnit)}</select>
          </label>
        </div>
        <div class="ingredient-meta">
          <label>Este preço é
            <select data-field="sourceType">
              <option value="actual"${ingredient.sourceType === "actual" ? " selected" : ""}>Preço real de compra</option>
              <option value="estimate"${ingredient.sourceType !== "actual" ? " selected" : ""}>Estimativa</option>
            </select>
          </label>
          <label>Fonte ou observação (opcional)
            <input data-field="sourceNote" type="text" maxlength="100" placeholder="Ex.: nota fiscal, mercado e data" value="${escapeHtml(ingredient.sourceNote)}">
          </label>
          <button class="remove-ingredient" type="button" data-action="remove" aria-label="Remover item ${index + 1}">Remover item</button>
        </div>
        <p class="ingredient-cost" data-role="line-cost">Informe preço e quantidades para calcular.</p>
      `;
      elements.ingredientsList.append(row);
    });
  }

  function setRecipeFields(recipe) {
    elements.recipeName.value = recipe.name;
    elements.currentPrice.value = recipe.currentPrice;
    elements.yieldCount.value = recipe.yieldCount;
    elements.laborMinutes.value = recipe.laborMinutes;
    elements.hourlyRate.value = recipe.hourlyRate;
    elements.packagingCost.value = recipe.packagingCost;
    elements.deliveryCost.value = recipe.deliveryCost;
    elements.otherCosts.value = recipe.otherCosts;
    elements.marginScenarios.value = recipe.marginScenarios;
    document.querySelectorAll('input[name="unit-mode"]').forEach((input) => {
      input.checked = input.value === recipe.unitMode;
    });
    elements.yieldField.hidden = recipe.unitMode !== "yield";
  }

  function formatCurrency(value) {
    return currency.format(value);
  }

  function formatNumber(value) {
    return numberFormat.format(value);
  }

  function renderIngredientCosts(result) {
    result.ingredientResults.forEach((item) => {
      const row = elements.ingredientsList.querySelector(`[data-ingredient-id="${CSS.escape(item.id)}"]`);
      if (!row) {
        return;
      }

      const cost = row.querySelector('[data-role="line-cost"]');
      cost.classList.toggle("is-invalid", ["incomplete", "invalid", "incompatible"].includes(item.status));
      if (item.status === "valid") {
        cost.textContent = `Custo usado nesta receita: ${formatCurrency(item.cost)}`;
      } else if (item.status === "empty") {
        cost.textContent = "Informe preço e quantidades para calcular.";
      } else if (item.status === "incompatible") {
        cost.textContent = "As unidades precisam ser compatíveis (peso, volume ou unidade).";
      } else if (item.status === "invalid") {
        cost.textContent = "Use preço não negativo e quantidades maiores que zero.";
      } else {
        cost.textContent = "Complete o nome, o preço da embalagem e as duas quantidades.";
      }
    });
  }

  function renderScenarios(result) {
    elements.scenarioResults.replaceChildren();

    if (result.unitCost === null) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 3;
      cell.className = "empty-state";
      cell.textContent = "Os cenários aparecerão quando os dados estiverem completos.";
      row.append(cell);
      elements.scenarioResults.append(row);
      return;
    }

    if (!result.marginsValid) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 3;
      cell.className = "empty-state";
      cell.textContent = "Revise os percentuais: use números únicos entre 1 e 99.";
      row.append(cell);
      elements.scenarioResults.append(row);
      return;
    }

    result.scenarios.forEach((scenario) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${formatNumber(scenario.margin)}%</td>
        <td class="scenario-price">${formatCurrency(scenario.price)}</td>
        <td>${formatNumber(scenario.markup)}%</td>
      `;
      elements.scenarioResults.append(row);
    });
  }

  function renderResults(recipe) {
    const result = calculator.calculateRecipe(recipe);
    renderIngredientCosts(result);

    elements.unitCost.textContent = result.unitCost === null ? "—" : formatCurrency(result.unitCost);
    elements.currentPriceResult.textContent = result.currentPrice === null
      ? "—"
      : formatCurrency(result.currentPrice);

    const isComplete = result.unitCost !== null;
    elements.completionMessage.classList.toggle("is-error", !isComplete);
    elements.completionMessage.textContent = isComplete
      ? "Custo direto calculado. Confira as estimativas antes de decidir."
      : result.blockers[0] || "Preencha os campos para ver o custo e os cenários.";

    const currentResult = elements.currentBalance.parentElement;
    currentResult.classList.remove("is-negative", "is-positive");
    if (result.currentBalance === null) {
      elements.currentBalance.textContent = "—";
      elements.currentResultLabel.textContent = "Diferença após custos diretos";
    } else {
      elements.currentBalance.textContent = formatCurrency(result.currentBalance);
      elements.currentResultLabel.textContent = result.currentBalance < 0
        ? "Abaixo do custo direto"
        : "Sobra após custos diretos";
      currentResult.classList.add(result.currentBalance < 0 ? "is-negative" : "is-positive");
    }

    if (result.estimateCount > 0) {
      elements.estimateWarning.hidden = false;
      elements.estimateWarning.textContent = `${result.estimateCount} item(ns) usam preço estimado. O resultado muda quando você informar preços reais.`;
    } else {
      elements.estimateWarning.hidden = true;
      elements.estimateWarning.textContent = "";
    }

    renderScenarios(result);
  }

  function render() {
    const recipe = activeRecipe();
    if (!recipe) {
      return;
    }
    renderRecipeList();
    setRecipeFields(recipe);
    renderIngredientRows(recipe);
    renderResults(recipe);
  }

  function updateRecipeField(field, value) {
    const recipe = activeRecipe();
    recipe[field] = value;
    if (field === "name") {
      renderRecipeList();
      elements.recipeSelect.value = recipe.id;
    }
    renderResults(recipe);
    saveData();
  }

  function addRecipe() {
    const recipe = newRecipe();
    data.recipes.push(recipe);
    data.activeRecipeId = recipe.id;
    render();
    saveData();
    elements.recipeName.focus();
  }

  function deleteRecipe() {
    const recipe = activeRecipe();
    const name = recipe.name.trim() || "esta receita";
    if (!window.confirm(`Excluir ${name}? Essa ação não pode ser desfeita.`)) {
      return;
    }

    data.recipes = data.recipes.filter((item) => item.id !== recipe.id);
    if (!data.recipes.length) {
      data.recipes.push(newRecipe());
    }
    data.activeRecipeId = data.recipes[0].id;
    render();
    saveData();
  }

  function addIngredient() {
    activeRecipe().ingredients.push(newIngredient());
    renderIngredientRows(activeRecipe());
    renderResults(activeRecipe());
    saveData();
    const inputs = elements.ingredientsList.querySelectorAll('[data-field="name"]');
    inputs[inputs.length - 1].focus();
  }

  function handleIngredientChange(event) {
    const target = event.target;
    const row = target.closest("[data-ingredient-id]");
    if (!row || !target.dataset.field) {
      return;
    }
    const ingredient = activeRecipe().ingredients.find((item) => item.id === row.dataset.ingredientId);
    if (!ingredient) {
      return;
    }
    ingredient[target.dataset.field] = target.value;
    renderResults(activeRecipe());
    saveData();
  }

  function handleIngredientClick(event) {
    const button = event.target.closest('[data-action="remove"]');
    if (!button) {
      return;
    }
    const row = button.closest("[data-ingredient-id]");
    const recipe = activeRecipe();
    recipe.ingredients = recipe.ingredients.filter((item) => item.id !== row.dataset.ingredientId);
    renderIngredientRows(recipe);
    renderResults(recipe);
    saveData();
  }

  function exportData() {
    const blob = new Blob([JSON.stringify({ version: 1, recipes: data.recipes, activeRecipeId: data.activeRecipeId }, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "minhas-receitas-precificacao.json";
    link.click();
    URL.revokeObjectURL(url);
    setSaveStatus("Backup exportado. Guarde o arquivo em um local seguro.", false);
  }

  async function importData(file) {
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || !Array.isArray(parsed.recipes) || !parsed.recipes.length) {
        throw new Error("O arquivo não contém uma lista de receitas.");
      }
      data.recipes = parsed.recipes.map(normalizeRecipe);
      data.activeRecipeId = data.recipes.some((recipe) => recipe.id === parsed.activeRecipeId)
        ? parsed.activeRecipeId
        : data.recipes[0].id;
      render();
      saveData();
      setSaveStatus("Dados importados e salvos neste navegador.", false);
    } catch (error) {
      setSaveStatus(`Não foi possível importar o arquivo: ${error.message}`, true);
    } finally {
      elements.importFile.value = "";
    }
  }

  elements.newRecipe.addEventListener("click", addRecipe);
  elements.deleteRecipe.addEventListener("click", deleteRecipe);
  elements.recipeSelect.addEventListener("change", () => {
    data.activeRecipeId = elements.recipeSelect.value;
    render();
    saveData();
  });
  elements.exportData.addEventListener("click", exportData);
  elements.importData.addEventListener("click", () => elements.importFile.click());
  elements.importFile.addEventListener("change", () => {
    const [file] = elements.importFile.files || [];
    if (file) {
      importData(file);
    }
  });
  elements.addIngredient.addEventListener("click", addIngredient);
  elements.ingredientsList.addEventListener("input", handleIngredientChange);
  elements.ingredientsList.addEventListener("change", handleIngredientChange);
  elements.ingredientsList.addEventListener("click", handleIngredientClick);

  elements.recipeName.addEventListener("input", (event) => updateRecipeField("name", event.target.value));
  elements.currentPrice.addEventListener("input", (event) => updateRecipeField("currentPrice", event.target.value));
  elements.yieldCount.addEventListener("input", (event) => updateRecipeField("yieldCount", event.target.value));
  elements.marginScenarios.addEventListener("input", (event) => updateRecipeField("marginScenarios", event.target.value));

  [
    ["laborMinutes", elements.laborMinutes],
    ["hourlyRate", elements.hourlyRate],
    ["packagingCost", elements.packagingCost],
    ["deliveryCost", elements.deliveryCost],
    ["otherCosts", elements.otherCosts]
  ].forEach(([field, input]) => {
    input.addEventListener("input", (event) => updateRecipeField(field, event.target.value));
  });

  document.querySelectorAll('input[name="unit-mode"]').forEach((input) => {
    input.addEventListener("change", (event) => {
      updateRecipeField("unitMode", event.target.value);
      elements.yieldField.hidden = event.target.value !== "yield";
      renderResults(activeRecipe());
    });
  });

  render();
})();
