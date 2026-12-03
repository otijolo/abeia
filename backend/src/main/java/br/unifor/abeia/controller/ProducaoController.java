package br.unifor.abeia.controller;

import br.unifor.abeia.dto.ProducaoRequest;
import br.unifor.abeia.dto.ProducaoResponse;
import br.unifor.abeia.service.ProducaoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import jakarta.validation.Valid;

/**
 * Controller REST de Produção na arquitetura MVC.
 * Endpoint base: /api/producoes
 */
@RestController
@RequestMapping("/api/producoes")
@Tag(name = "Produção", description = "Endpoints para registro e acompanhamento de colheitas e produção")
public class ProducaoController {

    private final ProducaoService producaoService;

    public ProducaoController(ProducaoService producaoService) {
        this.producaoService = producaoService;
    }

    /**
     * GET /api/producoes - Lista todas as produções
     */
    @GetMapping
    @Operation(summary = "Listar produções", description = "Retorna todos os registros de colheita/produção.")
    public ResponseEntity<List<ProducaoResponse>> listar() {
        return ResponseEntity.ok(producaoService.listarTodas().stream().map(ProducaoResponse::de).toList());
    }

    /**
     * GET /api/producoes/{id} - Busca uma produção pelo ID
     */
    @GetMapping("/{id}")
    @Operation(summary = "Buscar produção por ID", description = "Retorna os detalhes de um registro de produção específico.")
    public ResponseEntity<ProducaoResponse> buscarPorId(@PathVariable String id) {
        return producaoService.buscarPorId(id)
                .map(ProducaoResponse::de).map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * GET /api/producoes/colmeia/{colmeiaId} - Lista produções de uma colmeia
     */
    @GetMapping("/colmeia/{colmeiaId}")
    @Operation(summary = "Listar produções por colmeia", description = "Retorna o histórico de colheitas de uma colmeia específica.")
    public ResponseEntity<List<ProducaoResponse>> listarPorColmeia(
            @Parameter(description = "ID da colmeia")
            @PathVariable String colmeiaId) {
        return ResponseEntity.ok(producaoService.listarPorColmeia(colmeiaId).stream().map(ProducaoResponse::de).toList());
    }

    /**
     * POST /api/producoes - Registra uma nova produção
     */
    @PostMapping
    @Operation(summary = "Registrar colheita", description = "Cadastra uma nova colheita de mel ou produto apícola.")
    public ResponseEntity<ProducaoResponse> criar(@Valid @RequestBody ProducaoRequest producao) {
        ProducaoResponse criada = ProducaoResponse.de(producaoService.criar(producao.paraModelo()));
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    /**
     * PUT /api/producoes/{id} - Atualiza uma produção existente
     */
    @PutMapping("/{id}")
    @Operation(summary = "Atualizar produção", description = "Atualiza os dados de um registro de colheita existente.")
    public ResponseEntity<ProducaoResponse> atualizar(@PathVariable String id, @Valid @RequestBody ProducaoRequest dados) {
        return producaoService.atualizar(id, dados.paraModelo())
                .map(ProducaoResponse::de).map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * DELETE /api/producoes/{id} - Exclui uma produção
     */
    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir produção", description = "Remove um registro de produção do sistema.")
    public ResponseEntity<Void> excluir(@PathVariable String id) {
        if (producaoService.excluir(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
