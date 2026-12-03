package br.unifor.abeia.dto;

import br.unifor.abeia.model.Producao;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

/** Dados que a API aceita ao gravar. Sem campo id: quem define é o servidor. */
public record ProducaoRequest(
        @NotBlank(message = "Selecione uma colmeia.")
        String colmeiaId,
        @NotBlank(message = "Informe a data da produção.")
        String data,
        @NotNull(message = "Informe a quantidade produzida.")
        @Positive(message = "A quantidade deve ser maior que zero.")
        Double quantidade,
        @NotBlank(message = "Selecione a unidade.")
        @Pattern(regexp = "kg|g|litros", message = "Unidade inválida.")
        String unidade,
        String observacoes
) {
    /** Campos não enviados ficam nulos, para a atualização manter o valor atual. */
    public Producao paraModelo() {
        Producao producao = new Producao();
        producao.setColmeiaId(colmeiaId);
        producao.setData(data);
        producao.setQuantidade(quantidade);
        producao.setUnidade(unidade);
        producao.setObservacoes(observacoes);
        return producao;
    }
}
