package br.unifor.abeia.controller;

import br.unifor.abeia.dto.PerfilRequest;
import br.unifor.abeia.dto.PerfilResponse;
import br.unifor.abeia.service.PerfilService;
import br.unifor.abeia.repository.FirebaseDatabase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

/**
 * Controller REST de Perfil na arquitetura MVC.
 * Endpoint base: /api/perfil
 */
@RestController
@RequestMapping("/api/perfil")
@Tag(name = "Perfil", description = "Endpoints para gerenciamento do perfil do usuário produtor")
public class PerfilController {

    private final PerfilService perfilService;
    private final FirebaseDatabase database;

    public PerfilController(PerfilService perfilService, FirebaseDatabase database) {
        this.database = database;
        this.perfilService = perfilService;
    }

    /**
     * GET /api/perfil - Obtém os dados do perfil do usuário
     */
    @GetMapping({"", "/{id}"})
    @Operation(summary = "Obter perfil", description = "Retorna os dados do perfil do usuário logado (ou 204 se ainda não cadastrado).")
    public ResponseEntity<PerfilResponse> obter(@PathVariable(required = false) String id) {
        return perfilService.obterPerfil(id == null ? database.usuarioId() : id)
                .map(PerfilResponse::de).map(ResponseEntity::ok)
                .orElse(ResponseEntity.noContent().build());
    }

    /**
     * POST /api/perfil - Salva ou cria o perfil
     */
    @PostMapping({"", "/{id}"})
    @Operation(summary = "Criar perfil", description = "Cria o perfil do identificador informado. Retorna 409 se já existir.")
    public ResponseEntity<PerfilResponse> salvar(@PathVariable(required = false) String id, @Valid @RequestBody PerfilRequest perfil) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(PerfilResponse.de(perfilService.criarPerfil(
                        id == null ? database.usuarioId() : id, perfil.paraModelo())));
    }

    /**
     * PUT /api/perfil - Atualiza os dados do perfil
     */
    @PutMapping({"", "/{id}"})
    @Operation(summary = "Atualizar perfil", description = "Atualiza os dados cadastrais do perfil do usuário.")
    public ResponseEntity<PerfilResponse> atualizar(@PathVariable(required = false) String id, @Valid @RequestBody PerfilRequest perfil) {
        return perfilService.atualizarPerfil(id == null ? database.usuarioId() : id, perfil.paraModelo())
                .map(PerfilResponse::de).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    /**
     * DELETE /api/perfil - Limpa os dados do perfil
     */
    @DeleteMapping({"", "/{id}"})
    @Operation(summary = "Excluir perfil", description = "Remove apenas o perfil do identificador informado, sem excluir sua conta Firebase.")
    public ResponseEntity<Void> limpar(@PathVariable(required = false) String id) {
        return perfilService.excluirPerfil(id == null ? database.usuarioId() : id)
                ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }
}
