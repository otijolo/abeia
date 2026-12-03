package br.unifor.abeia.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Mudança da situação de um alerta. */
public record AlertaEstadoRequest(
        @NotBlank(message = "Informe a situação do alerta.")
        @Pattern(regexp = "ativo|resolvido|ignorado", message = "Situação do alerta inválida.")
        String estado
) {
}
