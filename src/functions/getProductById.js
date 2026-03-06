/**
 * @fileoverview Azure Function - GET /api/products/{id}
 *
 * Esta função demonstra o uso de parâmetros de rota (route parameters) no
 * Azure Functions v4. O parâmetro {id} é extraído diretamente da URL.
 *
 * Conceitos abordados:
 * - Route parameters com {id} na definição da rota
 * - Acesso a parâmetros via request.params
 * - Retorno de status 404 quando o recurso não é encontrado
 * - Padrão REST para busca de recurso individual
 */

const { app } = require("@azure/functions");
const { getById } = require("../data/products");

/**
 * Registro da função com rota parametrizada.
 *
 * A rota "products/{id}" captura o segmento da URL após /api/products/
 * e o disponibiliza como request.params.id.
 *
 * Exemplo: GET /api/products/3 → request.params.id === "3"
 */
app.http("getProductById", {
  route: "products/{id}",
  methods: ["GET"],
  authLevel: "anonymous",
  handler: async (request, context) => {
    context.log("Recebida requisição GET /api/products/{id}");

    try {
      /**
       * request.params contém os parâmetros de rota definidos entre chaves {}.
       * Diferente de query parameters (?key=value), route parameters fazem
       * parte do caminho da URL.
       */
      const id = request.params.id;
      context.log(`Buscando produto com ID: ${id}`);

      const product = getById(id);

      // Se o produto não foi encontrado, retorna 404 (Not Found)
      if (!product) {
        return {
          status: 404,
          jsonBody: {
            success: false,
            error: `Produto com ID '${id}' não encontrado.`,
          },
        };
      }

      // Produto encontrado, retorna 200 com os dados
      return {
        status: 200,
        jsonBody: {
          success: true,
          data: product,
        },
      };
    } catch (error) {
      context.error(`Erro ao buscar produto por ID: ${error.message}`);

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
