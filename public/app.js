const statusMessage = document.querySelector("#status");
const productRows = document.querySelector("#product-rows");
const lowOnly = document.querySelector("#low-only");

async function loadProducts() {
  statusMessage.textContent = "Loading products…";
  const query = lowOnly.checked ? "?low=true" : "";

  try {
    const response = await fetch(`/api/products${query}`);
    if (!response.ok) {
      throw new Error(`Product request failed (${response.status})`);
    }

    const products = await response.json();
    productRows.replaceChildren();
    for (const product of products) {
      const row = document.createElement("tr");
      for (const value of [
        product.name,
        product.unit,
        product.buyPrice,
        product.sellPrice,
        product.quantity,
        product.minQuantity,
      ]) {
        const cell = document.createElement("td");
        cell.textContent = String(value);
        row.append(cell);
      }
      productRows.append(row);
    }
    statusMessage.textContent = `${products.length} product(s)`;
  } catch (error) {
    statusMessage.textContent = error.message;
  }
}

document.querySelector("#refresh").addEventListener("click", loadProducts);
lowOnly.addEventListener("change", loadProducts);
loadProducts();
