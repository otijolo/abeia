package br.unifor.abeia.dto;

import br.unifor.abeia.model.Alerta;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import java.util.List;

/** Dados que a API aceita ao gravar. Sem campo id: quem define é o servidor. */
public record AlertaRequest(
        @NotBlank(message = "Informe o título do alerta.")
        String titulo,
        String tituloDetalhe,
        String origem,
        String quando,
        String data,
        @NotBlank(message = "Informe a gravidade do alerta.")
        @Pattern(regexp = "normal|atencao|critico", message = "Gravidade inválida.")
        String status,
        @Pattern(regexp = "ativo|resolvido|ignorado", message = "Situação do alerta inválida.")
        String estado,
        @NotBlank(message = "Informe o motivo do alerta.")
        String motivo,
        List<String> afetados,
        String colmeiaId
) {
    /** Campos não enviados ficam nulos, para a atualização manter o valor atual (listas ficam vazias). */
    public Alerta paraModelo() {
        Alerta alerta = new Alerta();
        alerta.setTitulo(titulo);
        alerta.setTituloDetalhe(tituloDetalhe);
        alerta.setOrigem(origem);
        alerta.setQuando(quando);
        alerta.setData(data);
        alerta.setStatus(status);
        alerta.setEstado(estado);
        alerta.setMotivo(motivo);
        if (afetados != null) alerta.setAfetados(afetados);
        alerta.setColmeiaId(colmeiaId);
        return alerta;
    }
}
