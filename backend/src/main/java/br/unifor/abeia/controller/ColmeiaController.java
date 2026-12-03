package br.unifor.abeia.controller;

import br.unifor.abeia.dto.ColmeiaRequest;
import br.unifor.abeia.dto.ColmeiaResponse;
import br.unifor.abeia.service.ColmeiaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller REST de Colmeias na arquitetura MVC.
 * Endpoint base: /api/colmeias
 */
@RestController
@RequestMapping("/api/colmeias")
@Tag(name = "Colmeias", description = "Endpoints para gerenciamento de colmeias")
public class ColmeiaController {

    private final ColmeiaService colmeiaService;

    public ColmeiaController(ColmeiaService colmeiaService) {
        this.colmeiaService = colmeiaService;
    }

    /**
     * GET /api/colmeias - Lista todas as colmeias (com filtro opcional por apiarioId)
     */
    @GetMapping
    @Operation(summary = "Listar colmeias", description = "Retorna todas as colmeias, permitindo filtrar por ID do apiário.")
    public ResponseEntity<List<ColmeiaResponse>> listar(
            @Parameter(description = "ID do apiário para filtrar as colmeias pertencentes")
            @RequestParam(required = false) String apiarioId) {
        if (apiarioId != null && !apiarioId.isBlank()) {
            return ResponseEntity.ok(colmeiaService.listarPorApiario(apiarioId).stream().map(ColmeiaResponse::de).toList());
        }
        return ResponseEntity.ok(colmeiaService.listarTodas().stream().map(ColmeiaResponse::de).toList());
    }

    /**
     * GET /api/colmeias/{id} - Busca uma colmeia por ID
     */
    @GetMapping("/{id}")
    @Operation(summary = "Buscar colmeia por ID", description = "Retorna os detalhes de uma colmeia específica.")
    public ResponseEntity<ColmeiaResponse> buscarPorId(@PathVariable String id) {
        return colmeiaService.buscarPorId(id)
                .map(ColmeiaResponse::de).map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * POST /api/colmeias - Cadastra uma nova colmeia
     */
    @PostMapping
    @Operation(summary = "Cadastrar colmeia", description = "Cria uma nova colmeia no apiário selecionado.")
    public ResponseEntity<ColmeiaResponse> criar(@RequestBody ColmeiaRequest colmeia) {
        ColmeiaResponse criada = ColmeiaResponse.de(colmeiaService.criar(colmeia.paraModelo()));
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    /**
     * PUT /api/colmeias/{id} - Atualiza uma colmeia existente
     */
    @PutMapping("/{id}")
    @Operation(summary = "Atualizar colmeia", description = "Atualiza os dados de uma colmeia existente.")
    public ResponseEntity<ColmeiaResponse> atualizar(@PathVariable String id, @RequestBody ColmeiaRequest dados) {
        return colmeiaService.atualizar(id, dados.paraModelo())
                .map(ColmeiaResponse::de).map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * DELETE /api/colmeias/{id} - Exclui uma colmeia
     */
    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir colmeia", description = "Remove uma colmeia do sistema.")
    public ResponseEntity<Void> excluir(@PathVariable String id) {
        if (colmeiaService.excluir(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
