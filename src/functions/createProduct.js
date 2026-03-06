/**
 * @fileoverview Azure Function - POST /api/products
 *
 * Esta função demonstra a criação de recursos via HTTP POST no Azure Functions v4.
 * Inclui validação do corpo da requisição e retorno com status 201 (Created).
 *
 * Conceitos abordados:
 * - Trigger HTTP POST para criação de recursos
 * - Leitura e parsing do corpo da requisição (request body)
 * - Validação de campos obrigatórios
 * - Status HTTP 201 (Created) vs 400 (Bad Request)
 * - Padrão REST para criação de recursos
 */

const { app } = require("@azure/functions");
const { create } = require("../data/products");

/**
 * Registro da função para criação de produtos.
 *
 * Usa o método POST na mesma rota "products", seguindo o padrão REST:
 * - GET /api/products → listar produtos (getProducts)
 * - GET /api/products/{id} → buscar produto (getProductById)
 * - POST /api/products → criar produto (createProduct)
 */
app.http("createProduct", {
  route: "products",
  methods: ["POST"],
  authLevel: "anonymous",
  handler: async (request, context) => {
    context.log("Recebida requisição POST /api/products");

    try {
      /**
       * request.json() faz o parsing do corpo da requisição como JSON.
       * Retorna uma Promise que resolve para o objeto JavaScript.
       *
       * Nota: Se o Content-Type não for application/json ou o corpo for inválido,
       * uma exceção será lançada e capturada pelo catch.
       */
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

      /**
       * Validação dos campos obrigatórios.
       * Em produção, considere usar bibliotecas como Joi ou Zod para
       * validação de schemas mais robusta.
       */
      const errors = [];

      if (!body.name || typeof body.name !== "string" || body.name.trim() === "") {
        errors.push("O campo 'name' é obrigatório e deve ser uma string não vazia.");
      }

      if (!body.category || typeof body.category !== "string" || body.category.trim() === "") {
        errors.push("O campo 'category' é obrigatório e deve ser uma string não vazia.");
      }

      if (body.price === undefined || body.price === null || typeof body.price !== "number" || body.price <= 0) {
        errors.push("O campo 'price' é obrigatório e deve ser um número positivo.");
      }

      // Se houver erros de validação, retorna 400 (Bad Request)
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

      // Cria o produto utilizando o módulo de dados
      const newProduct = create({
        name: body.name.trim(),
        category: body.category.trim().toLowerCase(),
        price: body.price,
        stock: body.stock || 0,
        description: body.description || "",
      });

      context.log(`Produto criado com ID: ${newProduct.id}`);

      /**
       * Retorna status 201 (Created) indicando que o recurso foi criado.
       * O header Location poderia apontar para /api/products/{id} do novo recurso,
       * seguindo boas práticas REST.
       */
      return {
        status: 201,
        jsonBody: {
          success: true,
          data: newProduct,
        },
      };
    } catch (error) {
      context.error(`Erro ao criar produto: ${error.message}`);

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
