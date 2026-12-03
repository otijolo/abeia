package br.unifor.abeia.dto;

import br.unifor.abeia.model.Colmeia;

import java.util.List;

/**
 * Dados que a API aceita ao gravar. Sem campo id: quem define é o servidor.
 * O resumo da última inspeção fica de fora: quem preenche é o servidor.
 */
public record ColmeiaRequest(
        String nome,
        String apiarioId,
        String tipo,
        String posicao,
        String instaladaEm,
        String observacoes,
        String status,
        String prazoInspecao,
        String resumoInspecao,
        Double producaoPeriodoKg,
        List<String> problemas
) {
    /** Campos não enviados ficam nulos, para a atualização manter o valor atual (listas ficam vazias). */
    public Colmeia paraModelo() {
        Colmeia colmeia = new Colmeia();
        colmeia.setNome(nome);
        colmeia.setApiarioId(apiarioId);
        colmeia.setTipo(tipo);
        colmeia.setPosicao(posicao);
        colmeia.setInstaladaEm(instaladaEm);
        colmeia.setObservacoes(observacoes);
        colmeia.setStatus(status);
        colmeia.setPrazoInspecao(prazoInspecao);
        colmeia.setResumoInspecao(resumoInspecao);
        colmeia.setProducaoPeriodoKg(producaoPeriodoKg);
        if (problemas != null) colmeia.setProblemas(problemas);
        return colmeia;
    }
}
