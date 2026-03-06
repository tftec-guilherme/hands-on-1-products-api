/**
 * @fileoverview Azure Function - GET /api/products
 *
 * Esta função demonstra o modelo de programação v4 do Azure Functions com Node.js.
 * Ela expõe um endpoint HTTP GET que retorna a lista de produtos do catálogo.
 *
 * Conceitos abordados:
 * - Registro de funções com app.http() (modelo v4)
 * - Triggers HTTP e seus parâmetros (methods, route, authLevel)
 * - Query parameters para filtragem
 * - Retorno de respostas JSON estruturadas
 */

const { app } = require("@azure/functions");
const { getAll } = require("../data/products");

/**
 * app.http() registra uma função com trigger HTTP no runtime do Azure Functions.
 *
 * No modelo v4, cada arquivo exporta o registro da função diretamente,
 * eliminando a necessidade do arquivo function.json usado no modelo v3.
 *
 * Parâmetros do registro:
 * - route: Define o caminho da URL (prefixado com /api/ por padrão)
 * - methods: Métodos HTTP aceitos (GET, POST, PUT, DELETE, etc.)
 * - authLevel: Nível de autenticação ('anonymous', 'function', 'admin')
 *   Usamos 'anonymous' porque o APIM será responsável pela autenticação via JWT.
 * - handler: Função assíncrona que processa a requisição
 */
app.http("getProducts", {
  route: "products",
  methods: ["GET"],
  authLevel: "anonymous",
  handler: async (request, context) => {
    /**
     * O objeto 'context' fornece acesso a funcionalidades do runtime,
     * como logging (context.log), bindings e informações de invocação.
     */
    context.log("Recebida requisição GET /api/products");

    try {
      // Lê os query parameters da URL
      const category = request.query.get("category");
      const pageParam = request.query.get("page");
      const pageSizeParam = request.query.get("pageSize");

      if (category) {
        context.log(`Filtrando produtos por categoria: ${category}`);
      }

      // Converte page e pageSize para números (se informados)
      const page = pageParam ? parseInt(pageParam, 10) : undefined;
      const pageSize = pageSizeParam ? parseInt(pageSizeParam, 10) : undefined;

      // Valida parâmetros de paginação
      if (pageParam && (isNaN(page) || page < 1)) {
        return {
          status: 400,
          jsonBody: {
            success: false,
            error: "O parâmetro 'page' deve ser um número inteiro positivo.",
          },
        };
      }

      if (pageSizeParam && (isNaN(pageSize) || pageSize < 1 || pageSize > 100)) {
        return {
          status: 400,
          jsonBody: {
            success: false,
            error: "O parâmetro 'pageSize' deve ser um número entre 1 e 100.",
          },
        };
      }

      // Busca os produtos com paginação (backward-compatible)
      const result = getAll(category, page, pageSize);

      /**
       * Retorna a resposta HTTP com status 200 e corpo JSON.
       * O envelope inclui metadados de paginação (items, total, page, pageSize, totalPages).
       */
      return {
        status: 200,
        jsonBody: {
          success: true,
          ...result,
        },
      };
    } catch (error) {
      /**
       * Tratamento de erros: sempre capture exceções e retorne uma resposta
       * estruturada. Em produção, evite expor detalhes internos do erro.
       */
      context.error(`Erro ao buscar produtos: ${error.message}`);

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
