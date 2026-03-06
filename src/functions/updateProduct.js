/**
 * @fileoverview Azure Function - PUT /api/products/{id}
 *
 * Esta função demonstra a atualização de recursos via HTTP PUT no Azure Functions v4.
 * Segue o padrão REST de full replacement: o corpo da requisição substitui os campos
 * do produto existente.
 *
 * Conceitos abordados:
 * - Trigger HTTP PUT com route parameter {id}
 * - Combinação de route parameters e request body
 * - Status HTTP 200 (OK) vs 404 (Not Found) vs 400 (Bad Request)
 * - Padrão REST para atualização de recursos
 */

const { app } = require("@azure/functions");
const { update, getById } = require("../data/products");

/**
 * Registro da função para atualização de produtos.
 *
 * Usa o método PUT na rota "products/{id}", seguindo o padrão REST:
 * - GET /api/products → listar produtos
 * - GET /api/products/{id} → buscar produto
 * - POST /api/products → criar produto
 * - PUT /api/products/{id} → atualizar produto (updateProduct)
 * - DELETE /api/products/{id} → remover produto
 */
app.http("updateProduct", {
  route: "products/{id}",
  methods: ["PUT"],
  authLevel: "anonymous",
  handler: async (request, context) => {
    context.log("Recebida requisição PUT /api/products/{id}");

    try {
      const id = request.params.id;
      context.log(`Atualizando produto com ID: ${id}`);

      // Verifica se o produto existe
      const existing = getById(id);
      if (!existing) {
        return {
          status: 404,
          jsonBody: {
            success: false,
            error: `Produto com ID '${id}' não encontrado.`,
          },
        };
      }

      // Faz o parsing do corpo da requisição
      let body;
      try {
        body = await request.json();
      } catch (parseError) {
        return {
          status: 400,
          jsonBody: {
            success: false,
            error: "O corpo da requisição deve ser um JSON válido.",
          },
        };
      }

      // Validação: pelo menos um campo deve ser fornecido
      const allowedFields = ["name", "category", "price", "stock", "description"];
      const updates = {};
      const errors = [];

      for (const field of allowedFields) {
        if (body[field] !== undefined) {
          updates[field] = body[field];
        }
      }

      if (Object.keys(updates).length === 0) {
        return {
          status: 400,
          jsonBody: {
            success: false,
            error: "Informe pelo menos um campo para atualizar: name, category, price, stock, description.",
          },
        };
      }

      // Validação dos campos fornecidos
      if (updates.name !== undefined && (typeof updates.name !== "string" || updates.name.trim() === "")) {
        errors.push("O campo 'name' deve ser uma string não vazia.");
      }

      if (updates.category !== undefined && (typeof updates.category !== "string" || updates.category.trim() === "")) {
        errors.push("O campo 'category' deve ser uma string não vazia.");
      }

      if (updates.price !== undefined && (typeof updates.price !== "number" || updates.price <= 0)) {
        errors.push("O campo 'price' deve ser um número positivo.");
      }

      if (errors.length > 0) {
        return {
          status: 400,
          jsonBody: {
            success: false,
            error: "Falha na validação dos dados.",
            details: errors,
          },
        };
      }

      // Normaliza campos de texto
      if (updates.name) updates.name = updates.name.trim();
      if (updates.category) updates.category = updates.category.trim().toLowerCase();

      // Atualiza o produto
      const updated = update(id, updates);

      context.log(`Produto ${id} atualizado com sucesso`);

      return {
        status: 200,
        jsonBody: {
          success: true,
          data: updated,
        },
      };
    } catch (error) {
      context.error(`Erro ao atualizar produto: ${error.message}`);

      return {
        status: 500,
        jsonBody: {
          success: false,
          error: "Erro interno ao processar a requisição.",
        },
      };
    }
  },
});
