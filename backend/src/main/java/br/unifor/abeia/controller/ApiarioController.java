package br.unifor.abeia.controller;

import br.unifor.abeia.dto.ApiarioRequest;
import br.unifor.abeia.dto.ApiarioResponse;
import br.unifor.abeia.service.ApiarioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller REST de Apiários na arquitetura MVC.
 * Endpoint base: /api/apiarios
 */
@RestController
@RequestMapping("/api/apiarios")
@Tag(name = "Apiários", description = "Endpoints para gerenciamento de apiários")
public class ApiarioController {

    private final ApiarioService apiarioService;

    public ApiarioController(ApiarioService apiarioService) {
        this.apiarioService = apiarioService;
    }

    /**
     * GET /api/apiarios - Lista todos os apiários
     */
    @GetMapping
    @Operation(summary = "Listar apiários", description = "Retorna todos os apiários cadastrados.")
    public ResponseEntity<List<ApiarioResponse>> listar() {
        return ResponseEntity.ok(apiarioService.listarTodos().stream().map(ApiarioResponse::de).toList());
    }

    /**
     * GET /api/apiarios/{id} - Busca um apiário por ID
     */
    @GetMapping("/{id}")
    @Operation(summary = "Buscar apiário por ID", description = "Retorna os detalhes de um apiário específico.")
    public ResponseEntity<ApiarioResponse> buscarPorId(@PathVariable String id) {
        return apiarioService.buscarPorId(id)
                .map(ApiarioResponse::de).map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * POST /api/apiarios - Cadastra um novo apiário
     */
    @PostMapping
    @Operation(summary = "Cadastrar apiário", description = "Cria um novo apiário no sistema.")
    public ResponseEntity<ApiarioResponse> criar(@RequestBody ApiarioRequest apiario) {
        ApiarioResponse criado = ApiarioResponse.de(apiarioService.criar(apiario.paraModelo()));
        return ResponseEntity.status(HttpStatus.CREATED).body(criado);
    }

    /**
     * PUT /api/apiarios/{id} - Atualiza um apiário existente
     */
    @PutMapping("/{id}")
    @Operation(summary = "Atualizar apiário", description = "Atualiza os dados de um apiário existente.")
    public ResponseEntity<ApiarioResponse> atualizar(@PathVariable String id, @RequestBody ApiarioRequest dados) {
        return apiarioService.atualizar(id, dados.paraModelo())
                .map(ApiarioResponse::de).map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * DELETE /api/apiarios/{id} - Exclui um apiário
     */
    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir apiário", description = "Remove um apiário e suas configurações.")
    public ResponseEntity<Void> excluir(@PathVariable String id) {
        if (apiarioService.excluir(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
