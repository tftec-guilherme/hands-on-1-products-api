/**
 * @fileoverview Módulo de dados mock para produtos do varejo.
 *
 * Este módulo simula uma camada de dados com produtos fictícios.
 * Em produção, estes dados viriam do Azure Table Storage ou Cosmos DB.
 * Para fins educacionais, usamos um array em memória.
 */

/**
 * Array de produtos mock representando um catálogo de varejo brasileiro.
 * Cada produto possui: id, name, category, price (em BRL), stock e description.
 * @type {Array<Object>}
 */
let products = [
  {
    id: "1",
    name: "Smartphone Galaxy S24 128GB",
    category: "eletronicos",
    price: 3499.90,
    stock: 45,
    description: "Smartphone Samsung Galaxy S24 com 128GB de armazenamento, tela AMOLED 6.2 polegadas e câmera de 50MP."
  },
  {
    id: "2",
    name: "Notebook Dell Inspiron 15",
    category: "eletronicos",
    price: 4299.00,
    stock: 22,
    description: "Notebook Dell Inspiron 15 com processador Intel Core i7, 16GB RAM, SSD 512GB e tela Full HD."
  },
  {
    id: "3",
    name: "Camiseta Polo Masculina",
    category: "vestuario",
    price: 89.90,
    stock: 150,
    description: "Camiseta polo masculina em algodão pima, disponível em várias cores. Corte regular."
  },
  {
    id: "4",
    name: "Tênis Nike Air Max 90",
    category: "calcados",
    price: 699.90,
    stock: 60,
    description: "Tênis Nike Air Max 90 com amortecimento Air visível, cabedal em couro e mesh respirável."
  },
  {
    id: "5",
    name: "Cafeteira Nespresso Essenza Mini",
    category: "eletrodomesticos",
    price: 449.90,
    stock: 35,
    description: "Cafeteira Nespresso Essenza Mini com 19 bar de pressão, reservatório de 600ml e design compacto."
  },
  {
    id: "6",
    name: "Mochila Executiva em Couro",
    category: "acessorios",
    price: 259.90,
    stock: 80,
    description: "Mochila executiva em couro sintético com compartimento para notebook até 15.6 polegadas e porta USB."
  },
  {
    id: "7",
    name: "Smart TV LG 55\" 4K",
    category: "eletronicos",
    price: 2899.00,
    stock: 18,
    description: "Smart TV LG 55 polegadas 4K UHD com webOS, HDR10, ThinQ AI e controle por voz."
  },
  {
    id: "8",
    name: "Jaqueta Jeans Feminina",
    category: "vestuario",
    price: 179.90,
    stock: 95,
    description: "Jaqueta jeans feminina com lavagem média, bolsos frontais e botões metálicos. Modelagem oversized."
  },
  {
    id: "9",
    name: "Fone de Ouvido JBL Tune 520BT",
    category: "eletronicos",
    price: 249.90,
    stock: 70,
    description: "Fone de ouvido bluetooth JBL Tune 520BT com até 57h de bateria, driver de 33mm e som JBL Pure Bass."
  },
  {
    id: "10",
    name: "Panela Elétrica de Arroz 5 Litros",
    category: "eletrodomesticos",
    price: 159.90,
    stock: 40,
    description: "Panela elétrica de arroz com capacidade de 5 litros, revestimento antiaderente e função manter aquecido."
  }
];

/**
 * Retorna produtos com filtro opcional por categoria e suporte a paginação.
 *
 * Quando page/pageSize são informados, retorna um envelope paginado.
 * Sem page/pageSize, retorna todos os produtos no mesmo formato de envelope
 * (backward-compatible).
 *
 * @param {string} [category] - Categoria para filtrar (ex: "eletronicos", "vestuario").
 * @param {number} [page] - Número da página (1-based). Se omitido, retorna tudo.
 * @param {number} [pageSize] - Itens por página. Default: 10.
 * @returns {{ items: Array<Object>, total: number, page: number, pageSize: number, totalPages: number }}
 */
function getAll(category, page, pageSize) {
  let filtered = [...products];

  if (category) {
    filtered = filtered.filter(
      (p) => p.category.toLowerCase() === category.toLowerCase()
    );
  }

  const total = filtered.length;

  // Se page não foi informado, retorna todos no envelope
  if (!page) {
    return {
      items: filtered,
      total,
      page: 1,
      pageSize: total,
      totalPages: 1,
    };
  }

  const size = pageSize || 10;
  const totalPages = Math.ceil(total / size);
  const start = (page - 1) * size;
  const items = filtered.slice(start, start + size);

  return {
    items,
    total,
    page,
    pageSize: size,
    totalPages,
  };
}

/**
 * Busca um produto pelo seu ID.
 *
 * @param {string} id - O identificador único do produto.
 * @returns {Object|undefined} O produto encontrado ou undefined se não existir.
 */
function getById(id) {
  return products.find((p) => p.id === id);
}

/**
 * Cria um novo produto e o adiciona ao array em memória.
 * Gera um ID sequencial automaticamente.
 *
 * Nota: Em produção, o ID seria gerado pelo banco de dados (ex: UUID no Cosmos DB).
 *
 * @param {Object} product - Dados do novo produto (name, category, price são obrigatórios).
 * @returns {Object} O produto criado com ID gerado.
 */
function create(product) {
  // Gera o próximo ID baseado no maior ID existente
  const maxId = products.reduce(
    (max, p) => Math.max(max, parseInt(p.id, 10)),
    0
  );
  const newProduct = {
    id: String(maxId + 1),
    name: product.name,
    category: product.category,
    price: product.price,
    stock: product.stock || 0,
    description: product.description || "",
  };

  products.push(newProduct);
  return newProduct;
}

/**
 * Atualiza um produto existente (full replacement dos campos fornecidos).
 *
 * Encontra o produto pelo ID e mescla os campos fornecidos.
 * Campos não enviados no objeto updates mantêm o valor original.
 *
 * @param {string} id - O identificador único do produto.
 * @param {Object} updates - Campos a atualizar (name, category, price, stock, description).
 * @returns {Object|null} O produto atualizado ou null se não encontrado.
 */
function update(id, updates) {
  const index = products.findIndex((p) => p.id === id);
  if (index === -1) return null;

  products[index] = {
    ...products[index],
    ...updates,
    id, // garante que o ID não seja sobrescrito
  };

  return products[index];
}

/**
 * Remove um produto pelo ID.
 *
 * @param {string} id - O identificador único do produto.
 * @returns {boolean} true se o produto foi removido, false se não encontrado.
 */
function remove(id) {
  const index = products.findIndex((p) => p.id === id);
  if (index === -1) return false;

  products.splice(index, 1);
  return true;
}

module.exports = { getAll, getById, create, update, remove };
