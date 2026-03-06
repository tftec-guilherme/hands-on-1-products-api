/**
 * @fileoverview Azure Function - DELETE /api/products/{id}
 *
 * Esta função demonstra a remoção de recursos via HTTP DELETE no Azure Functions v4.
 * Segue o padrão REST retornando 204 No Content em caso de sucesso.
 *
 * Conceitos abordados:
 * - Trigger HTTP DELETE com route parameter {id}
 * - Status HTTP 204 (No Content) para deleção bem-sucedida
 * - Status HTTP 404 (Not Found) quando o recurso não existe
 * - Padrão REST para remoção de recursos (idempotente)
 */

const { app } = require("@azure/functions");
const { remove, getById } = require("../data/products");

/**
 * Registro da função para remoção de produtos.
 *
 * Usa o método DELETE na rota "products/{id}", seguindo o padrão REST:
 * - GET /api/products → listar produtos
 * - GET /api/products/{id} → buscar produto
 * - POST /api/products → criar produto
 * - PUT /api/products/{id} → atualizar produto
 * - DELETE /api/products/{id} → remover produto (deleteProduct)
 */
app.http("deleteProduct", {
  route: "products/{id}",
  methods: ["DELETE"],
  authLevel: "anonymous",
  handler: async (request, context) => {
    context.log("Recebida requisição DELETE /api/products/{id}");

    try {
      const id = request.params.id;
      context.log(`Removendo produto com ID: ${id}`);

      // Verifica se o produto existe antes de tentar remover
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

      // Remove o produto
      remove(id);

      context.log(`Produto ${id} removido com sucesso`);

      /**
       * Retorna 204 No Content — padrão REST para deleção bem-sucedida.
       * O 204 indica que a ação foi executada e não há conteúdo para retornar.
       * Nota: não use jsonBody com 204, pois não deve haver corpo na resposta.
       */
      return {
        status: 204,
      };
    } catch (error) {
      context.error(`Erro ao remover produto: ${error.message}`);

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
